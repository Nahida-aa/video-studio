//! 分析图片中某几行/列的像素分布，用于定位白边与子图内容的边界。
//!
//! ```sh
//! cargo run -p image_tools --bin analyze -- <图> [--cols 0-5] [--rows 0-5] [--jump] [--rle]
//! ```
//!
//! 默认输出能表达分布特征的摘要：众数 / Top-K / 量化直方图 / 长游程 / 近白占比。
//! `--jump` 打印相邻行/列的众数与中位数跳变（找边界用）。
//! `--rle` 才打印完整无损的 `值*个数` 游程；短碎片可用 `--min-run` 过滤。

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
    /// 打印完整无损 RLE（默认只打印分布摘要）
    #[arg(long)]
    rle: bool,
    /// RLE 最多打印多少个游程
    #[arg(long, default_value_t = 40)]
    rle_max: usize,
    /// RLE 只打印长度 >= 此值的游程
    #[arg(long, default_value_t = 1)]
    min_run: usize,
    /// 量化直方图的桶宽
    #[arg(long, default_value_t = 16)]
    bucket: u8,
    /// Top-K 众数个数
    #[arg(long, default_value_t = 3)]
    top: usize,
    /// 近白阈值（min >= 此值算近白）
    #[arg(long, default_value_t = 245)]
    threshold: u8,
    /// 打印相邻行/列的众数与中位数跳变
    #[arg(long)]
    jump: bool,
    /// 按分布自动把行/列分组（打印类别归属）
    #[arg(long)]
    cluster: bool,
    /// 分组距离阈值：归一化直方图 L1/2，默认 0.15
    #[arg(long, default_value_t = 0.15)]
    cluster_threshold: f32,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    let img = image::open(&args.input)
        .with_context(|| format!("读取图片失败: {}", args.input.display()))?
        .to_rgb8();
    println!("{}  {}x{}", args.input.display(), img.width(), img.height());
    if args.bucket == 0 {
        bail!("--bucket 必须 > 0");
    }

    let cols = parse_spec(&args.cols)?;
    for &x in &cols {
        check_index(x as u32, img.width(), "列")?;
        print_line(&img, true, x, &args);
    }
    if args.jump {
        print_jumps(&img, true, &cols, &args);
    }
    if args.cluster {
        print_clusters(&img, true, &cols, &args);
    }

    if let Some(spec) = &args.rows {
        let rows = parse_spec(spec)?;
        for &y in &rows {
            check_index(y as u32, img.height(), "行")?;
            print_line(&img, false, y, &args);
        }
        if args.jump {
            print_jumps(&img, false, &rows, &args);
        }
        if args.cluster {
            print_clusters(&img, false, &rows, &args);
        }
    }
    Ok(())
}

fn check_index(index: u32, len: u32, axis: &str) -> anyhow::Result<()> {
    if index >= len {
        bail!("{axis}{index} 超出范围 {len}");
    }
    Ok(())
}

fn counts(rle: &[(u8, usize)]) -> [usize; 256] {
    let mut out = [0usize; 256];
    for &(v, n) in rle {
        out[v as usize] += n;
    }
    out
}

fn top_modes(counts: &[usize; 256], k: usize) -> Vec<(u8, usize)> {
    let mut v: Vec<(u8, usize)> = counts
        .iter()
        .enumerate()
        .map(|(i, &n)| (i as u8, n))
        .filter(|&(_, n)| n > 0)
        .collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    v.truncate(k);
    v
}

fn print_line(img: &image::RgbImage, vertical: bool, index: usize, args: &Args) {
    let stats = line_stats(img, vertical, index, args.threshold);
    let rle = min_channel_rle(img, vertical, index);
    let counts = counts(&rle);
    let total: usize = counts.iter().sum();
    let modes = top_modes(&counts, args.top);
    let mode_str: Vec<String> = modes
        .iter()
        .map(|&(v, n)| format!("{v}:{} ({:.1}%)", n, n as f32 / total as f32 * 100.0))
        .collect();
    let axis = if vertical { "col" } else { "row" };

    println!(
        "{axis}{index}: 众数={} 中位数={} 近白={:.1}% 最长非近白段={}@{} 段数={}",
        mode_str.first().cloned().unwrap_or_else(|| "-".into()),
        stats.median,
        stats.near_white_ratio * 100.0,
        stats.longest_content_run,
        stats.run_start,
        stats.run_count
    );
    if modes.len() > 1 {
        println!("  Top{}: {}", modes.len(), mode_str.join(", "));
    }

    // 量化直方图：把 0..255 按桶宽合并，只打印占比 >=0.5% 的桶。
    let mut buckets = vec![0usize; 256 / args.bucket as usize + 1];
    for (v, &n) in counts.iter().enumerate() {
        buckets[v as usize / args.bucket as usize] += n;
    }
    let bucket_str: Vec<String> = buckets
        .iter()
        .enumerate()
        .filter(|&(_, &n)| n as f32 / total as f32 >= 0.005)
        .map(|(i, &n)| {
            let lo = i as u8 * args.bucket;
            let hi = lo.saturating_add(args.bucket - 1);
            format!("{lo}-{hi}:{:.1}%", n as f32 / total as f32 * 100.0)
        })
        .collect();
    println!("  分布({}宽): {}", args.bucket, bucket_str.join(" "));

    let long: Vec<(u8, usize)> = rle
        .iter()
        .copied()
        .filter(|&(_, n)| n >= args.min_run)
        .collect();
    let long_str: Vec<String> = long
        .iter()
        .take(args.rle_max)
        .map(|&(v, n)| format!("{v}*{n}"))
        .collect();
    println!(
        "  长游程(>={}): {}{}",
        args.min_run,
        long_str.join(", "),
        if long.len() > args.rle_max {
            format!(" ... (共 {} 个游程，原始 {} 个)", long.len(), rle.len())
        } else {
            String::new()
        }
    );

    if args.rle {
        let all: Vec<String> = rle
            .iter()
            .take(args.rle_max)
            .map(|&(v, n)| format!("{v}*{n}"))
            .collect();
        println!(
            "  完整RLE: {}{}",
            all.join(", "),
            if rle.len() > args.rle_max {
                format!(" ... (共 {} 个游程)", rle.len())
            } else {
                String::new()
            }
        );
    }
}

fn print_jumps(img: &image::RgbImage, vertical: bool, indices: &[usize], args: &Args) {
    println!("--- 相邻跳变 (众数 / 中位数) ---");
    for pair in indices.windows(2) {
        let get = |i: usize| {
            let rle = min_channel_rle(img, vertical, i);
            let c = counts(&rle);
            let total: usize = c.iter().sum();
            let (v, n) = top_modes(&c, 1).first().copied().unwrap_or((0, 0));
            (v, n as f32 / total as f32 * 100.0, line_stats(img, vertical, i, args.threshold).median)
        };
        let (am, an, amed) = get(pair[0]);
        let (bm, bn, bmed) = get(pair[1]);
        let axis = if vertical { "col" } else { "row" };
        println!(
            "{axis}{}→{}: 众数 {}→{} ({:.1}%→{:.1}%, Δ={:+})  中位数 {}→{} (Δ={:+})",
            pair[0], pair[1], am, bm, an, bn, bm as i32 - am as i32,
            amed, bmed, bmed as i32 - amed as i32
        );
    }
}

fn hist_line(img: &image::RgbImage, vertical: bool, index: usize, bucket: u8) -> Vec<f32> {
    let mut buckets = vec![0usize; 256 / bucket as usize + 1];
    for (v, n) in min_channel_rle(img, vertical, index) {
        buckets[v as usize / bucket as usize] += n;
    }
    let total: usize = buckets.iter().sum();
    if total == 0 {
        return buckets.into_iter().map(|_| 0.0).collect();
    }
    buckets.into_iter().map(|n| n as f32 / total as f32).collect()
}

fn hist_distance(a: &[f32], b: &[f32]) -> f32 {
    a.iter().zip(b).map(|(x, y)| (x - y).abs()).sum::<f32>() / 2.0
}

fn print_clusters(img: &image::RgbImage, vertical: bool, indices: &[usize], args: &Args) {
    let mut groups: Vec<Vec<usize>> = Vec::new();
    let mut centroids: Vec<Vec<f32>> = Vec::new();
    for &i in indices {
        let h = hist_line(img, vertical, i, args.bucket);
        match centroids.last_mut() {
            Some(c) if hist_distance(c, &h) <= args.cluster_threshold => {
                for (a, b) in c.iter_mut().zip(&h) {
                    *a = (*a + b) / 2.0;
                }
                groups.last_mut().unwrap().push(i);
            }
            _ => {
                groups.push(vec![i]);
                centroids.push(h);
            }
        }
    }
    let axis = if vertical { "col" } else { "row" };
    println!("--- 分布分组 (阈值 {:.2}, 桶宽 {}) ---", args.cluster_threshold, args.bucket);
    for (k, g) in groups.iter().enumerate() {
        let members: Vec<String> = g.iter().map(|&i| format!("{axis}{i}")).collect();
        println!("  类{k}: {}", members.join(", "));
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
