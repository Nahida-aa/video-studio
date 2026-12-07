//! 分析图片中某几行/列的像素分布，用于定位白边与子图内容的跳变。
//!
//! ```sh
//! cargo run -p image_tools --bin analyze -- <图片> [--cols 0-5] [--rows 0-5] [--rle-max 40] [--jump]
//! ```
//!
//! 输出每行的 `min(r,g,b)` 游程编码 `值*个数`，以及中位数、近白占比、最长连续
//! 非近白段。`--jump` 额外打印相邻行/列中位数的跳变，便于找真实边界。

use std::path::PathBuf;

use anyhow::{Context, bail};
use clap::Parser;
use image_tools::{line_stats, min_channel_rle};

#[derive(Parser)]
#[command(name = "analyze", about = "分析行/列像素分布与跳变")]
struct Args {
    input: PathBuf,
    /// 要分析的列，如 0-5 或 0,2,7
    #[arg(long, default_value = "0-4")]
    cols: String,
    /// 要分析的行，如 0-5
    #[arg(long)]
    rows: Option<String>,
    /// 每条线最多打印多少个游程
    #[arg(long, default_value_t = 40)]
    rle_max: usize,
    /// 只打印长度 >= 此值的游程（滤掉 1-2px 的碎片）
    #[arg(long, default_value_t = 1)]
    min_run: usize,
    /// 近白阈值（min >= 此值算近白）
    #[arg(long, default_value_t = 245)]
    threshold: u8,
    /// 打印相邻行/列中位数跳变
    #[arg(long)]
    jump: bool,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    let img = image::open(&args.input)
        .with_context(|| format!("读取图片失败: {}", args.input.display()))?
        .to_rgb8();
    println!("{}  {}x{}", args.input.display(), img.width(), img.height());

    let cols = parse_spec(&args.cols)?;
    for &x in &cols {
        if x as u32 >= img.width() {
            bail!("列 {x} 超出宽度 {}", img.width());
        }
        print_line(&img, true, x, &args);
    }
    if args.jump {
        print_jumps(&img, true, &cols, &args);
    }

    if let Some(spec) = &args.rows {
        let rows = parse_spec(spec)?;
        for &y in &rows {
            if y as u32 >= img.height() {
                bail!("行 {y} 超出高度 {}", img.height());
            }
            print_line(&img, false, y, &args);
        }
        if args.jump {
            print_jumps(&img, false, &rows, &args);
        }
    }
    Ok(())
}

fn print_line(img: &image::RgbImage, vertical: bool, index: usize, args: &Args) {
    let stats = line_stats(img, vertical, index, args.threshold);
    let rle = min_channel_rle(img, vertical, index);
    let filtered: Vec<(u8, usize)> = rle
        .iter()
        .copied()
        .filter(|&(_, n)| n >= args.min_run)
        .collect();
    let shown: Vec<String> = filtered
        .iter()
        .take(args.rle_max)
        .map(|&(v, n)| format!("{v}*{n}"))
        .collect();
    let suffix = if filtered.len() > args.rle_max {
        format!(" ... (共 {} 个游程，原始 {} 个)", filtered.len(), rle.len())
    } else {
        String::new()
    };
    let axis = if vertical { "col" } else { "row" };
    println!(
        "{axis}{index}: median={} 近白={:.1}% 最长非近白段={}@{} 段数={}",
        stats.median,
        stats.near_white_ratio * 100.0,
        stats.longest_content_run,
        stats.run_start,
        stats.run_count
    );
    println!("  RLE: {}{}", shown.join(", "), suffix);
}

fn print_jumps(img: &image::RgbImage, vertical: bool, indices: &[usize], args: &Args) {
    println!("--- 相邻中位数跳变 ---");
    for pair in indices.windows(2) {
        let a = line_stats(img, vertical, pair[0], args.threshold).median as i32;
        let b = line_stats(img, vertical, pair[1], args.threshold).median as i32;
        let axis = if vertical { "col" } else { "row" };
        println!("{axis}{}→{}: {} → {}  Δ={:+}", pair[0], pair[1], a, b, b - a);
    }
}

fn parse_spec(s: &str) -> anyhow::Result<Vec<usize>> {
    let mut out = Vec::new();
    for part in s.split(',') {
        let part = part.trim();
        if part.is_empty() {
            continue;
        }
        if let Some((a, b)) = part.split_once('-') {
            let a: usize = a.trim().parse().with_context(|| format!("非法范围: {part}"))?;
            let b: usize = b.trim().parse().with_context(|| format!("非法范围: {part}"))?;
            if a > b {
                bail!("范围反了: {part}");
            }
            out.extend(a..=b);
        } else {
            out.push(part.parse().with_context(|| format!("非法序号: {part}"))?);
        }
    }
    Ok(out)
}
