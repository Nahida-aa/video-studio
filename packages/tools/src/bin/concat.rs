//! 把一个目录下的视频按自然序拼成一个文件。
//!
//! ```sh
//! cargo run -p tools --bin concat -- <目录> [-o 输出.mp4] [--dry-run] [--force-reencode]
//! ```

use std::io::BufRead;
use std::path::PathBuf;
use std::process::{Command, Stdio};

use anyhow::{Context, bail};
use clap::Parser;
use indicatif::{ProgressBar, ProgressStyle};
use tools::plan::{Plan, concat_list_content, copy_args, plan_concat, reencode_args};
use tools::{probe, scan_videos};

#[derive(Parser)]
#[command(name = "concat", about = "按自然序把目录下的视频拼成一个文件")]
struct Args {
    /// 视频所在目录
    dir: PathBuf,
    /// 输出目录；默认 <目录>/out/，输出文件名为 <目录名>.mp4
    #[arg(short, long)]
    out: Option<PathBuf>,
    /// 只打印将要执行的 ffmpeg 命令，不真的执行
    #[arg(long)]
    dry_run: bool,
    /// 即使参数一致也强制重编码（用于统一编码/去黑边）
    #[arg(long)]
    force_reencode: bool,
    /// 缺集时不停止，带着缺口继续拼接
    #[arg(long)]
    allow_gap: bool,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();

    let videos = scan_videos(&args.dir)?;
    if videos.is_empty() {
        bail!("{} 下没有找到视频文件", args.dir.display());
    }
    eprintln!("[scan] 找到 {} 个视频", videos.len());
    for (i, v) in videos.iter().take(3).enumerate() {
        eprintln!(
            "       {}. {}",
            i + 1,
            v.file_name().unwrap_or_default().to_string_lossy()
        );
    }
    if videos.len() > 3 {
        eprintln!("       …  {} (共 {})", videos.last().unwrap().display(), videos.len());
    }

    // 缺集检测：只对「第N集」式命名触发 (视频 ID / 日期等命名会误报，跳过)。
    // 默认直接停止——来源不全的合集拼出来也是残次品，缺集往往意味着下载遗漏；
    // dry-run 用于预览、--allow-gap 是明确的例外通道，这两种情况只告警。
    if let Some(eps) = tools::order::episode_numbers(&videos) {
        let nums: Vec<u64> = eps.iter().map(|(n, _)| *n).collect();
        let missing = tools::order::missing_numbers(&nums);
        if !missing.is_empty() {
            let list = missing
                .iter()
                .map(std::string::ToString::to_string)
                .collect::<Vec<_>>()
                .join(", ");
            if args.dry_run || args.allow_gap {
                let why = if args.allow_gap {
                    "--allow-gap"
                } else {
                    "dry-run 预览"
                };
                eprintln!("[warn] 来源不全: 缺少第 {list} 号 ({why}, 继续拼接)");
            } else {
                bail!(
                    "来源不全: 缺少第 {list} 号 (现有 {} 个文件)。\n\
                     补齐后重试; 若确认要带缺口拼接, 加 --allow-gap",
                    videos.len()
                );
            }
        }
    }

    // 探测：任何一个失败就整体中止（保证顺序与完整性，不做半成品）
    let mut infos = Vec::with_capacity(videos.len());
    for v in &videos {
        let info = probe(v)?;
        eprintln!(
            "[probe] {} {}x{} {}fps {} {}",
            info.video.codec,
            info.video.width,
            info.video.height,
            info.video.fps,
            info.video.pix_fmt,
            v.file_name().unwrap_or_default().to_string_lossy(),
        );
        infos.push(info);
    }

    let total_secs: f64 = infos.iter().map(|i| i.duration).sum();
    let mut plan = plan_concat(&infos)?;
    if args.force_reencode {
        plan = tools::plan::force_reencode_plan(&infos);
    }

    // 输出文件：<输出目录>/<目录名>.mp4；输出目录默认 <输入目录>/out/
    let stem = args
        .dir
        .file_name()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| "output".into());
    let out_dir = args.out.clone().unwrap_or_else(|| args.dir.join("out"));
    let out = out_dir.join(format!("{stem}.mp4"));
    std::fs::create_dir_all(&out_dir)
        .with_context(|| format!("创建输出目录失败: {}", out_dir.display()))?;

    match &plan {
        Plan::Copy { .. } => eprintln!(
            "[plan] 参数一致 → concat demuxer 无损直拼 (-c copy)，预计 {} 秒",
            total_secs.round()
        ),
        Plan::Reencode { target, .. } => eprintln!(
            "[plan] 参数不一致 → 重编码统一到 {}x{} @ {}fps ({})，预计 {} 秒",
            target.width,
            target.height,
            target.fps,
            if target.has_audio { "含音频" } else { "无音频" },
            total_secs.round()
        ),
    }

    // 组装 ffmpeg 参数（列表文件只在 Copy 路径需要）
    let list_path = out.with_extension("concat-list.txt");
    let base = match &plan {
        Plan::Copy { files } => {
            std::fs::write(&list_path, concat_list_content(files))
                .with_context(|| format!("写拼接列表失败: {}", list_path.display()))?;
            copy_args(&list_path, &out)
        }
        Plan::Reencode { target, .. } => reencode_args(&infos, target, &out),
    };

    // 进度开关要插在输出路径之前
    let mut ffmpeg_args = base;
    let out_arg = ffmpeg_args.pop().expect("参数末尾是输出路径");
    ffmpeg_args.extend(["-progress".into(), "pipe:1".into(), out_arg]);

    if args.dry_run {
        println!("ffmpeg {}", quote_args(&ffmpeg_args));
        return Ok(());
    }

    let run = run_ffmpeg(&ffmpeg_args, total_secs);
    // 成功失败都要清理列表文件 (失败路径尤其容易漏)
    if list_path.exists() {
        let _ = std::fs::remove_file(&list_path);
    }
    run?;

    // 校验：输出时长应≈各段之和（元数据舍入会带来毫秒级差异）
    let got = probe(&out).with_context(|| format!("校验产物失败: {}", out.display()))?;
    let diff = (got.duration - total_secs).abs();
    eprintln!(
        "[done] {} ({:.2}s, 预期 {:.2}s, 差 {:.3}s)",
        out.display(),
        got.duration,
        total_secs,
        diff
    );
    if diff > 1.0 {
        eprintln!(
            "[warn] 时长差异 {:.3}s 偏大，可能有片段未拼入，请抽查",
            diff
        );
    }
    Ok(())
}

fn run_ffmpeg(args: &[String], total_secs: f64) -> anyhow::Result<()> {
    let mut child = Command::new("ffmpeg")
        .args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .context("无法执行 ffmpeg（请先安装）")?;

    let stdout = child.stdout.take().context("无法获取 ffmpeg stdout")?;
    let stderr = child.stderr.take().context("无法获取 ffmpeg stderr")?;
    // stderr 单独线程读：ffmpeg 输出量大时，串行只读一个流会撑满另一个的管道缓冲区
    let stderr_handle = std::thread::spawn(move || {
        let mut lines = Vec::new();
        for line in std::io::BufReader::new(stderr).lines() {
            match line {
                Ok(l) => lines.push(l),
                Err(_) => break,
            }
        }
        lines
    });

    let pb = ProgressBar::new(100);
    pb.set_style(
        ProgressStyle::with_template("[拼接] [{bar:30.cyan/blue}] {pos}% ({eta})")
            .unwrap_or_else(|_| ProgressStyle::default_bar()),
    );
    for line in std::io::BufReader::new(stdout).lines() {
        if let Ok(line) = line
            && let Some(secs) = parse_progress_secs(&line)
            && total_secs > 0.0
        {
            let pct = (secs / total_secs * 100.0).clamp(0.0, 100.0);
            pb.set_position(pct as u64);
        }
    }
    pb.finish_and_clear();

    let stderr_lines = stderr_handle.join().ok().unwrap_or_default();
    let status = child.wait()?;
    if !status.success() {
        bail!("ffmpeg 失败:\n{}", stderr_lines.join("\n"));
    }
    Ok(())
}

/// 从 `-progress` 输出里取已处理秒数（优先 out_time_us）。
fn parse_progress_secs(line: &str) -> Option<f64> {
    if let Some(v) = line.strip_prefix("out_time_us=") {
        let us: f64 = v.trim().parse().ok()?;
        return Some(us / 1_000_000.0);
    }
    if let Some(v) = line.strip_prefix("out_time_ms=") {
        let ms: f64 = v.trim().parse().ok()?;
        return Some(ms / 1_000.0);
    }
    None
}

/// 打印时给 shell 会特殊解释的参数加引号，方便直接复制到终端里跑
fn quote_args(args: &[String]) -> String {
    args.iter()
        .map(|a| {
            if a.chars().any(|c| " ;'\"[]()$".contains(c)) {
                format!("'{a}'")
            } else {
                a.clone()
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn progress_line_parsing() {
        assert_eq!(parse_progress_secs("out_time_us=12345678"), Some(12.345678));
        assert_eq!(parse_progress_secs("out_time_ms=5000"), Some(5.0));
        assert_eq!(parse_progress_secs("progress=continue"), None);
    }

    #[test]
    fn output_goes_to_out_subdir_of_input_dir() {
        // 默认输出 = <输入目录>/out/<目录名>.mp4 (与 main 里的推导保持一致)
        let dir = Path::new("/dl/深宫团宠（30集）");
        let stem = dir.file_name().unwrap().to_str().unwrap();
        let out_dir = dir.join("out");
        let out = out_dir.join(format!("{stem}.mp4"));
        assert_eq!(out, PathBuf::from("/dl/深宫团宠（30集）/out/深宫团宠（30集）.mp4"));
        // 指定 -o 时语义是输出目录, 文件名仍取目录名
        let out_dir = Path::new("/tmp/elsewhere");
        let out = out_dir.join(format!("{stem}.mp4"));
        assert_eq!(out, PathBuf::from("/tmp/elsewhere/深宫团宠（30集）.mp4"));
    }
}
