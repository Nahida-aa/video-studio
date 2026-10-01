//! 自研下载引擎 `aa_dl`: 不依赖 yt-dlp, 直接抓详情页 SSR 内嵌的视频直链下载。
//!
//! 目前只支持宝宝巴士 (首个站点, [`VideoSource::Babybus`]): 官网是 Nuxt SSR,
//! 详情页 HTML 的 `window.__NUXT__` 里直接带上 `videoDetail.standby_url`
//! (mp4 直链) 与 `name`。纯 mp4、无加密, 无需执行 JS 或调私有 API——比走
//! yt-dlp generic 提取器稳得多 (yt-dlp 不支持该站)。后续自研站抽取为引擎内
//! extractor 机制 (见 docs/yt-dlp takeaways.md #5b)。
//!
//! 不代理 (`opts.proxy` 忽略): 这是国内站, 走代理反而可能绕远/被墙。
//!
//! 产物名优先标题 (meta.title), 缺省 `<ID>`; 产物写 `<产物名>.mp4.part` 中转、
//! 完成后 rename 成最终名: "存在即完整" 由此成立, 下载层据此跳过已存在产物
//! (`opts.overwrite` 强制重下), 对齐 yt-dlp 默认态 (跳视频、刷新元信息)。

use std::io::{Read, Write};
use std::path::Path;

use anyhow::{Context, anyhow, bail};
use indicatif::{ProgressBar, ProgressStyle};

use super::{DownloadEngine, EntryMeta};
use crate::source::{VideoSource, extract_video_id};
use crate::DownloadOpts;

mod nuxt;

use nuxt::{parse_nuxt_params_args, raw_field, resolve_token, scan_braces};

const USER_AGENT: &str = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

/// aa_dl 引擎 (自研): 目前只处理 babybus 域名的详情页。
pub struct AaDlEngine;

impl DownloadEngine for AaDlEngine {
    fn handles(&self, source: VideoSource) -> bool {
        source == VideoSource::Babybus
    }

    /// 列表页 (`/product/video`): 枚举 SSR `videolist` 里的全部视频条目。
    ///
    /// 非列表 URL 返回 `Ok(None)` 走单视频流程。列表页的 `standby_url` 实参是
    /// 空串 (直链只在详情页给), 所以条目只带 `detail_url`, 驱动层逐条再抓详情页。
    fn fetch_entries(&self, opts: &DownloadOpts) -> anyhow::Result<Option<Vec<EntryMeta>>> {
        if !is_video_list_url(&opts.url) {
            return Ok(None);
        }
        let page = fetch_page(&opts.url)?;
        let groups = parse_video_list(&page)?;
        let base = list_page_base(&opts.url);

        let entries = groups
            .into_iter()
            .flat_map(|g| {
                let group = g.name.map(|n| sanitize_group(&n));
                g.videos.into_iter().map(move |v| EntryMeta {
                    group: group.clone(),
                    id: v.id.clone(),
                    title: v.name,
                    detail_url: format!("{base}/product/video/detail?video_id={}", v.id),
                })
            })
            .collect();
        Ok(Some(entries))
    }

    /// 抓详情页, 抽出标题/时长/直链, 组装成与 yt-dlp 语义对齐的元信息。
    fn fetch_meta(&self, opts: &DownloadOpts) -> anyhow::Result<serde_json::Value> {
        let page = fetch_page(&opts.url)?;
        let detail = parse_video_detail(&page).with_context(|| "解析详情页 videoDetail 失败")?;

        let Some(id) = extract_video_id(&opts.url) else {
            bail!("无法从 URL 提取 video_id: {}", opts.url);
        };
        Ok(serde_json::json!({
            "id": id,
            "title": detail.name,
            "uploader": "宝宝巴士",
            "duration": detail.duration_secs,
            "url": detail.url,
            "service": "babybus"
        }))
    }

    /// 从直链流式下载。`meta` 里已有 `url`(All 模式)则直接用, 否则(仅视频
    /// 模式)重新抓一次页面。
    fn download(
        &self,
        opts: &DownloadOpts,
        dir: &Path,
        meta: Option<&serde_json::Value>,
    ) -> anyhow::Result<std::path::PathBuf> {
        let id = extract_video_id(&opts.url)
            .ok_or_else(|| anyhow!("无法从 URL 提取 video_id: {}", opts.url))?;
        // 产物名优先标题 (meta.title, 与驱动层 <标题_ID> 目录同源), 缺省用 ID
        let title = meta.and_then(|m| m.get("title")).and_then(|v| v.as_str());
        let stem = super::sanitize_title(title).unwrap_or_else(|| id.clone());
        let dest = dir.join(format!("{stem}.mp4"));

        let on_progress: Option<&dyn Fn(f32)> = opts
            .on_progress
            .as_ref()
            .map(|cb| cb.as_ref() as &dyn Fn(f32));

        // 跳过判定放在取页面之前: Video 模式连详情页 GET 都省掉
        if !opts.overwrite && dest.is_file() {
            eprintln!("[babybus] 已存在, 跳过: {}", dest.display());
            if let Some(cb) = on_progress {
                cb(100.0);
            }
            return Ok(std::path::absolute(&dest).unwrap_or(dest));
        }

        let url = match meta.and_then(|m| m.get("url")).and_then(|v| v.as_str()) {
            Some(u) => u.to_string(),
            None => {
                let page = fetch_page(&opts.url)?;
                parse_video_detail(&page)?.url
            }
        };

        download_with_progress(&url, &dest, on_progress)?;
        Ok(std::path::absolute(&dest).unwrap_or(dest))
    }
}

/// 详情页解析结果 (只取业务关心的字段)。
struct VideoDetail {
    /// 直链 mp4。
    url: String,
    /// 标题 (SSR `name` 字段)。
    name: Option<String>,
    /// 时长(秒); 取不到时 0。
    duration_secs: u64,
}

/// 从详情页 HTML 抽取 `videoDetail` 块内的字段。
///
/// `window.__NUXT__` 是一段函数参数简写的 JS(不是合法 JSON), 不能整块解析。
/// 页面里 `videoDetail` 可能出现多次(HTML 属性/其他脚本), 只锚定 JS 对象
/// 专属写法 `videoDetail:{`——它后面紧跟 `standby_url`, 再按字段名提取并做
/// JSON 字符串反转义(`\u002F` 等)。该视频自身字段在 recommendlist 之前,
/// 取首个匹配即为当前视频, 字段齐全性由调用方兜底。
fn parse_video_detail(html: &str) -> anyhow::Result<VideoDetail> {
    let block = html
        .split("videoDetail:{")
        .nth(1)
        .ok_or_else(|| anyhow!("页面里没有 videoDetail:{{ (非详情页或结构已变)"))?;

    let url = raw_json_field(block, "standby_url")
        .map(|s| unescape_json(&s))
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!("videoDetail 里没有 standby_url, 该视频可能不可直拷"))?;
    let name = raw_json_field(block, "name").map(|s| unescape_json(&s));
    let duration_secs = raw_int_field(block, "duration").unwrap_or(0);

    Ok(VideoDetail {
        url,
        name,
        duration_secs,
    })
}

/// 取 JS 对象字符串字段 `key:"<value>"` 的原始值(含转义, 未反转义)。
///
/// SSR 的 `window.__NUXT__` 是函数参数简写的 JS, key 不带引号 (不是合法 JSON)。
/// 值按 JSON 字符串规则转义: `"` 反转义为字面引号, `\u002F` 等到 [`unescape_json`] 还原。
fn raw_json_field(block: &str, key: &str) -> Option<String> {
    let needle = format!("{key}:\"");
    let start = block.find(&needle)? + needle.len();
    let mut out = String::new();
    let mut chars = block[start..].chars();
    while let Some(c) = chars.next() {
        match c {
            '"' => return Some(out),
            '\\' => {
                out.push('\\');
                if let Some(n) = chars.next() {
                    out.push(n);
                }
            }
            _ => out.push(c),
        }
    }
    None
}

/// 取整数字段 `key:<数字>` (如 `duration:267`)。
fn raw_int_field(block: &str, key: &str) -> Option<u64> {
    let needle = format!("{key}:");
    let start = block.find(&needle)? + needle.len();
    let mut digits = String::new();
    for c in block[start..].chars().take_while(|c| c.is_ascii_digit()) {
        digits.push(c);
    }
    digits.parse().ok()
}

/// JSON 字符串转义还原 (把 `\u002F` 等变成真实字符)。
fn unescape_json(raw: &str) -> String {
    serde_json::from_str::<String>(&format!("\"{raw}\"")).unwrap_or_else(|_| raw.to_string())
}

/// GET 页面正文。
fn fetch_page(url: &str) -> anyhow::Result<String> {
    let resp = ureq::get(url)
        .header("User-Agent", USER_AGENT)
        .call()
        .map_err(|e| anyhow!("GET {url} 失败: {e}"))?;
    resp.into_body()
        .read_to_string()
        .with_context(|| format!("读取 {url} 页面内容失败"))
}

/// 流式下载直链到 `dest`, 驱动进度条/回调 (行为对齐 yt-dlp 引擎)。
fn download_with_progress(
    url: &str,
    dest: &Path,
    on_progress: Option<&dyn Fn(f32)>,
) -> anyhow::Result<()> {
    std::fs::create_dir_all(dest.parent().unwrap_or(Path::new(".")))
        .with_context(|| format!("创建输出目录失败: {:?}", dest.parent()))?;

    let body = ureq::get(url)
        .header("User-Agent", USER_AGENT)
        .call()
        .map_err(|e| anyhow!("GET {url} 失败: {e}"))?
        .into_body();
    let total = body.content_length();

    // 进度条: GUI 回调场景隐掉, 终端场景画条 (对齐 yt-dlp 引擎的做法)
    let pb = if on_progress.is_some() {
        ProgressBar::hidden()
    } else {
        match total {
            Some(len) => ProgressBar::new(len),
            None => ProgressBar::new(0),
        }
    };
    pb.set_style(
        ProgressStyle::with_template("[下载] [{bar:30.cyan/blue}] {pos}/{len} ({eta})")
            .unwrap_or_else(|_| ProgressStyle::default_bar()),
    );

    // .part 中转 (对齐 yt-dlp, 不做续传): 中断只留临时文件, 完成才落到最终名,
    // "dest 存在 ⇒ 完整" 由此成立, 引擎的存在性跳过才安全
    let mut part_os = dest.as_os_str().to_os_string();
    part_os.push(".part");
    let part = Path::new(&part_os);

    let mut reader = body.into_reader();
    let mut file = std::fs::File::create(part)
        .with_context(|| format!("创建临时文件 {} 失败", part.display()))?;

    let mut done: u64 = 0;
    let mut buf = vec![0u8; 256 * 1024];
    while let Ok(n) = reader.read(&mut buf) {
        if n == 0 {
            break;
        }
        file.write_all(&buf[..n])?;
        done += n as u64;
        if let Some(t) = total {
            let pct = (done as f64 / t as f64 * 100.0).clamp(0.0, 100.0) as u64;
            pb.set_position(pct);
            if let Some(cb) = on_progress {
                cb(pct as f32);
            }
        }
    }
    file.flush()?;
    drop(file);
    std::fs::rename(part, dest).with_context(|| format!("落盘 {} 失败", dest.display()))?;
    pb.finish_and_clear();
    eprintln!("[babybus] 完成: {}", dest.display());
    Ok(())
}

/// 列表页 URL 判定: `/product/video` (详情 `/product/video/detail` 不匹配)。
fn is_video_list_url(url: &str) -> bool {
    let without_query = url.split(['?', '#']).next().unwrap_or(url);
    without_query.ends_with("/product/video")
}

/// 详情 URL 的 host 前缀 (取列表 URL 里 `/product/video` 之前的部分)。
fn list_page_base(url: &str) -> &str {
    url.split("/product/video").next().unwrap_or(url)
}

/// 列表页里的一个组 (一组剧/合集)。
struct ListGroup {
    name: Option<String>,
    videos: Vec<ListVideo>,
}

struct ListVideo {
    id: String,
    name: Option<String>,
}

/// 从列表页 HTML 解析 `videolist`, 还原 SSR 函数参数简写。
///
/// `window.__NUXT__` 是 `(function(a,b,...){return {...}}(实参...))`; 对象里
/// `{id:i}` 的 `i` 是形参, 真实值在实参列表按位置对应。直链字段
/// `standby_url` 的实参是空串 (详情页才给直链), 这里只取 id/组名。
fn parse_video_list(html: &str) -> anyhow::Result<Vec<ListGroup>> {
    let (body, params, args) = parse_nuxt_params_args(html)?;

    let start = body
        .find("videolist:[")
        .ok_or_else(|| anyhow!("页面里没有 videolist:[ (非列表页或结构已变)"))?;
    let list = &body[start + "videolist:[".len()..];

    let mut groups = Vec::new();
    let mut cursor = 0;
    while let Some(rel) = list[cursor..].find("{id:\"") {
        let gstart = cursor + rel;
        let Some(gend) = scan_braces(&list[gstart..]).map(|n| gstart + n) else {
            break;
        };
        let block = &list[gstart + 1..gend];

        let name = raw_json_field(block, "name").map(|s| unescape_json(&s));
        let videos = parse_videos(block, &params, &args);
        groups.push(ListGroup { name, videos });

        cursor = gend + 1;
    }
    Ok(groups)
}

/// 解析组块里 `videos:[...]` 的视频条目, 还原形参变量。
fn parse_videos(block: &str, params: &[&str], args: &[&str]) -> Vec<ListVideo> {
    let Some(vs) = block.find("videos:[") else {
        return Vec::new();
    };
    let list = &block[vs + "videos:[".len()..];

    let mut out = Vec::new();
    let mut cursor = 0;
    while let Some(rel) = list[cursor..].find("{id:") {
        let vstart = cursor + rel;
        // 视频对象 `{id:token/数字`; 组对象的 `{id:"` (uuid 字符串) 跳过
        if list[vstart..].starts_with("{id:\"") {
            cursor = vstart + 1;
            continue;
        }
        let Some(vend) = scan_braces(&list[vstart..]).map(|n| vstart + n) else {
            break;
        };
        let vblock = &list[vstart + 1..vend];
        let id = raw_field(vblock, "video_id")
            .map(|v| resolve_token(v, params, args))
            .or_else(|| raw_field(vblock, "id").map(|v| resolve_token(v, params, args)))
            .filter(|s| !s.is_empty());
        if let Some(id) = id {
            out.push(ListVideo {
                id,
                name: raw_json_field(vblock, "name").map(|s| unescape_json(&s)),
            });
        }
        cursor = vend + 1;
    }
    out
}

/// 组名清洗 (对齐引擎层文件名规则: 保留 Unicode/字母数字/-/_, 空白折叠)。
fn sanitize_group(name: &str) -> String {
    super::sanitize_text(name)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 详情页 SSR (URL 为伪造, 保留 \u002F 转义形态)。
    #[rustfmt::skip]
    const DETAIL_SAMPLE: &str = r#"<div class="videoDetail" data-v="1"><p>动物派对</p>
<script>window.__NUXT__=(function(a,b,c,d,e){return {layout:"default",data:[{videoDetail:{standby_url:"https:\u002F\u002Fvideo-app-hs.babybus.com\u002F2026\u002Fb\u002FBabyVideo\u002Fx.mp4",name:"动物派对",duration:267,image:a,id:a,video_id:a}},{id:b,name:"预告"}']})()</script>"#;

    /// 列表页 SSR 骨架, 组内两视频取自真实页面, 形参/实参按真实位置对应。
    #[rustfmt::skip]
    const LIST_SAMPLE: &str = r#"<script>window.__NUXT__=(function(a,b,c,d,e,f,g,h,i,j,k,l){return {"layout":"default","data":[{videolist:[{id:"86b38be3568748b2b79c865de9cbd0c3",name:"依娜和恰恰",videos:[{id:i,name:"预告：龙凤胎宝贝的vlog",video_id:i,image:"https:\u002F\u002Fvideopic-baidu.babybus.com\u002FBabyVideo\u002FVideoPic\u002F20240112\u002F53e6087af01c4c13973b4038cfe98fc1.jpg",duration:"58",standby_url:a},{id:j,name:"拥抱新的一天",video_id:j,image:"https:\u002F\u002Fvideopic-baidu.babybus.com\u002FBabyVideo\u002FVideoPic\u002F20240108\u002F64931d2e708740fd8f1c617f845fe5b3.jpg",duration:k,standby_url:a}]}]}]}}("","","","","","","","","194627","194586","196","194584"))</script>"#;

    #[test]
    fn parses_standby_url_and_name() {
        let d = parse_video_detail(DETAIL_SAMPLE).unwrap();
        assert_eq!(
            d.url,
            "https://video-app-hs.babybus.com/2026/b/BabyVideo/x.mp4",
            "\\u002F 必须还原为 /"
        );
        assert_eq!(d.name.as_deref(), Some("动物派对"));
        assert_eq!(d.duration_secs, 267);
    }

    #[test]
    fn unescapes_json_escapes() {
        assert_eq!(
            unescape_json(r#"https:\u002F\u002Fx.com\u002Fa.mp4"#),
            "https://x.com/a.mp4"
        );
        assert_eq!(unescape_json("plain"), "plain");
    }

    #[test]
    fn handles_exactly_babybus() {
        let e = AaDlEngine;
        assert!(e.handles(VideoSource::Babybus));
        for s in [
            VideoSource::Youtube,
            VideoSource::Bilibili,
            VideoSource::Tiktok,
            VideoSource::Other,
        ] {
            assert!(!e.handles(s));
        }
    }

    #[test]
    fn errors_when_no_standby_url() {
        let page = r#"<script>window.__NUXT__={data:[{videoDetail:{name:"x"}}]}</script>"#;
        assert!(parse_video_detail(page).is_err());
    }

    #[test]
    fn parses_video_list_groups_and_ids() {
        let groups = parse_video_list(LIST_SAMPLE).unwrap();
        assert_eq!(groups.len(), 1);
        let g = &groups[0];
        assert_eq!(g.name.as_deref(), Some("依娜和恰恰"));
        assert_eq!(g.videos.len(), 2);
        assert_eq!(g.videos[0].id, "194627");
        assert_eq!(g.videos[0].name.as_deref(), Some("预告：龙凤胎宝贝的vlog"));
        assert_eq!(g.videos[1].id, "194586");
        assert_eq!(g.videos[1].name.as_deref(), Some("拥抱新的一天"));
    }

    /// 真实列表页集成验证 (358KB 压缩 SSR, 组/条目全量展开)。
    #[test]
    #[ignore = "需要仓库 tmp/babybus_video_page.html"]
    fn parses_real_cached_list_page() {
        let html = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../../tmp/babybus_video_page.html"))
            .expect("缓存列表页缺失: 见 tmp/fetch-babybus.sh");
        let groups = parse_video_list(&html).expect("解析真实列表页失败");
        let total: usize = groups.iter().map(|g| g.videos.len()).sum();
        eprintln!("真实页: {} 组 / {total} 条", groups.len());
        assert!(groups.len() >= 8, "组数过少: {}", groups.len());
        assert!(total >= 190, "条目数过少: {total}");
        assert!(groups.iter().any(|g| g.name.as_deref() == Some("依娜和恰恰")));
        assert!(groups.iter().any(|g| g.videos.iter().any(|v| v.id == "194627")));
        assert!(groups.iter().all(|g| g.videos.iter().all(|v| !v.id.is_empty())));
    }

    #[test]
    fn list_url_patterns() {
        assert!(is_video_list_url("https://www.babybus.com/product/video"));
        assert!(is_video_list_url("https://www.babybus.com/product/video?cat=a"));
        assert!(!is_video_list_url(
            "https://www.babybus.com/product/video/detail?video_id=194575"
        ));
        assert_eq!(
            list_page_base("https://www.babybus.com/product/video"),
            "https://www.babybus.com"
        );
    }

    /// 跳过已存在产物 (无网络): meta = None (Video 模式) 时跳过判定发生在
    /// 详情页 GET 之前, 整个调用不发起任何请求。
    #[test]
    fn skips_existing_product_without_network() {
        let dir = std::path::PathBuf::from("tmp/aa-dl-skip-test");
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let dest = dir.join("194575.mp4");
        std::fs::write(&dest, b"old-bytes").unwrap();

        let seen = std::sync::Arc::new(std::sync::atomic::AtomicU32::new(0));
        let seen_cb = seen.clone();
        let opts = DownloadOpts {
            url: "https://www.babybus.com/product/video/detail?video_id=194575".into(),
            out_dir: dir.clone(),
            on_progress: Some(std::sync::Arc::new(move |pct: f32| {
                seen_cb.store(pct as u32, std::sync::atomic::Ordering::SeqCst);
            })),
            ..Default::default()
        };

        let got = AaDlEngine.download(&opts, &dir, None).unwrap();
        assert_eq!(got, std::path::absolute(&dest).unwrap());
        assert_eq!(
            std::fs::read(&dest).unwrap(),
            b"old-bytes",
            "已存在产物不得被覆盖"
        );
        assert_eq!(seen.load(std::sync::atomic::Ordering::SeqCst), 100, "跳过也要回调 100%");

        std::fs::remove_dir_all(&dir).unwrap();
    }

    /// 产物名优先标题: meta.title 决定产物文件名 (经跳过路径验证, 无网络)。
    #[test]
    fn names_product_by_title_from_meta() {
        let dir = std::path::PathBuf::from("tmp/aa-dl-title-test");
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();

        let meta = serde_json::json!({"id": "194627"});
        let opts = DownloadOpts {
            url: "https://www.babybus.com/product/video/detail?video_id=194627".into(),
            out_dir: dir.clone(),
            ..Default::default()
        };

        // 无标题 → 产物名是 ID; 预置 <ID>.mp4 → 跳过路径命中, 无网络
        std::fs::write(dir.join("194627.mp4"), b"id-named").unwrap();
        let got = AaDlEngine.download(&opts, &dir, Some(&meta)).unwrap();
        assert!(got.ends_with("194627.mp4"), "meta.title 缺失时用 ID");

        // 有标题 → 产物名清洗后拼 .mp4 (：→_)
        let titled = serde_json::json!({"id": "194627", "title": "预告：龙凤胎宝贝的vlog"});
        let dest = dir.join("预告_龙凤胎宝贝的vlog.mp4");
        std::fs::write(&dest, b"title-named").unwrap();
        let got = AaDlEngine.download(&opts, &dir, Some(&titled)).unwrap();
        assert_eq!(got, std::path::absolute(&dest).unwrap());
        assert_eq!(std::fs::read(&dest).unwrap(), b"title-named", "不被覆盖");

        std::fs::remove_dir_all(&dir).unwrap();
    }
}
