//! 把「多张图拼在一张图里」的上传图切成紧致子图，供视频制作使用。
//!
//! ```sh
//! cargo run -p image_tools --bin split -- <图片或目录> [--out <目录>] [--threshold 245] [--min-gap 4]
//! ```
//!
//! 输出：`<name>_preview.png`（带框原图，人工核对）与 `<name>-<序号>.png`（紧致子图）。

use std::path::{Path, PathBuf};

use anyhow::{Context, bail};
use clap::Parser;
use image_tools::{Options, Rect, annotate, split_image, trim_content_mode};

#[derive(Parser)]
#[command(name = "split", about = "从拼图中精确抠出每张子图（无多余白边）")]
struct Args {
    /// 图片文件，或包含图片的目录
    input: PathBuf,
    /// 输出目录，默认 <输入所在目录>/out/
    #[arg(short, long)]
    out: Option<PathBuf>,
    /// 背景色容差：每通道与背景色最大差值 <= 此值算背景。默认 12
    #[arg(long, default_value_t = 12)]
    bg_tolerance: u8,
    /// 手动指定背景色 R,G,B（不指定则从画布四边采样）
    #[arg(long)]
    bg_color: Option<String>,
    /// 子图最小面积（像素），默认源图面积 1/200
    #[arg(long)]
    min_area: Option<u32>,
    /// 关闭切后边缘内缩（默认开启）
    #[arg(long)]
    no_trim_white: bool,
    /// 非白像素众数档达到多少算外溢/间隙。默认 220
    #[arg(long, default_value_t = 220)]
    band_max: u8,
    /// 非白像素占比低于多少算间隙线。默认 0.05
    #[arg(long, default_value_t = 0.05)]
    content_mass: f32,
    /// 近白像素占比达到多少才可能是外溢。默认 0.3
    #[arg(long, default_value_t = 0.3)]
    near_mass: f32,
    /// 亮度分档宽度。默认 16
    #[arg(long, default_value_t = 16)]
    bucket: u8,
    /// 每条边最多裁多少行/列，防止吃进浅色内容。默认 8
    #[arg(long, default_value_t = 8)]
    max_trim: usize,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    let inputs = collect_images(&args.input)?;
    if inputs.is_empty() {
        bail!("{} 下没有找到图片", args.input.display());
    }

    let out_dir = args.out.unwrap_or_else(|| {
        let base = if args.input.is_dir() {
            args.input.clone()
        } else {
            args.input.parent().map(Path::to_path_buf).unwrap_or_default()
        };
        base.join("out")
    });
    std::fs::create_dir_all(&out_dir)
        .with_context(|| format!("创建输出目录失败: {}", out_dir.display()))?;

    let mut total = 0usize;
    for src in &inputs {
        let name = src
            .file_stem()
            .map(|s| s.to_string_lossy().into_owned())
            .unwrap_or_else(|| "img".into());
        let img = image::open(src)
            .with_context(|| format!("读取图片失败: {}", src.display()))?
            .to_rgb8();
        let bg_color = match &args.bg_color {
            Some(s) => Some(parse_color(s)?),
            None => None,
        };
        let opts = Options {
            bg_tolerance: args.bg_tolerance,
            bg_color,
            min_area: args
                .min_area
                .unwrap_or((img.width() * img.height()) / 200),
        };

        let mut rects = split_image(&img, &opts);
        if !args.no_trim_white {
            rects = rects
                .into_iter()
                .map(|r| {
                    let crop = image::RgbImage::from_fn(r.w, r.h, |x, y| {
                        *img.get_pixel(r.x + x, r.y + y)
                    });
                    let t = if args.no_trim_white {
                        Rect { x: 0, y: 0, w: r.w, h: r.h }
                    } else {
                        let crop = image::RgbImage::from_fn(r.w, r.h, |x, y| {
                            *img.get_pixel(r.x + x, r.y + y)
                        });
                        trim_content_mode(
                            &crop,
                            245,
                            args.content_mass,
                            args.near_mass,
                            args.band_max,
                            args.bucket,
                            0.1,
                            args.max_trim,
                        )
                    };
                    let local = t;
                    Rect {
                        x: r.x + local.x,
                        y: r.y + local.y,
                        w: local.w,
                        h: local.h,
                    }
                })
                .collect();
        }
        eprintln!(
            "[split] {} {}x{} → {} 子图 (tol={})",
            src.display(),
            img.width(),
            img.height(),
            rects.len(),
            opts.bg_tolerance
        );

        let preview = out_dir.join(format!("{name}_preview.png"));
        annotate(&img, &rects)
            .save(&preview)
            .with_context(|| format!("保存预览失败: {}", preview.display()))?;
        eprintln!("        预览 → {}", preview.display());

        for (i, r) in rects.iter().enumerate() {
            let out = out_dir.join(format!("{name}-{}.png", i + 1));
            image::RgbImage::from_fn(r.w, r.h, |x, y| {
                *img.get_pixel(r.x + x, r.y + y)
            })
            .save(&out)
            .with_context(|| format!("保存失败: {}", out.display()))?;
            eprintln!("        {}-{}  ({}, {}, {}, {})", name, i + 1, r.x, r.y, r.w, r.h);
            total += 1;
        }
    }
    eprintln!("[done] 共 {total} 张子图 → {}", out_dir.display());
    Ok(())
}

fn parse_color(s: &str) -> anyhow::Result<[u8; 3]> {
    let parts: Vec<_> = s.split(',').map(str::trim).collect();
    if parts.len() != 3 {
        bail!("--bg-color 需要形如 R,G,B (如 255,255,255)");
    }
    let mut out = [0u8; 3];
    for (i, p) in parts.iter().enumerate() {
        out[i] = p
            .parse()
            .with_context(|| format!("--bg-color 颜色分量非法: {p}"))?;
    }
    Ok(out)
}

fn collect_images(input: &Path) -> anyhow::Result<Vec<PathBuf>> {
    const EXTS: [&str; 5] = ["jpg", "jpeg", "png", "webp", "bmp"];
    if input.is_file() {
        return Ok(vec![input.to_path_buf()]);
    }
    let mut out: Vec<PathBuf> = std::fs::read_dir(input)
        .with_context(|| format!("读取目录失败: {}", input.display()))?
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| {
            p.is_file()
                && p.extension()
                    .and_then(|e| e.to_str())
                    .is_some_and(|e| EXTS.contains(&e.to_ascii_lowercase().as_str()))
        })
        .collect();
    out.sort();
    Ok(out)
}
