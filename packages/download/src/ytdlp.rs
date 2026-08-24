//! spawn 系统 `yt-dlp` 二进制下载视频。
//!
//! 与 LocalDub 同思路: 不走 API/库绑定, 直接调已安装的 yt-dlp。`--newline`
//! 让进度逐行输出, 解析 `[download] xx.x%` 渲染 indicatif 进度条; 同时收集
//! 输出行用于定位最终产物路径与错误分类。

use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

use anyhow::anyhow;
use indicatif::{ProgressBar, ProgressStyle};

/// 可执行文件名, 可用 `YTDLP_BIN` 环境变量覆盖。
fn binary() -> String {
    std::env::var("YTDLP_BIN").unwrap_or_else(|_| "yt-dlp".to_string())
}

/// 运行结果: 捕获的输出行 (stderr) + stdout 原文。
pub struct YtdlpRun {
    pub stderr_lines: Vec<String>,
    pub stdout: String,
}

/// 执行 yt-dlp 下载, 显示进度条; 非零退出即报错 (按类别归类提示)。
pub fn run_download(args: &[String]) -> anyhow::Result<YtdlpRun> {
    let bin = binary();
    let mut argv: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
    argv.push("--newline");

    let t0 = std::time::Instant::now();
    let mut child = Command::new(&bin)
        .args(&argv)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| anyhow!("无法执行 {bin} ({e}); 请先安装 yt-dlp"))?;

    let pb = ProgressBar::new(100);
    pb.set_style(
        ProgressStyle::with_template("[下载] [{bar:30.cyan/blue}] {pos}% ({eta})")
            .unwrap_or_else(|_| ProgressStyle::default_bar()),
    );

    let stderr = child
        .stderr
        .take()
        .ok_or_else(|| anyhow!("无法获取 {bin} stderr"))?;
    let mut stderr_lines = Vec::new();
    for line in BufReader::new(stderr).lines() {
        let line = line?;
        if let Some(pct) = parse_progress_pct(&line) {
            pb.set_position(pct);
        }
        stderr_lines.push(line);
    }

    let out = child.wait_with_output()?;
    pb.finish_and_clear();
    let elapsed = t0.elapsed().as_secs_f32();

    let stdout = String::from_utf8_lossy(&out.stdout).into_owned();
    if !out.status.success() {
        let stderr_joined = stderr_lines.join("\n");
        return Err(anyhow!("{}", classify_error(&stderr_joined)));
    }

    eprintln!("[yt-dlp] 完成 ({elapsed:.1}s)");
    Ok(YtdlpRun {
        stderr_lines,
        stdout,
    })
}

/// 执行 yt-dlp 元信息查询 (`--dump-json`), 不显示进度条。
pub fn run_meta(args: &[String]) -> anyhow::Result<YtdlpRun> {
    let bin = binary();
    let argv: Vec<&str> = args.iter().map(|s| s.as_str()).collect();

    let t0 = std::time::Instant::now();
    let out = Command::new(&bin)
        .args(&argv)
        .output()
        .map_err(|e| anyhow!("无法执行 {bin} ({e}); 请先安装 yt-dlp"))?;

    let stdout = String::from_utf8_lossy(&out.stdout).into_owned();
    if !out.status.success() {
        let stderr = String::from_utf8_lossy(&out.stderr);
        return Err(anyhow!("{}", classify_error(&stderr)));
    }

    eprintln!("[yt-dlp] 元信息完成 ({:.1}s)", t0.elapsed().as_secs_f32());
    Ok(YtdlpRun {
        stderr_lines: String::from_utf8_lossy(&out.stderr)
            .lines()
            .map(str::to_string)
            .collect(),
        stdout,
    })
}

/// 解析 yt-dlp 进度行 `[download]  45.2% of ...` → 百分比 (0-100)。
fn parse_progress_pct(line: &str) -> Option<u64> {
    if !line.to_lowercase().contains("[download]") {
        return None;
    }
    let before_pct = line.split('%').next()?;
    let num = before_pct.rsplit(' ').next()?.trim();
    num.parse::<f64>().ok().map(|v| v.clamp(0.0, 100.0) as u64)
}

/// 从输出行定位最终产物路径 (合并结果 > 已存在 > 下载目标)。
///
/// 注意同时扫描 stderr 与 stdout: `has already been downloaded` 等行在 stdout。
pub fn find_output_path(run: &YtdlpRun) -> Option<PathBuf> {
    let lines: Vec<&str> = run
        .stderr_lines
        .iter()
        .map(String::as_str)
        .chain(run.stdout.lines())
        .collect();
    for line in lines.iter().rev() {
        if let Some(p) = extract_quoted_after(line, "Merging formats into \"") {
            return Some(PathBuf::from(p));
        }
    }
    for line in lines.iter().rev() {
        if let Some(rest) = line.strip_prefix("[download] ")
            && let Some(p) = rest.strip_suffix(" has already been downloaded")
        {
            return Some(PathBuf::from(p));
        }
    }
    for line in lines.iter().rev() {
        if let Some(idx) = line.find("Destination: ") {
            let p = &line[idx + "Destination: ".len()..];
            if !p.ends_with(".part") && !p.ends_with(".ytdl") {
                return Some(PathBuf::from(p));
            }
        }
    }
    None
}

fn extract_quoted_after<'a>(line: &'a str, marker: &str) -> Option<&'a str> {
    let start = line.find(marker)? + marker.len();
    let rest = &line[start..];
    let end = rest.find('"')?;
    Some(&rest[..end])
}

/// 兜底: 对比下载前后目录快照, 取新增的视频文件 (优先 .mp4)。
pub fn find_new_video_file(before: &[PathBuf], dir: &Path) -> Option<PathBuf> {
    const VIDEO_EXTS: [&str; 6] = ["mp4", "mkv", "webm", "mov", "m4a", "flv"];
    let existed: std::collections::HashSet<_> = before.iter().collect();
    let mut candidates: Vec<PathBuf> = std::fs::read_dir(dir)
        .ok()?
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| {
            p.is_file()
                && !existed.contains(&p.to_path_buf())
                && p.extension().is_some_and(|e| {
                    VIDEO_EXTS.contains(&e.to_string_lossy().to_lowercase().as_str())
                })
        })
        .collect();
    candidates.sort_by_key(|p| {
        std::fs::metadata(p)
            .and_then(|m| m.modified())
            .ok()
            .unwrap_or(std::time::UNIX_EPOCH)
    });
    candidates.into_iter().next_back()
}

/// 分类 yt-dlp stderr, 返回准确的错误提示 (cookie / 网络 / 通用)。
pub fn classify_error(stderr: &str) -> String {
    let s = stderr.to_lowercase();
    if s.contains("sign in to confirm")
        || s.contains("no longer valid")
        || s.contains("login required to confirm your age")
    {
        "cookie 过期或无效。请导出浏览器 cookie 后用 --cookies 指定 (Netscape 格式)。".to_string()
    } else if s.contains("network is unreachable")
        || s.contains("connection reset")
        || s.contains("connection aborted")
        || s.contains("failed to establish")
        || s.contains("temporarily unavailable")
        || s.contains("timed out")
    {
        format!(
            "yt-dlp 网络错误。请检查网络或代理配置 (--proxy / VIDEO_STUDIO_PROXY)。\n原始错误: {stderr}"
        )
    } else {
        format!("yt-dlp 失败:\n{stderr}")
    }
}
