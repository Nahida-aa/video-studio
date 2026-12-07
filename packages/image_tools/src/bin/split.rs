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
use image_tools::{Options, annotate, split_image};

#[derive(Parser)]
#[command(name = "split", about = "从拼图中精确抠出每张子图（无多余白边）")]
struct Args {
    /// 图片文件，或包含图片的目录
    input: PathBuf,
    /// 输出目录，默认 <输入所在目录>/out/
    #[arg(short, long)]
    out: Option<PathBuf>,
    /// 白判定阈值：每像素最暗通道 >= 此值算白。默认 245
    #[arg(long, default_value_t = 245)]
    threshold: u8,
    /// 白缝最小厚度（像素）。默认 4
    #[arg(long, default_value_t = 4)]
    min_gap: u32,
    /// 行/列白像素占比达到多少算白缝。默认 0.98
    #[arg(long, default_value_t = 0.98)]
    gutter_ratio: f32,
    /// 子图最小面积（像素），默认源图面积 1/200
    #[arg(long)]
    min_area: Option<u32>,
    /// 连通域兜底的膨胀桥接像素数。默认 4
    #[arg(long, default_value_t = 4)]
    bridge: u32,
    /// 关闭连通域兜底（只靠白缝切分）
    #[arg(long)]
    no_cc: bool,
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
        let opts = Options {
            threshold: args.threshold,
            min_gap: args.min_gap,
            gutter_ratio: args.gutter_ratio,
            min_area: args
                .min_area
                .unwrap_or((img.width() * img.height()) / 200),
            bridge: args.bridge,
            cc_fallback: !args.no_cc,
        };

        let rects = split_image(&img, &opts);
        eprintln!(
            "[split] {} {}x{} → {} 子图 (thr={} gap={} bridge={})",
            src.display(),
            img.width(),
            img.height(),
            rects.len(),
            opts.threshold,
            opts.min_gap,
            opts.bridge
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
