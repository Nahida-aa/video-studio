//! 检查裁切子图是否带白边。
//!
//! ```sh
//! cargo run -p image_tools --bin check-border -- <图片...> [--threshold 245] [--blank-ratio 0.99] [--strict]
//! ```
//!
//! 从四边向内数「基本全白」的行/列，输出每边白边厚度。`--strict` 时只要有一张有白边就退出 1。

use std::path::PathBuf;

use anyhow::{Context, bail};
use clap::Parser;
use image_tools::{edge_min_channel_histograms, edge_non_white_ratios, white_border};

#[derive(Parser)]
#[command(name = "check-border", about = "检查裁切子图是否有白边")]
struct Args {
    /// 一张或多张图片
    files: Vec<PathBuf>,
    /// 白判定阈值：最暗通道 >= 此值算白。默认 245
    #[arg(long, default_value_t = 245)]
    threshold: u8,
    /// 一行/列白像素占比达到多少算白边。默认 0.99
    #[arg(long, default_value_t = 0.99)]
    blank_ratio: f32,
    /// 有白边时退出码 1（供脚本/CI 用）
    #[arg(long)]
    strict: bool,
    /// 额外打印四边「非白占比」(--white-level 控制何为白)
    #[arg(long)]
    ratios: bool,
    /// 额外打印四边 min 通道直方图（看近白渐变有多严重）
    #[arg(long)]
    hist: bool,
    /// --ratios 用的白阈值，默认 255（纯白）
    #[arg(long, default_value_t = 255)]
    white_level: u8,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    if args.files.is_empty() {
        bail!("至少给一张图片");
    }
    let mut bad = 0usize;
    for f in &args.files {
        let img = image::open(f)
            .with_context(|| format!("读取图片失败: {}", f.display()))?
            .to_rgb8();
        let b = white_border(&img, args.threshold, args.blank_ratio);
        println!(
            "{} {}x{}  上={} 右={} 下={} 左={}  {}",
            f.display(),
            img.width(),
            img.height(),
            b.top,
            b.right,
            b.bottom,
            b.left,
            if b.has_any() { "有白边" } else { "无白边" }
        );
        if args.ratios {
            let r = edge_non_white_ratios(&img, args.white_level);
            println!(
                "  非白占比(阈值={})  上={:.2}% 右={:.2}% 下={:.2}% 左={:.2}%",
                args.white_level,
                r.top * 100.0,
                r.right * 100.0,
                r.bottom * 100.0,
                r.left * 100.0
            );
        }
        if args.hist {
            let hist = edge_min_channel_histograms(&img);
            let thresholds = [255u8, 252, 250, 248, 245, 240, 230];
            for (name, h) in [
                ("上", &hist.top),
                ("右", &hist.right),
                ("下", &hist.bottom),
                ("左", &hist.left),
            ] {
                let cells: Vec<String> = thresholds
                    .iter()
                    .map(|&t| {
                        let n: u32 = h[t as usize..].iter().sum();
                        let total = if name == "上" || name == "下" { img.width() } else { img.height() };
                        format!("≥{}: {} ({:.1}%)", t, n, n as f32 / total as f32 * 100.0)
                    })
                    .collect();
                println!("  {}: {}", name, cells.join("  "));
            }
        }
        if b.has_any() {
            bad += 1;
        }
    }
    if args.strict && bad > 0 {
        bail!("{bad} 张图片带白边");
    }
    Ok(())
}
