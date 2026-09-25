//! 从视频提取音频流。默认无损直拷 (`-c:a copy`, 不重编码)。
//! 指定 `-f <编码>` 则重编码为目标的编码, 目标与源编码相同时仍直拷。
//!
//! ```sh
//! cargo run -p tools --bin audio -- <视频文件> [输出文件] [-f aac|mp3|opus|vorbis|flac]
//! ```

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, bail};
use clap::{Parser, ValueEnum};

use tools::probe;

#[derive(Parser)]
#[command(name = "audio", about = "从视频提取音频流 (默认无损直拷)")]
struct Args {
    /// 视频文件
    file: PathBuf,
    /// 输出文件; 默认与源同目录同名, 扩展名按音频格式选择
    out: Option<PathBuf>,
    /// 目标音频编码; 缺省则无损直拷, 指定后重编码 (与源相同编码时仍直拷)
    #[arg(short, long)]
    format: Option<AudioFormat>,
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

fn main() -> anyhow::Result<()> {
    let args = Args::parse();

    let info = probe(&args.file).with_context(|| format!("探测失败: {}", args.file.display()))?;
    let Some(audio) = &info.audio else {
        bail!("{} 没有音轨, 无从提取", args.file.display());
    };

    // 决定 (容器扩展名, ffmpeg 音频参数):
    // 指定了目标格式 → 目标编码与源相同则直拷, 否则重编码
    // 未指定 → 按源码流找可直拷的容器, 没有就报错而非静默转码
    let (ext, codec_arg) = match args.format {
        Some(fmt) => {
            let codec_arg = if fmt.codec() == audio.codec {
                "copy".to_string()
            } else {
                fmt.encoder().to_string()
            };
            (fmt.ext(), codec_arg)
        }
        None => {
            let Some(ext) = container_for(&audio.codec) else {
                bail!("音频编码 '{}' 的无损直拷容器未配置, 请手动处理或 -f 指定编码", audio.codec);
            };
            (ext, "copy".to_string())
        }
    };

    let out = args
        .out
        .clone()
        .unwrap_or_else(|| default_output(&args.file, ext));
    if let Some(parent) = out.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("创建输出目录失败: {}", parent.display()))?;
    }

    let status = Command::new("ffmpeg")
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(&args.file)
        .arg("-vn")
        .args(["-c:a", &codec_arg])
        .arg(&out)
        .status()
        .context("无法执行 ffmpeg (请先安装)")?;
    if !status.success() {
        bail!("ffmpeg 失败 ({status})");
    }

    eprintln!("[audio] {} → {}", audio.codec, out.display());
    Ok(())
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
        assert_eq!(AudioFormat::Vorbis.encoder(), "libvorbis");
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
}
