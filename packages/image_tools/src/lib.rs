//! 从「多张图被拼到一张图里」的上传图中精确抠出每张子图，供视频制作使用。
//!
//! 主信号是**贯穿整块区域的白色长缝**（上传图常见的拼贴方式），用递归 XY-cut
//! 把区域逐级切开；切不动的块再用连通域兜底（处理错位摆放、没有贯通白缝的情况）。
//! 每个叶子按真实非白像素收紧到最小矩形，所以输出不带多余白边。
//!
//! 不做「等大卡片统一」：拼图里的子图尺寸各异，强行统一只会把白边带回来。

use image::{Rgb, RgbImage};

/// 可调参数。
#[derive(Debug, Clone)]
pub struct Options {
    /// 判定为「白/画布」的阈值：每像素最暗通道 >= 此值算白。默认 245。
    pub threshold: u8,
    /// 白缝最小厚度（像素）。默认 4。
    pub min_gap: u32,
    /// 一行/列中白像素占比达到多少才算白缝。默认 0.98。
    pub gutter_ratio: f32,
    /// 子图最小面积（像素），小于它的连通域当噪点丢掉。
    pub min_area: u32,
    /// 连通域兜底时的膨胀桥接像素数（合并被细白缝打散的同一张图）。默认 4。
    pub bridge: u32,
    /// 是否启用连通域兜底。默认 true。
    pub cc_fallback: bool,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            threshold: 245,
            min_gap: 4,
            gutter_ratio: 0.98,
            min_area: 0,
            bridge: 4,
            cc_fallback: true,
        }
    }
}

/// 抠出的子图矩形 `(x, y, w, h)`。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Rect {
    pub x: u32,
    pub y: u32,
    pub w: u32,
    pub h: u32,
}

#[derive(Clone, Copy)]
enum Axis {
    Horizontal,
    Vertical,
}

/// 主入口：返回按阅读顺序（上→下、左→右）排列的紧致子图矩形。
pub fn split_image(img: &RgbImage, opts: &Options) -> Vec<Rect> {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mask: Vec<bool> = img
        .pixels()
        .map(|p| p.0.iter().copied().min().unwrap_or(255) >= opts.threshold)
        .collect();
    let mut out = Vec::new();
    let root = Rect {
        x: 0,
        y: 0,
        w: w as u32,
        h: h as u32,
    };
    split_region(&mask, w, root, opts, &mut out, 0);
    prune(out)
}

/// 连通域兜底可能把「图里的一块内容」也当成一张子图，产出互相嵌套/高度重叠的框。
/// 拼贴里的子图彼此不会包含，所以按面积从大到小保留，丢掉被包含或几乎重合的小框。
fn prune(rects: Vec<Rect>) -> Vec<Rect> {
    let mut sorted = rects;
    sorted.sort_by(|a, b| ((b.w as u64) * (b.h as u64)).cmp(&((a.w as u64) * (a.h as u64))));
    let mut kept: Vec<Rect> = Vec::new();
    for r in sorted {
        let redundant = kept.iter().any(|k| {
            let ix = k.x.max(r.x);
            let iy = k.y.max(r.y);
            let xa = (k.x + k.w).min(r.x + r.w);
            let ya = (k.y + k.h).min(r.y + r.h);
            if xa <= ix || ya <= iy {
                return false;
            }
            let overlap = (xa - ix) as u64 * (ya - iy) as u64;
            let small = (r.w as u64) * (r.h as u64);
            overlap * 10 >= small * 8
        });
        if !redundant {
            kept.push(r);
        }
    }
    kept.sort_by_key(|r| (r.y, r.x));
    kept
}

/// 在原图上画彩色框，产出供人工核对的预览。
pub fn annotate(img: &RgbImage, rects: &[Rect]) -> RgbImage {
    let mut out = img.clone();
    let colors = [
        Rgb([255, 0, 0]),
        Rgb([0, 170, 0]),
        Rgb([0, 0, 255]),
        Rgb([255, 140, 0]),
        Rgb([170, 0, 200]),
        Rgb([0, 170, 170]),
    ];
    for (i, r) in rects.iter().enumerate() {
        outline(&mut out, r, colors[i % colors.len()], 3);
    }
    out
}

fn outline(img: &mut RgbImage, r: &Rect, color: Rgb<u8>, t: u32) {
    let (w, h) = (img.width(), img.height());
    for y in r.y..(r.y + r.h).min(h) {
        for x in r.x..(r.x + r.w).min(w) {
            let edge = y < r.y + t || y + t > r.y + r.h || x < r.x + t || x + t > r.x + r.w;
            if edge {
                img.put_pixel(x, y, color);
            }
        }
    }
}

fn count_content(mask: &[bool], stride: usize, r: Rect) -> usize {
    if r.w == 0 || r.h == 0 {
        return 0;
    }
    let mut n = 0;
    for y in r.y as usize..(r.y + r.h) as usize {
        for x in r.x as usize..(r.x + r.w) as usize {
            if !mask[y * stride + x] {
                n += 1;
            }
        }
    }
    n
}

fn tight_box(mask: &[bool], stride: usize, r: Rect) -> Option<Rect> {
    let mut x0 = r.x + r.w;
    let mut y0 = r.y + r.h;
    let mut x1 = r.x;
    let mut y1 = r.y;
    let mut any = false;
    for y in r.y as usize..(r.y + r.h) as usize {
        for x in r.x as usize..(r.x + r.w) as usize {
            if !mask[y * stride + x] {
                any = true;
                x0 = x0.min(x as u32);
                y0 = y0.min(y as u32);
                x1 = x1.max(x as u32);
                y1 = y1.max(y as u32);
            }
        }
    }
    if any {
        Some(Rect {
            x: x0,
            y: y0,
            w: x1 - x0 + 1,
            h: y1 - y0 + 1,
        })
    } else {
        None
    }
}

fn white_runs(flags: &[bool], min_gap: usize) -> Vec<(usize, usize)> {
    let mut runs = Vec::new();
    let mut i = 0;
    while i < flags.len() {
        if !flags[i] {
            i += 1;
            continue;
        }
        let start = i;
        while i < flags.len() && flags[i] {
            i += 1;
        }
        if i - start >= min_gap {
            runs.push((start, i));
        }
    }
    runs
}

/// 找当前区域中最可信的一条白缝：要求缝两侧都有足够内容，避免把子图内部的白底当缝。
fn best_gutter(mask: &[bool], stride: usize, r: Rect, opts: &Options) -> Option<(Axis, u32, u32)> {
    let min_gap = opts.min_gap as usize;
    let min_area = opts.min_area as usize;
    let mut best: Option<(u32, Axis, u32, u32)> = None; // score, axis, 全局起点, 全局终点

    let width = r.w as usize;
    let mut rows = vec![false; r.h as usize];
    for (iy, flag) in rows.iter_mut().enumerate() {
        let y = r.y as usize + iy;
        let white = (r.x as usize..(r.x + r.w) as usize)
            .filter(|&x| mask[y * stride + x])
            .count();
        *flag = white as f32 / width as f32 >= opts.gutter_ratio;
    }
    for (s, e) in white_runs(&rows, min_gap) {
        let top = Rect {
            x: r.x,
            y: r.y,
            w: r.w,
            h: s as u32,
        };
        let bottom = Rect {
            x: r.x,
            y: r.y + e as u32,
            w: r.w,
            h: r.h - e as u32,
        };
        if count_content(mask, stride, top) < min_area || count_content(mask, stride, bottom) < min_area {
            continue;
        }
        let score = (e - s) as u32 * r.w;
        if best.is_none_or(|b| score > b.0) {
            best = Some((score, Axis::Horizontal, r.y + s as u32, r.y + e as u32));
        }
    }

    let height = r.h as usize;
    let mut cols = vec![false; r.w as usize];
    for (ix, flag) in cols.iter_mut().enumerate() {
        let x = r.x as usize + ix;
        let white = (r.y as usize..(r.y + r.h) as usize)
            .filter(|&y| mask[y * stride + x])
            .count();
        *flag = white as f32 / height as f32 >= opts.gutter_ratio;
    }
    for (s, e) in white_runs(&cols, min_gap) {
        let left = Rect {
            x: r.x,
            y: r.y,
            w: s as u32,
            h: r.h,
        };
        let right = Rect {
            x: r.x + e as u32,
            y: r.y,
            w: r.w - e as u32,
            h: r.h,
        };
        if count_content(mask, stride, left) < min_area || count_content(mask, stride, right) < min_area {
            continue;
        }
        let score = (e - s) as u32 * r.h;
        if best.is_none_or(|b| score > b.0) {
            best = Some((score, Axis::Vertical, r.x + s as u32, r.x + e as u32));
        }
    }

    best.map(|(_, axis, s, e)| (axis, s, e))
}

fn split_region(mask: &[bool], stride: usize, r: Rect, opts: &Options, out: &mut Vec<Rect>, depth: u32) {
    if depth > 12 || r.w < 2 || r.h < 2 {
        return;
    }
    if let Some((axis, s, e)) = best_gutter(mask, stride, r, opts) {
        match axis {
            Axis::Horizontal => {
                split_region(
                    mask,
                    stride,
                    Rect { x: r.x, y: r.y, w: r.w, h: s - r.y },
                    opts,
                    out,
                    depth + 1,
                );
                split_region(
                    mask,
                    stride,
                    Rect { x: r.x, y: e, w: r.w, h: r.y + r.h - e },
                    opts,
                    out,
                    depth + 1,
                );
            }
            Axis::Vertical => {
                split_region(
                    mask,
                    stride,
                    Rect { x: r.x, y: r.y, w: s - r.x, h: r.h },
                    opts,
                    out,
                    depth + 1,
                );
                split_region(
                    mask,
                    stride,
                    Rect { x: e, y: r.y, w: r.x + r.w - e, h: r.h },
                    opts,
                    out,
                    depth + 1,
                );
            }
        }
        return;
    }

    if opts.cc_fallback {
        let comps = components(mask, stride, r, opts);
        if comps.len() > 1 {
            out.extend(comps);
            return;
        }
    }
    if let Some(box_) = tight_box(mask, stride, r) {
        out.push(box_);
    }
}

/// 区域内部没有贯通白缝时，用连通域把错位摆放的子图分开。
fn components(mask: &[bool], stride: usize, r: Rect, opts: &Options) -> Vec<Rect> {
    let (w, h) = (r.w as usize, r.h as usize);
    let mut fg = vec![false; w * h];
    let mut total = 0usize;
    for y in 0..h {
        for x in 0..w {
            let v = !mask[(r.y as usize + y) * stride + r.x as usize + x];
            fg[y * w + x] = v;
            if v {
                total += 1;
            }
        }
    }
    if total == 0 {
        return Vec::new();
    }
    let original = fg.clone();

    // 膨胀桥接：把被细白缝打散的同一张图并回来。
    for _ in 0..opts.bridge {
        let mut next = fg.clone();
        for y in 0..h {
            for x in 0..w {
                if fg[y * w + x] {
                    continue;
                }
                'neighbors: for dy in -1isize..=1 {
                    for dx in -1isize..=1 {
                        let ny = y as isize + dy;
                        let nx = x as isize + dx;
                        if ny >= 0 && nx >= 0 && (ny as usize) < h && (nx as usize) < w
                            && fg[ny as usize * w + nx as usize]
                        {
                            next[y * w + x] = true;
                            break 'neighbors;
                        }
                    }
                }
            }
        }
        fg = next;
    }

    let mut labels = vec![0u32; w * h];
    let mut groups: Vec<Vec<usize>> = vec![Vec::new()];
    let mut next_label = 1u32;
    let mut stack = Vec::new();
    for i in 0..w * h {
        if !fg[i] || labels[i] != 0 {
            continue;
        }
        labels[i] = next_label;
        stack.push(i);
        groups.push(Vec::new());
        while let Some(p) = stack.pop() {
            groups[next_label as usize].push(p);
            let (py, px) = (p / w, p % w);
            for dy in -1isize..=1 {
                for dx in -1isize..=1 {
                    let ny = py as isize + dy;
                    let nx = px as isize + dx;
                    if ny < 0 || nx < 0 || ny >= h as isize || nx >= w as isize {
                        continue;
                    }
                    let ni = ny as usize * w + nx as usize;
                    if fg[ni] && labels[ni] == 0 {
                        labels[ni] = next_label;
                        stack.push(ni);
                    }
                }
            }
        }
        next_label += 1;
    }

    let mut kept: Vec<Rect> = Vec::new();
    let mut kept_area = 0usize;
    for g in groups.iter().skip(1) {
        let mut area = 0usize;
        let mut x0 = w;
        let mut y0 = h;
        let mut x1 = 0;
        let mut y1 = 0;
        for &i in g {
            if !original[i] {
                continue;
            }
            area += 1;
            let (y, x) = (i / w, i % w);
            x0 = x0.min(x);
            y0 = y0.min(y);
            x1 = x1.max(x);
            y1 = y1.max(y);
        }
        if area < opts.min_area as usize || area == 0 {
            continue;
        }
        kept.push(Rect {
            x: r.x + x0 as u32,
            y: r.y + y0 as u32,
            w: (x1 - x0 + 1) as u32,
            h: (y1 - y0 + 1) as u32,
        });
        kept_area += area;
    }
    // 只允许「确实分成多块且覆盖大部分内容」的情况改用连通域结果，
    // 否则退回整块收紧，避免把一张图内部的白底误拆成多张。
    if kept.len() > 1 && kept_area * 3 >= total * 2 {
        kept.sort_by_key(|q| (q.y, q.x));
        kept
    } else {
        Vec::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn canvas(w: u32, h: u32) -> RgbImage {
        RgbImage::from_pixel(w, h, Rgb([255, 255, 255]))
    }

    fn block(img: &mut RgbImage, x: u32, y: u32, w: u32, h: u32) {
        for yy in y..y + h {
            for xx in x..x + w {
                img.put_pixel(xx, yy, Rgb([30, 60, 90]));
            }
        }
    }

    #[test]
    fn vertical_stack_with_white_gutter() {
        let mut img = canvas(40, 100);
        block(&mut img, 0, 0, 40, 40);
        block(&mut img, 0, 48, 40, 40);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![
                Rect { x: 0, y: 0, w: 40, h: 40 },
                Rect { x: 0, y: 48, w: 40, h: 40 },
            ]
        );
    }

    #[test]
    fn grid_two_by_two() {
        let mut img = canvas(80, 80);
        block(&mut img, 0, 0, 30, 30);
        block(&mut img, 46, 0, 30, 30);
        block(&mut img, 0, 46, 30, 30);
        block(&mut img, 46, 46, 30, 30);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(split_image(&img, &opts).len(), 4);
    }

    #[test]
    fn nested_boxes_are_pruned() {
        let outer = Rect { x: 0, y: 0, w: 100, h: 100 };
        let inner = Rect { x: 30, y: 30, w: 20, h: 20 };
        assert_eq!(prune(vec![inner, outer]), vec![outer]);
    }

    #[test]
    fn single_image_tight_to_content() {
        let mut img = canvas(100, 100);
        block(&mut img, 20, 30, 40, 25);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![Rect { x: 20, y: 30, w: 40, h: 25 }]
        );
    }
}
