//! 从视频提取音频流。默认无损直拷 (`-c:a copy`, 不重编码)。
//! 指定 `-f <编码>` 则重编码为目标的编码, 目标与源编码相同时仍直拷。
//!
//! 输入可以是文件或目录:
//!
//! - 文件: 输出缺省与源同目录同名, 扩展名按音频容器选择。
//! - 目录: 递归遍历视频文件, 音频**平铺**到 `<输出根>/<目录名>/<源文件名>.<音频扩展名>`
//!   (不嵌套, 一层归拢; 多个组的视频请按组分别跑, 同名产物会冲突报错跳过)。
//!   单个失败不阻断, 末尾汇总; 输出缺省为输入目录自身 (音频落在源视频旁边)。
//!
//! 输出已存在默认跳过 (幂等重跑), `--overwrite` 强制重做。
//!
//! ```sh
//! cargo run -p tools --bin extract-audio -- downloads/依娜和恰恰 -o out
//! # → out/依娜和恰恰/<标题>.m4a
//! ```

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, anyhow, bail};
use clap::{Parser, ValueEnum};

use tools::probe;

#[derive(Parser)]
#[command(name = "extract-audio", about = "从视频提取音频流 (默认无损直拷; 支持目录批量)")]
struct Args {
    /// 视频文件或目录 (目录则递归遍历其中的视频文件)
    input: PathBuf,
    /// 输出路径 (-o/--out 旗标, 优先于位置参数 OUT)
    #[arg(short = 'o', long = "out")]
    out_flag: Option<PathBuf>,
    /// 文件模式: 输出文件; 目录模式: 输出根目录 (缺省为输入目录自身)
    out: Option<PathBuf>,
    /// 目标音频编码; 缺省则无损直拷, 指定后重编码 (与源相同编码时仍直拷)
    #[arg(short, long)]
    format: Option<AudioFormat>,
    /// 输出已存在时强制重新提取 (默认跳过)
    #[arg(long)]
    overwrite: bool,
}

/// 可输出的音频格式 (编码 + 容器)。
#[derive(ValueEnum, Clone, Copy, Debug, PartialEq)]
enum AudioFormat {
    Aac,
    Mp3,
    Opus,
    Vorbis,
    Flac,
}

impl AudioFormat {
    /// ffmpeg 编码器名。
    fn encoder(self) -> &'static str {
        match self {
            AudioFormat::Aac => "aac",
            AudioFormat::Mp3 => "libmp3lame",
            AudioFormat::Opus => "libopus",
            AudioFormat::Vorbis => "libvorbis",
            AudioFormat::Flac => "flac",
        }
    }

    /// 容器扩展名。
    fn ext(self) -> &'static str {
        match self {
            AudioFormat::Aac => "m4a",
            AudioFormat::Mp3 => "mp3",
            AudioFormat::Opus => "opus",
            AudioFormat::Vorbis => "ogg",
            AudioFormat::Flac => "flac",
        }
    }

    /// ffprobe 报告中的编码名 (用于判断与源编码是否一致)。
    fn codec(self) -> &'static str {
        match self {
            AudioFormat::Aac => "aac",
            AudioFormat::Mp3 => "mp3",
            AudioFormat::Opus => "opus",
            AudioFormat::Vorbis => "vorbis",
            AudioFormat::Flac => "flac",
        }
    }
}

impl Args {
    /// 输出路径 (-o/--out 旗标优先于位置参数 OUT)。
    fn out_path(&self) -> Option<&Path> {
        self.out_flag.as_deref().or(self.out.as_deref())
    }
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    if args.input.is_dir() {
        run_dir(&args)
    } else {
        run_file(&args)
    }
}

/// 文件模式: 单文件提取。
fn run_file(args: &Args) -> anyhow::Result<()> {
    let src = &args.input;
    let info = probe(src).with_context(|| format!("探测失败: {}", src.display()))?;
    let Some(audio) = &info.audio else {
        bail!("{} 没有音轨, 无从提取", src.display());
    };
    let (ext, codec_arg) = plan(&audio.codec, args.format)?;

    let out = args
        .out_path()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| default_output(src, ext));
    if out.is_dir() {
        bail!(
            "输出路径是已存在的目录: {} (文件模式的输出应为文件; 批量请直接传目录)",
            out.display()
        );
    }
    if extract_to(src, &out, &codec_arg, args.overwrite)? {
        eprintln!("[audio] {} → {}", audio.codec, out.display());
    }
    Ok(())
}

/// 目录模式: 递归遍历, 结构镜像到 `<输出根>/<目录名>/`, 单个失败不阻断。
fn run_dir(args: &Args) -> anyhow::Result<()> {
    let root = &args.input;
    let mut srcs = Vec::new();
    collect_videos(root, &mut srcs).with_context(|| format!("遍历目录失败: {}", root.display()))?;
    srcs.sort();
    if srcs.is_empty() {
        bail!("目录里没有视频文件: {}", root.display());
    }

    let out_root = args
        .out_path()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| root.clone());
    let (mut done, mut skipped, mut failed) = (0u32, 0u32, 0u32);
    let mut seen = std::collections::HashSet::new();
    for src in &srcs {
        let r = (|| {
            let info = probe(src)?;
            let Some(audio) = &info.audio else {
                bail!("没有音轨");
            };
            let (ext, codec_arg) = plan(&audio.codec, args.format)?;
            let stem = src
                .file_stem()
                .map(|s| s.to_string_lossy().into_owned())
                .unwrap_or_default();
            let dest = flat_dest(root, src, &out_root)?.with_file_name(format!("{stem}.{ext}"));
            if !seen.insert(dest.clone()) {
                bail!("同名产物冲突 (扁平布局): {}", dest.display());
            }
            extract_to(src, &dest, &codec_arg, args.overwrite)
        })();
        match r {
            Ok(true) => done += 1,
            Ok(false) => skipped += 1,
            Err(e) => {
                failed += 1;
                eprintln!("[audio] 失败 {}: {e:#}", src.display());
            }
        }
    }
    eprintln!(
        "[audio] 共 {} 个视频: 提取 {done}, 跳过 {skipped}, 失败 {failed}",
        srcs.len()
    );
    if done == 0 && skipped == 0 {
        bail!("全部 {} 个视频都提取失败", srcs.len());
    }
    Ok(())
}

/// 提取决策: (容器扩展名, ffmpeg 音频参数)。
/// 指定目标格式 → 与源编码相同则直拷, 否则重编码;
/// 未指定 → 按源码流找可直拷的容器, 没有就报错而非静默转码。
fn plan(audio_codec: &str, format: Option<AudioFormat>) -> anyhow::Result<(&'static str, String)> {
    match format {
        Some(fmt) => {
            let codec_arg = if fmt.codec() == audio_codec {
                "copy".to_string()
            } else {
                fmt.encoder().to_string()
            };
            Ok((fmt.ext(), codec_arg))
        }
        None => {
            let Some(ext) = container_for(audio_codec) else {
                bail!("音频编码 '{audio_codec}' 的无损直拷容器未配置, 请手动处理或 -f 指定编码");
            };
            Ok((ext, "copy".to_string()))
        }
    }
}

/// 音频编码 → 无损直拷的容器扩展名。
///
/// 直拷的前提是容器能装下该编码: aac 配 m4a, opus 不能进 m4a (只能 opus/ogg)。
/// 未配置的编码返回 None, 由调用方报错。
fn container_for(codec: &str) -> Option<&'static str> {
    match codec {
        "aac" => Some("m4a"),
        "opus" => Some("opus"),
        "mp3" => Some("mp3"),
        "vorbis" => Some("ogg"),
        "flac" => Some("flac"),
        _ => None,
    }
}

/// 执行提取; 输出已存在且未 `overwrite` 时跳过, 返回是否实际执行。
fn extract_to(src: &Path, dest: &Path, codec_arg: &str, overwrite: bool) -> anyhow::Result<bool> {
    if dest.exists() && !overwrite {
        eprintln!("[audio] 已存在, 跳过: {}", dest.display());
        return Ok(false);
    }
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("创建输出目录失败: {}", parent.display()))?;
    }

    let status = Command::new("ffmpeg")
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(src)
        .arg("-vn")
        .args(["-c:a", codec_arg])
        .arg(dest)
        .status()
        .context("无法执行 ffmpeg (请先安装)")?;
    if !status.success() {
        bail!("ffmpeg 失败 ({status})");
    }
    Ok(true)
}

/// 目录模式的输出路径 (扁平, 不嵌套): `<输出根>/<输入目录名>/<源文件名>`。
fn flat_dest(input_root: &Path, src: &Path, out_root: &Path) -> anyhow::Result<PathBuf> {
    let base = input_root
        .file_name()
        .ok_or_else(|| anyhow!("无法确定目录名: {}", input_root.display()))?;
    let name = src
        .file_name()
        .ok_or_else(|| anyhow!("源没有文件名: {}", src.display()))?;
    Ok(out_root.join(base).join(name))
}

/// 目录里的视频文件 (递归); 按扩展名白名单过滤, `.part` 等天然被排除。
fn collect_videos(dir: &Path, out: &mut Vec<PathBuf>) -> anyhow::Result<()> {
    for entry in std::fs::read_dir(dir)? {
        let path = entry?.path();
        if path.is_dir() {
            collect_videos(&path, out)?;
        } else if is_video_file(&path) {
            out.push(path);
        }
    }
    Ok(())
}

const VIDEO_EXTS: [&str; 7] = ["mp4", "mkv", "webm", "mov", "flv", "avi", "ts"];

fn is_video_file(path: &Path) -> bool {
    path.is_file()
        && path
            .extension()
            .map(|e| VIDEO_EXTS.contains(&e.to_string_lossy().to_lowercase().as_str()))
            .unwrap_or(false)
}

/// 默认输出: 源同目录同名, 扩展名换成音频容器。
fn default_output(src: &Path, ext: &str) -> PathBuf {
    let stem = src
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_default();
    src.with_file_name(format!("{stem}.{ext}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn codec_to_container_mapping() {
        assert_eq!(container_for("aac"), Some("m4a"));
        assert_eq!(container_for("opus"), Some("opus"));
        assert_eq!(container_for("mp3"), Some("mp3"));
        assert_eq!(container_for("vorbis"), Some("ogg"));
        assert_eq!(container_for("flac"), Some("flac"));
        // 未配置的编码必须显式报错而不是猜容器
        assert_eq!(container_for("h264"), None);
        assert_eq!(container_for(""), None);
    }

    #[test]
    fn audio_format_metadata() {
        assert_eq!(AudioFormat::Aac.ext(), "m4a");
        assert_eq!(AudioFormat::Aac.encoder(), "aac");
        assert_eq!(AudioFormat::Aac.codec(), "aac");
        assert_eq!(AudioFormat::Mp3.encoder(), "libmp3lame");
        assert_eq!(AudioFormat::Opus.encoder(), "libopus");
        assert_eq!(AudioFormat::Vorbis.ext(), "ogg");
        assert_eq!(AudioFormat::Flac.encoder(), "flac");
    }

    #[test]
    fn default_output_swaps_extension() {
        assert_eq!(
            default_output(Path::new("/dl/BV1Hr1EBTE4G_p1.mp4"), "m4a"),
            PathBuf::from("/dl/BV1Hr1EBTE4G_p1.m4a")
        );
        // 中文文件名
        assert_eq!(
            default_output(Path::new("/dl/芙宁娜/第1集.webm"), "opus"),
            PathBuf::from("/dl/芙宁娜/第1集.opus")
        );
        // 源没有扩展名也能接上
        assert_eq!(
            default_output(Path::new("/dl/clip"), "m4a"),
            PathBuf::from("/dl/clip.m4a")
        );
    }

    #[test]
    fn flat_dest_keeps_input_dir_name_only() {
        let root = Path::new("/dl/依娜和恰恰");
        let src = Path::new("/dl/依娜和恰恰/预告_194627/预告.mp4");
        assert_eq!(
            flat_dest(root, src, Path::new("out")).unwrap(),
            PathBuf::from("out/依娜和恰恰/预告.mp4"),
            "扁平: 不保留每集子目录层"
        );
        // 无名字的根 (如 "/") 报错
        assert!(flat_dest(Path::new("/"), Path::new("/x.mp4"), Path::new("out")).is_err());
    }

    #[test]
    fn video_ext_filter() {
        // is_video_file 含 is_file() 检查, 用真实文件验证
        let root = PathBuf::from("tmp/ext-filter-test");
        let _ = std::fs::remove_dir_all(&root);
        std::fs::create_dir_all(&root).unwrap();
        let mk = |name: &str| {
            let p = root.join(name);
            std::fs::write(&p, b"x").unwrap();
            p
        };

        assert!(is_video_file(&mk("b.MP4")), "扩展名大小写不敏感");
        assert!(is_video_file(&mk("b.webm")));
        assert!(!is_video_file(&mk("b.mp4.part")), "未完成产物排除");
        assert!(!is_video_file(&mk("b.m4a")), "音频不再提取");
        assert!(!is_video_file(&mk("b.json")));

        std::fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn collect_videos_walks_recursively() {
        let root = PathBuf::from("tmp/collect-test");
        let _ = std::fs::remove_dir_all(&root);
        std::fs::create_dir_all(root.join("组/视频_1")).unwrap();
        std::fs::write(root.join("组/视频_1/a.mp4"), b"v").unwrap();
        std::fs::write(root.join("组/视频_1/a.mp4.part"), b"p").unwrap();
        std::fs::write(root.join("组/info.json"), b"{}").unwrap();
        std::fs::write(root.join("top.webm"), b"v").unwrap();

        let mut got = Vec::new();
        collect_videos(&root, &mut got).unwrap();
        got.sort();
        let names: Vec<String> = got
            .iter()
            .map(|p| p.strip_prefix(&root).unwrap().display().to_string())
            .collect();
        // 排序为字节序: ASCII (top.webm) 在 CJK (组/...) 之前
        assert_eq!(names, ["top.webm", "组/视频_1/a.mp4"]);

        std::fs::remove_dir_all(&root).unwrap();
    }
}
