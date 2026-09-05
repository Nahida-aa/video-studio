//! 拼接方案决策与 ffmpeg 参数生成。
//!
//! 两条路线：
//! - [`Plan::Copy`]：所有片段流参数一致 → concat demuxer + `-c copy`，无损且秒级完成。
//! - [`Plan::Reencode`]：参数不一致 → 统一到目标画布（等比缩放 + 居中黑边）后重编码。

use std::path::{Path, PathBuf};

use anyhow::anyhow;

use crate::media::MediaInfo;

/// 输出编码（H.264 兼容性最好）。
const VIDEO_CODEC: &str = "libx264";
const CRF: &str = "20";
const PRESET: &str = "medium";
const AUDIO_CODEC: &str = "aac";
const AUDIO_BITRATE: &str = "128k";
/// 统一像素格式：H.264 下 yuv420p 兼容性最好（10bit 源会降到 8bit）。
const PIX_FMT: &str = "yuv420p";

/// 重编码时的目标规格。
#[derive(Debug, Clone, PartialEq)]
pub struct Target {
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub pix_fmt: String,
    pub sample_rate: u32,
    pub channels: u32,
    /// 是否输出音轨（全部输入都无音轨时为 false）。
    pub has_audio: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub enum Plan {
    /// 流参数一致，可无损直拼。
    Copy { files: Vec<PathBuf> },
    /// 需要统一规格后重编码。
    Reencode { files: Vec<PathBuf>, target: Target },
}

impl Plan {
    /// 目标规格（Copy 时为 None）。
    pub fn target(&self) -> Option<&Target> {
        match self {
            Plan::Copy { .. } => None,
            Plan::Reencode { target, .. } => Some(target),
        }
    }
}

/// 依据探测结果决定拼接方案。
pub fn plan_concat(infos: &[MediaInfo]) -> anyhow::Result<Plan> {
    let files: Vec<PathBuf> = infos.iter().map(|i| i.path.clone()).collect();
    match infos.split_first() {
        None => Err(anyhow!("没有可拼接的视频")),
        Some((first, _)) if uniform(infos, first) => Ok(Plan::Copy { files }),
        Some(_) => Ok(Plan::Reencode {
            files,
            target: target_for(infos),
        }),
    }
}

/// 无视参数一致性，强制生成重编码方案（`--force-reencode` 用）。
pub fn force_reencode_plan(infos: &[MediaInfo]) -> Plan {
    Plan::Reencode {
        files: infos.iter().map(|i| i.path.clone()).collect(),
        target: target_for(infos),
    }
}

/// 是否所有片段的流参数都一致（可以 -c copy）。
fn uniform(infos: &[MediaInfo], first: &MediaInfo) -> bool {
    let v0 = &first.video;
    let video_same = infos.iter().all(|i| {
        let v = &i.video;
        v.codec == v0.codec
            && v.width == v0.width
            && v.height == v0.height
            && v.pix_fmt == v0.pix_fmt
            && same_fps(v.fps, v0.fps)
    });
    video_same && audio_uniform(infos, first)
}

fn audio_uniform(infos: &[MediaInfo], first: &MediaInfo) -> bool {
    match first.audio.as_ref() {
        // 首个无音轨：要求全部都没有（有音轨的会被丢掉，不能算一致）
        None => infos.iter().all(|i| i.audio.is_none()),
        Some(a0) => infos.iter().all(|i| match i.audio.as_ref() {
            Some(a) => {
                a.codec == a0.codec
                    && a.sample_rate == a0.sample_rate
                    && a.channels == a0.channels
            }
            None => false,
        }),
    }
}

fn same_fps(a: f64, b: f64) -> bool {
    (a - b).abs() < 0.001
}

/// 目标规格：画布取最大宽高（不含裁切），帧率/采样率取最大。
fn target_for(infos: &[MediaInfo]) -> Target {
    let width = infos.iter().map(|i| i.video.width).max().unwrap_or(0);
    let height = infos.iter().map(|i| i.video.height).max().unwrap_or(0);
    let fps = infos
        .iter()
        .map(|i| i.video.fps)
        .fold(0.0, f64::max);
    let sample_rate = infos
        .iter()
        .filter_map(|i| i.audio.as_ref())
        .map(|a| a.sample_rate)
        .max()
        .unwrap_or(44100);
    let channels = infos
        .iter()
        .filter_map(|i| i.audio.as_ref())
        .map(|a| a.channels)
        .max()
        .unwrap_or(2);
    let has_audio = infos.iter().any(|i| i.audio.is_some());

    Target {
        // yuv420 下 H.264 要求宽高都是偶数，否则 ffmpeg 直接报错退出。
        width: even(width),
        height: even(height),
        fps,
        pix_fmt: PIX_FMT.to_string(),
        sample_rate,
        channels,
        has_audio,
    }
}

fn even(n: u32) -> u32 {
    if n.is_multiple_of(2) {
        n
    } else {
        n + 1
    }
}

/// concat demuxer 列表文件的内容。
///
/// 路径里的单引号要转义成 `'\''`，否则 ffmpeg 会截断路径。
// 注意用 &[PathBuf] 而不是 &[Path]：`Path` 是 !Sized，不能作为切片元素。
pub fn concat_list_content(files: &[PathBuf]) -> String {
    let mut s = String::new();
    for f in files {
        // concat demuxer 把列表里的相对路径按「列表文件所在目录」解析，与工具的
        // CWD 语义不一致 (曾导致 ffmpeg 找 tmp/tmp/...)，所以统一写绝对路径。
        let abs = std::path::absolute(f).unwrap_or_else(|_| f.clone());
        let raw = abs.to_string_lossy();
        s.push_str("file '");
        s.push_str(&raw.replace('\'', "'\\''"));
        s.push_str("'\n");
    }
    s
}

/// 生成 `-c copy` 拼接的参数（走 concat demuxer）。
pub fn copy_args(list: &Path, out: &Path) -> Vec<String> {
    vec![
        "-y".into(),
        "-nostdin".into(),
        "-f".into(),
        "concat".into(),
        "-safe".into(),
        "0".into(),
        "-i".into(),
        list.to_string_lossy().into_owned(),
        "-c".into(),
        "copy".into(),
        "-movflags".into(),
        "+faststart".into(),
        out.to_string_lossy().into_owned(),
    ]
}

/// 生成重编码拼接的参数（多输入 + filter_complex）。
pub fn reencode_args(infos: &[MediaInfo], target: &Target, out: &Path) -> Vec<String> {
    let mut args: Vec<String> = vec!["-y".into(), "-nostdin".into()];

    // 1) 每个视频一个输入
    for i in infos {
        args.push("-i".into());
        args.push(i.path.to_string_lossy().into_owned());
    }

    // 2) 无音轨的片段：额外挂一个等长静音输入，否则 concat 的流数对不上
    let mut next_input = infos.len();
    let mut silent_for: Vec<Option<usize>> = Vec::with_capacity(infos.len());
    for i in infos {
        match i.audio {
            Some(_) => silent_for.push(None),
            None if target.has_audio => {
                args.push("-f".into());
                args.push("lavfi".into());
                args.push("-t".into());
                args.push(format!("{:.3}", i.duration.max(0.001)));
                args.push("-i".into());
                args.push(format!(
                    "anullsrc=channel_layout={}:sample_rate={}",
                    channel_layout(target.channels),
                    target.sample_rate
                ));
                silent_for.push(Some(next_input));
                next_input += 1;
            }
            None => silent_for.push(None),
        }
    }

    // 3) filter_complex：逐片段规范化 → concat
    let mut parts: Vec<String> = Vec::new();
    for (idx, _i) in infos.iter().enumerate() {
        parts.push(format!(
            "[{idx}:v]scale={w}:{h}:force_original_aspect_ratio=decrease,\
             pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,\
             fps={fps},setsar=1,format={pix}[v{idx}]",
            w = target.width,
            h = target.height,
            fps = format_fps(target.fps),
            pix = target.pix_fmt,
        ));
        if target.has_audio {
            let a_in = silent_for[idx].unwrap_or(idx);
            parts.push(format!(
                "[{a_in}:a]aresample={sr},aformat=sample_fmts=fltp:channel_layouts={layout}[a{idx}]",
                sr = target.sample_rate,
                layout = channel_layout(target.channels),
            ));
        }
    }

    let n = infos.len();
    let mut chain = String::new();
    for idx in 0..n {
        chain.push_str(&format!("[v{idx}]"));
        if target.has_audio {
            chain.push_str(&format!("[a{idx}]"));
        }
    }
    let outputs = if target.has_audio {
        format!("concat=n={n}:v=1:a=1[outv][outa]")
    } else {
        format!("concat=n={n}:v=1:a=0[outv]")
    };
    parts.push(format!("{chain}{outputs}"));

    args.push("-filter_complex".into());
    args.push(parts.join(";"));

    // 4) 输出
    args.extend([
        "-map".into(),
        "[outv]".into(),
        "-c:v".into(),
        VIDEO_CODEC.into(),
        "-crf".into(),
        CRF.into(),
        "-preset".into(),
        PRESET.into(),
        "-pix_fmt".into(),
        target.pix_fmt.clone(),
    ]);
    if target.has_audio {
        args.extend([
            "-map".into(),
            "[outa]".into(),
            "-c:a".into(),
            AUDIO_CODEC.into(),
            "-b:a".into(),
            AUDIO_BITRATE.into(),
        ]);
    }
    args.extend(["-movflags".into(), "+faststart".into()]);
    args.push(out.to_string_lossy().into_owned());
    args
}

fn channel_layout(channels: u32) -> &'static str {
    match channels {
        1 => "mono",
        _ => "stereo",
    }
}

/// 帧率写成 ffmpeg 能认的形式；非整数用分数近似会导致 concat 抖动，
/// 这里保留 3 位小数（如 29.970）。
fn format_fps(fps: f64) -> String {
    if (fps - fps.round()).abs() < 0.001 {
        format!("{}", fps.round() as u32)
    } else {
        format!("{fps:.3}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::media::{AudioStream, VideoStream};

    fn info(path: &str, w: u32, h: u32, fps: f64, pix: &str) -> MediaInfo {
        MediaInfo {
            path: PathBuf::from(path),
            duration: 10.0,
            video: VideoStream {
                codec: "h264".into(),
                width: w,
                height: h,
                fps,
                pix_fmt: pix.into(),
            },
            audio: Some(AudioStream {
                codec: "aac".into(),
                sample_rate: 44100,
                channels: 2,
            }),
        }
    }

    fn with(mut i: MediaInfo, video: VideoStream) -> MediaInfo {
        i.video = video;
        i
    }

    fn v(codec: &str, w: u32, h: u32, fps: f64, pix: &str) -> VideoStream {
        VideoStream {
            codec: codec.into(),
            width: w,
            height: h,
            fps,
            pix_fmt: pix.into(),
        }
    }

    #[test]
    fn identical_inputs_choose_copy() {
        let infos = vec![info("1.mp4", 1280, 720, 30.0, "yuv420p"); 3];
        assert_eq!(
            plan_concat(&infos).unwrap(),
            Plan::Copy {
                files: vec![
                    PathBuf::from("1.mp4"),
                    PathBuf::from("1.mp4"),
                    PathBuf::from("1.mp4")
                ]
            }
        );
    }

    #[test]
    fn differing_resolution_chooses_reencode() {
        let infos = vec![
            info("a.mp4", 1280, 720, 30.0, "yuv420p"),
            info("b.mp4", 1080, 1920, 30.0, "yuv420p"),
        ];
        let plan = plan_concat(&infos).unwrap();
        // 画布取两者最大宽高，不裁切
        assert_eq!(
            plan.target().unwrap(),
            &Target {
                width: 1280,
                height: 1920,
                fps: 30.0,
                pix_fmt: "yuv420p".into(),
                sample_rate: 44100,
                channels: 2,
                has_audio: true,
            }
        );
    }

    #[test]
    fn differing_fps_or_codec_or_pix_fmt_force_reencode() {
        let base = info("a.mp4", 1280, 720, 30.0, "yuv420p");
        assert!(matches!(
            plan_concat(&[base.clone(), with(info("b.mp4", 0, 0, 60.0, "yuv420p"), v("h264", 1280, 720, 60.0, "yuv420p"))]).unwrap(),
            Plan::Reencode { .. }
        ));
        assert!(matches!(
            plan_concat(&[
                base.clone(),
                with(info("b.mp4", 0, 0, 30.0, "yuv420p"), v("hevc", 1280, 720, 30.0, "yuv420p"))
            ])
            .unwrap(),
            Plan::Reencode { .. }
        ));
        assert!(matches!(
            plan_concat(&[
                base.clone(),
                with(info("b.mp4", 0, 0, 30.0, "yuv420p"), v("h264", 1280, 720, 30.0, "yuv420p10le"))
            ])
            .unwrap(),
            Plan::Reencode { .. }
        ));
    }

    #[test]
    fn odd_dimensions_are_rounded_up_to_even() {
        // H.264 + yuv420p 下奇数宽高会让 ffmpeg 报错退出
        let infos = vec![
            info("a.mp4", 1341, 721, 30.0, "yuv420p"),
            info("b.mp4", 1280, 720, 30.0, "yuv420p"),
        ];
        let t = plan_concat(&infos).unwrap().target().unwrap().clone();
        assert_eq!((t.width, t.height), (1342, 722));
    }

    #[test]
    fn all_silent_inputs_produce_no_audio_track() {
        let mut a = info("a.mp4", 1280, 720, 30.0, "yuv420p");
        a.audio = None;
        let mut b = info("b.mp4", 640, 360, 30.0, "yuv420p");
        b.audio = None;
        let t = plan_concat(&[a, b]).unwrap().target().unwrap().clone();
        assert!(!t.has_audio);
    }

    #[test]
    fn mixed_silent_and_audible_needs_audio() {
        let mut a = info("a.mp4", 1280, 720, 30.0, "yuv420p");
        a.audio = None;
        // 参数故意不一致，强制走重编码分支
        let b = info("b.mp4", 640, 360, 30.0, "yuv420p");
        assert!(plan_concat(&[a, b]).unwrap().target().unwrap().has_audio);
    }

    #[test]
    fn concat_list_escapes_single_quotes() {
        let files = vec![
            PathBuf::from("/tmp/it's/a.mp4"),
            PathBuf::from("/tmp/b.mp4"),
        ];
        assert_eq!(
            concat_list_content(&files),
            "file '/tmp/it'\\''s/a.mp4'\nfile '/tmp/b.mp4'\n"
        );
    }

    #[test]
    fn copy_args_shape() {
        let args = copy_args(Path::new("list.txt"), Path::new("out.mp4"));
        assert!(args.windows(2).any(|w| w == ["-f", "concat"]));
        assert!(args.windows(2).any(|w| w == ["-c", "copy"]));
        assert_eq!(args.last().unwrap(), "out.mp4");
        assert!(args.contains(&"+faststart".to_string()));
    }

    #[test]
    fn reencode_args_build_scale_pad_and_silence() {
        let mut a = info("a.mp4", 1280, 720, 30.0, "yuv420p");
        a.audio = None;
        a.duration = 12.5;
        let b = info("b.mp4", 640, 360, 30.0, "yuv420p");
        let infos = vec![a, b];
        let target = plan_concat(&infos).unwrap().target().unwrap().clone();
        let args = reencode_args(&infos, &target, Path::new("out.mp4"));

        let joined = args.join(" ");
        assert!(joined.contains("-i a.mp4"), "每个片段一个输入");
        assert!(joined.contains("anullsrc="), "无音轨片段要补静音");
        assert!(joined.contains("-t 12.500"), "静音时长要与该片段一致");
        assert!(
            joined.contains("scale=1280:720:force_original_aspect_ratio=decrease"),
            "等比缩放不裁切"
        );
        assert!(joined.contains("pad=1280:720:(ow-iw)/2:(oh-ih)/2"), "黑边居中");
        assert!(joined.contains("setsar=1"), "统一 SAR，否则 concat 会失败");
        assert!(joined.contains("concat=n=2:v=1:a=1[outv][outa]"));
        assert!(joined.contains("-crf 20"));
        assert!(joined.contains("-c:v libx264"));
    }

    #[test]
    fn empty_input_is_an_error() {
        assert!(plan_concat(&[]).is_err());
    }
}
