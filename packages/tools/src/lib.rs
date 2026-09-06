//! video-studio 的离线视频工具集。
//!
//! 核心逻辑都放这里，`src/bin/` 下只做命令行解析，便于单测。
//! ffmpeg / ffprobe 以子进程调用，不引入原生绑定（省一整棵编译依赖树）。

pub mod media;
pub mod order;
pub mod plan;

pub use media::{AudioStream, MediaInfo, VideoStream, probe};
pub use order::{episode_numbers, missing_numbers, natural_cmp, scan_videos};
pub use plan::{Plan, plan_concat};
