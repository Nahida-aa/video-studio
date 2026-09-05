//! ffprobe 探测与解析。
//!
//! 用子进程调 ffprobe 拿每个文件的真实流参数，作为「能否无损拼接」的判定依据。

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, anyhow};
use serde::Deserialize;

/// 视频流参数。`width`/`height` 是**显示尺寸**（已按 rotation 元数据校正）。
#[derive(Debug, Clone, PartialEq)]
pub struct VideoStream {
    pub codec: String,
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub pix_fmt: String,
}

/// 音频流参数。
#[derive(Debug, Clone, PartialEq)]
pub struct AudioStream {
    pub codec: String,
    pub sample_rate: u32,
    pub channels: u32,
}

#[derive(Debug, Clone)]
pub struct MediaInfo {
    pub path: PathBuf,
    /// 秒；仅用于进度与结果校验，取不到时为 0。
    pub duration: f64,
    pub video: VideoStream,
    /// 无音轨时为 `None`——拼接时必须给它补静音，否则滤镜流数对不上。
    pub audio: Option<AudioStream>,
}

impl MediaInfo {
    /// 显示宽高（已校正旋转）。
    pub fn size(&self) -> (u32, u32) {
        (self.video.width, self.video.height)
    }
}

// ---- ffprobe JSON 结构（只取关心的字段）----

#[derive(Deserialize)]
struct Probe {
    streams: Option<Vec<Stream>>,
    format: Option<Format>,
}

#[derive(Deserialize)]
struct Stream {
    codec_type: Option<String>,
    codec_name: Option<String>,
    width: Option<u32>,
    height: Option<u32>,
    /// 形如 "30/1"、"30000/1001"
    r_frame_rate: Option<String>,
    pix_fmt: Option<String>,
    /// ffprobe 给的是字符串，如 "44100"
    sample_rate: Option<String>,
    channels: Option<u32>,
    side_data_list: Option<Vec<SideData>>,
}

#[derive(Deserialize)]
struct SideData {
    rotation: Option<f64>,
}

#[derive(Deserialize)]
struct Format {
    duration: Option<String>,
}

/// 探测单个文件；失败即返回 Err（调用方决定是跳过还是中止）。
pub fn probe(path: &Path) -> anyhow::Result<MediaInfo> {
    let out = Command::new("ffprobe")
        .args([
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_streams",
            "-show_format",
        ])
        .arg(path)
        .output()
        .context("无法执行 ffprobe（请先安装 ffmpeg）")?;

    if !out.status.success() {
        return Err(anyhow!(
            "ffprobe 探测失败 {}:\n{}",
            path.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        ));
    }

    from_json(path, &String::from_utf8_lossy(&out.stdout))
}

fn from_json(path: &Path, json: &str) -> anyhow::Result<MediaInfo> {
    let probe: Probe = serde_json::from_str(json)
        .with_context(|| format!("解析 ffprobe 输出失败: {}", path.display()))?;

    let streams = probe.streams.unwrap_or_default();
    let v = streams
        .iter()
        .find(|s| s.codec_type.as_deref() == Some("video"))
        .ok_or_else(|| anyhow!("{} 没有视频流", path.display()))?;
    let a = streams
        .iter()
        .find(|s| s.codec_type.as_deref() == Some("audio"));

    let codec = v
        .codec_name
        .clone()
        .ok_or_else(|| anyhow!("{} 缺少视频编码名", path.display()))?;
    let (width, height) = v
        .width
        .zip(v.height)
        .ok_or_else(|| anyhow!("{} 缺少分辨率", path.display()))?;
    let fps = v
        .r_frame_rate
        .as_deref()
        .and_then(parse_rate)
        .ok_or_else(|| anyhow!("{} 帧率无法解析: {:?}", path.display(), v.r_frame_rate))?;
    let pix_fmt = v
        .pix_fmt
        .clone()
        .ok_or_else(|| anyhow!("{} 缺少像素格式", path.display()))?;

    // 手机竖屏视频常带 rotation=±90：ffprobe 报的是存储尺寸，而 ffmpeg 解码会
    // 自动旋转。这里按旋转校正，避免拿存储尺寸去算画布（会导致画面被裁/被拉）。
    let rotation = v
        .side_data_list
        .as_ref()
        .and_then(|list| list.iter().find_map(|d| d.rotation))
        .unwrap_or(0.0);
    let swap = (rotation.abs() % 180.0 - 90.0).abs() < 1.0;
    let (width, height) = if swap { (height, width) } else { (width, height) };

    let audio = a.map(|a| AudioStream {
        codec: a.codec_name.clone().unwrap_or_default(),
        sample_rate: a
            .sample_rate
            .as_deref()
            .and_then(|s| s.parse().ok())
            .unwrap_or(0),
        channels: a.channels.unwrap_or(0),
    });

    let duration = probe
        .format
        .and_then(|f| f.duration)
        .and_then(|d| d.parse().ok())
        .unwrap_or(0.0);

    Ok(MediaInfo {
        path: path.to_path_buf(),
        duration,
        video: VideoStream {
            codec,
            width,
            height,
            fps,
            pix_fmt,
        },
        audio,
    })
}

/// 解析 "30/1" / "30000/1001"；"0/0" 或无法解析返回 None。
fn parse_rate(s: &str) -> Option<f64> {
    let (num, den) = s.split_once('/')?;
    let num: f64 = num.trim().parse().ok()?;
    let den: f64 = den.trim().parse().ok()?;
    (den > 0.0 && num > 0.0).then_some(num / den)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rate_parsing() {
        assert_eq!(parse_rate("30/1"), Some(30.0));
        assert_eq!(parse_rate("30000/1001").map(|v| (v * 100.0).round() / 100.0), Some(29.97));
        assert_eq!(parse_rate("60/1"), Some(60.0));
        assert_eq!(parse_rate("0/0"), None, "0/0 是无效帧率");
        assert_eq!(parse_rate("30"), None);
        assert_eq!(parse_rate("abc/1"), None);
    }

    #[test]
    fn parses_typical_probe_output() {
        let json = r#"{
            "streams": [
                {"codec_type":"video","codec_name":"h264","width":1280,"height":720,
                 "r_frame_rate":"30/1","pix_fmt":"yuv420p"},
                {"codec_type":"audio","codec_name":"aac","sample_rate":"44100","channels":2}
            ],
            "format": {"duration":"2851.489022"}
        }"#;
        let info = from_json(Path::new("a.mp4"), json).unwrap();
        assert_eq!(info.video.codec, "h264");
        assert_eq!(info.size(), (1280, 720));
        assert_eq!(info.video.fps, 30.0);
        assert_eq!(info.video.pix_fmt, "yuv420p");
        assert_eq!(info.audio.unwrap().sample_rate, 44100);
        assert!((info.duration - 2851.489022).abs() < 1e-6);
    }

    #[test]
    fn rotated_video_swaps_dimensions() {
        // 存储 1920x1080 + rotation -90 → 显示为 1080x1920 竖屏
        let json = r#"{
            "streams": [
                {"codec_type":"video","codec_name":"h264","width":1920,"height":1080,
                 "r_frame_rate":"30/1","pix_fmt":"yuv420p",
                 "side_data_list":[{"side_data_type":"Display Matrix","rotation":-90}]}
            ],
            "format": {"duration":"10.0"}
        }"#;
        let info = from_json(Path::new("phone.mp4"), json).unwrap();
        assert_eq!(info.size(), (1080, 1920), "±90 旋转应交换宽高");

        // 180° 不交换
        let json180 = json.replace("\"rotation\":-90", "\"rotation\":180");
        let info = from_json(Path::new("phone.mp4"), &json180).unwrap();
        assert_eq!(info.size(), (1920, 1080));
    }

    #[test]
    fn missing_audio_is_none() {
        let json = r#"{
            "streams": [
                {"codec_type":"video","codec_name":"av1","width":1080,"height":1920,
                 "r_frame_rate":"60/1","pix_fmt":"yuv420p"}
            ],
            "format": {"duration":"5.0"}
        }"#;
        let info = from_json(Path::new("silent.webm"), json).unwrap();
        assert!(info.audio.is_none(), "无音轨必须显式为 None");
    }

    #[test]
    fn errors_on_missing_video_stream() {
        let json = r#"{"streams":[{"codec_type":"audio","codec_name":"aac"}]}"#;
        assert!(from_json(Path::new("x.mp3"), json).is_err());
    }

    #[test]
    fn errors_on_unparseable_fps() {
        let json = r#"{"streams":[{"codec_type":"video","codec_name":"h264",
            "width":1280,"height":720,"r_frame_rate":"0/0","pix_fmt":"yuv420p"}]}"#;
        let err = from_json(Path::new("x.mp4"), json).unwrap_err();
        assert!(err.to_string().contains("帧率"));
    }
}
