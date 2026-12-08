//! 从「多张图被拼到一张图里」的上传图精确抠出每张子图，供视频制作使用。
//!
//! 关键不变量：**拼图间隙（背景）一定连着画布边缘**。所以从四边漫灌背景色得到
//! 背景掩膜，其补集就是各个子图；再对补集做连通域，每块收紧到真实边界。
//! 这不需要假设子图对齐——横竖错位、大小不一都能处理，也不需要机器学习。
//!
//! 做不到精确的场景（无解，不是算法问题）：子图和画布同色且没有边框，
//! 或子图互相紧贴/重叠——此时边界信息在图像里根本不存在。

use image::{Rgb, RgbImage};

#[derive(Debug, Clone)]
pub struct Options {
    /// 背景色容差：每通道与背景色的最大差值 <= 此值视为背景。默认 12。
    pub bg_tolerance: u8,
    /// 手动指定背景色 R,G,B；不给则从画布四边采样众数。
    pub bg_color: Option<[u8; 3]>,
    /// 子图最小面积（像素），小于它的连通域当噪点丢掉。
    pub min_area: u32,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            bg_tolerance: 12,
            bg_color: None,
            min_area: 0,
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

/// 主入口：返回按阅读顺序（上→下、左→右）排列的紧致子图矩形。
pub fn split_image(img: &RgbImage, opts: &Options) -> Vec<Rect> {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let bg = background_mask(img, opts);
    let fg: Vec<bool> = bg.iter().map(|&b| !b).collect();
    let mut out = components(&fg, w, h, opts);
    out = prune(out);
    out.sort_by_key(|r| (r.y, r.x));
    out
}

/// 四边白边厚度（像素）。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct BorderThickness {
    pub top: u32,
    pub right: u32,
    pub bottom: u32,
    pub left: u32,
}

impl BorderThickness {
    pub fn has_any(&self) -> bool {
        self.top > 0 || self.right > 0 || self.bottom > 0 || self.left > 0
    }
}

/// 四条边的「非纯白占比」：`min(r,g,b) < white_level` 的像素占该边的比例。
/// `white_level=255` 即严格纯白；调低可把近白也算白。
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct EdgeRatios {
    pub top: f32,
    pub right: f32,
    pub bottom: f32,
    pub left: f32,
}

pub fn edge_non_white_ratios(img: &RgbImage, white_level: u8) -> EdgeRatios {
    let (w, h) = (img.width() as usize, img.height() as usize);
    if w == 0 || h == 0 {
        return EdgeRatios { top: 0.0, right: 0.0, bottom: 0.0, left: 0.0 };
    }
    let non_white = |x: usize, y: usize| {
        img.get_pixel(x as u32, y as u32)
            .0
            .iter()
            .copied()
            .min()
            .unwrap_or(255)
            < white_level
    };
    let ratio = |n: usize, total: usize| {
        if total == 0 { 0.0 } else { n as f32 / total as f32 }
    };
    EdgeRatios {
        top: ratio((0..w).filter(|&x| non_white(x, 0)).count(), w),
        right: ratio((0..h).filter(|&y| non_white(w - 1, y)).count(), h),
        bottom: ratio((0..w).filter(|&x| non_white(x, h - 1)).count(), w),
        left: ratio((0..h).filter(|&y| non_white(0, y)).count(), h),
    }
}

/// 一条行/列上 `min(r,g,b)` 值的游程编码 `(值, 连续个数)`。
pub fn min_channel_rle(img: &RgbImage, vertical: bool, index: usize) -> Vec<(u8, usize)> {
    let (w, h) = (img.width() as usize, img.height() as usize);
    if (vertical && index >= w) || (!vertical && index >= h) {
        return Vec::new();
    }
    let len = if vertical { h } else { w };
    let min_at = |i: usize| {
        let (x, y) = if vertical { (index, i) } else { (i, index) };
        img.get_pixel(x as u32, y as u32)
            .0
            .iter()
            .copied()
            .min()
            .unwrap_or(255)
    };
    let mut out = Vec::new();
    for i in 0..len {
        let v = min_at(i);
        if out.last().is_some_and(|(last, _)| *last == v) {
            out.last_mut().unwrap().1 += 1;
        } else {
            out.push((v, 1));
        }
    }
    out
}

/// 一条行/列的统计：中位数、近白占比、最长连续非近白段及其起点。
#[derive(Debug, Clone, Copy)]
pub struct LineStats {
    pub median: u8,
    pub near_white_ratio: f32,
    pub longest_content_run: usize,
    pub run_start: usize,
    pub run_count: usize,
}

pub fn line_stats(img: &RgbImage, vertical: bool, index: usize, threshold: u8) -> LineStats {
    let rle = min_channel_rle(img, vertical, index);
    let mut values: Vec<u8> = rle.iter().flat_map(|&(v, n)| std::iter::repeat_n(v, n)).collect();
    let len = values.len();
    let near_white = values.iter().filter(|&&v| v >= threshold).count();
    values.sort_unstable();
    let median = values.get(len / 2).copied().unwrap_or(255);

    let mut best = 0usize;
    let mut best_start = 0usize;
    let mut cur = 0usize;
    let mut cur_start = 0usize;
    let mut blanks = 0usize;
    let mut run_count = 0usize;
    let mut offset = 0usize;
    for (v, n) in rle {
        if v < threshold {
            if cur == 0 {
                cur_start = offset;
            }
            cur += n;
            blanks = 0;
            run_count += 1;
            if cur > best {
                best = cur;
                best_start = cur_start;
            }
        } else {
            blanks += n;
            if blanks > 3 {
                cur = 0;
            }
        }
        offset += n;
    }
    LineStats {
        median,
        near_white_ratio: if len == 0 { 0.0 } else { near_white as f32 / len as f32 },
        longest_content_run: best,
        run_start: best_start,
        run_count,
    }
}

/// 四条边按 `min(r,g,b)` 值（0..=255）统计的直方图。
#[derive(Debug, Clone, Copy)]
pub struct EdgeHistograms {
    pub top: [u32; 256],
    pub right: [u32; 256],
    pub bottom: [u32; 256],
    pub left: [u32; 256],
}

/// 统计四条边每个 min 通道值出现的次数。用来看「近白渐变」有多严重：
/// JPEG/抗锯齿常把非白像素推到 248–250，单看纯白数量会严重低估白边。
pub fn edge_min_channel_histograms(img: &RgbImage) -> EdgeHistograms {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut out = EdgeHistograms {
        top: [0; 256],
        right: [0; 256],
        bottom: [0; 256],
        left: [0; 256],
    };
    if w == 0 || h == 0 {
        return out;
    }
    let v = |x: usize, y: usize| {
        img.get_pixel(x as u32, y as u32)
            .0
            .iter()
            .copied()
            .min()
            .unwrap_or(255) as usize
    };
    for x in 0..w {
        out.top[v(x, 0)] += 1;
        out.bottom[v(x, h - 1)] += 1;
    }
    for y in 0..h {
        out.left[v(0, y)] += 1;
        out.right[v(w - 1, y)] += 1;
    }
    out
}

/// 把裁切图边缘的「间隙行/列」内缩掉。
///
/// 判据不是「近白像素占比」，而是**连续且密集的非近白段**：一条边若存在长度 >= `min_run`
/// 的连续非近白像素（中间允许 <= `gap` 个近白像素），说明这里是子图内容，停止内缩；
/// 否则视为多出来的画布间隙，继续往里裁。这样能区分「94% 近白但有一段人物线条」和
/// 「同样是 94% 近白却全是渐变背景」。
pub fn trim_white_border(img: &RgbImage, threshold: u8, min_run: usize, gap: usize) -> Rect {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut r = Rect { x: 0, y: 0, w: w as u32, h: h as u32 };
    if w == 0 || h == 0 {
        return r;
    }
    let dense_run = |vals: &mut dyn Iterator<Item = bool>| {
        let mut best = 0;
        let mut cur = 0;
        let mut blanks = 0;
        for non_white in vals {
            if non_white {
                cur += 1;
                blanks = 0;
                best = best.max(cur);
            } else {
                blanks += 1;
                if blanks > gap {
                    cur = 0;
                }
            }
        }
        best
    };
    let near_white = |x: usize, y: usize| {
        img.get_pixel(x as u32, y as u32)
            .0
            .iter()
            .copied()
            .min()
            .unwrap_or(255) >= threshold
    };

    loop {
        let before = r;
        while r.h > 1 {
            let y = r.y as usize;
            let need = min_run.min(r.w as usize / 2).max(1);
            let run = dense_run(&mut (r.x as usize..(r.x + r.w) as usize).map(|x| !near_white(x, y)));
            if run >= need {
                break;
            }
            r.y += 1;
            r.h -= 1;
        }
        while r.h > 1 {
            let y = (r.y + r.h - 1) as usize;
            let need = min_run.min(r.w as usize / 2).max(1);
            let run = dense_run(&mut (r.x as usize..(r.x + r.w) as usize).map(|x| !near_white(x, y)));
            if run >= need {
                break;
            }
            r.h -= 1;
        }
        while r.w > 1 {
            let x = r.x as usize;
            let need = min_run.min(r.h as usize / 2).max(1);
            let run = dense_run(&mut (r.y as usize..(r.y + r.h) as usize).map(|y| !near_white(x, y)));
            if run >= need {
                break;
            }
            r.x += 1;
            r.w -= 1;
        }
        while r.w > 1 {
            let x = (r.x + r.w - 1) as usize;
            let need = min_run.min(r.h as usize / 2).max(1);
            let run = dense_run(&mut (r.y as usize..(r.y + r.h) as usize).map(|y| !near_white(x, y)));
            if run >= need {
                break;
            }
            r.w -= 1;
        }
        if r == before {
            break;
        }
    }
    r
}

/// 按「前导行/列的中位数跳变」找子图边界并内缩。
///
/// 从每条边向内扫 `scan` 行/列，用每条线的 `min(r,g,b)` 中位数作为信号
/// （众数在内容行里会被少量纯白像素带偏，不可靠），找第一次出现 >= `min_jump` 的
/// 跌幅，以两者中点为阈值，把前导的近白行/列全部裁掉。
pub fn trim_edge_jump(img: &RgbImage, scan: usize, min_jump: u8) -> Rect {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut r = Rect { x: 0, y: 0, w: w as u32, h: h as u32 };
    if w == 0 || h == 0 {
        return r;
    }
    let line_median = |vertical: bool, index: usize| -> u8 {
        let len = if vertical { h } else { w };
        let mut values: Vec<u8> = (0..len)
            .map(|i| {
                let (x, y) = if vertical { (index, i) } else { (i, index) };
                img.get_pixel(x as u32, y as u32).0.iter().copied().min().unwrap_or(255)
            })
            .collect();
        values.sort_unstable();
        values.get(len / 2).copied().unwrap_or(255)
    };

    // 每条边：找到第一个显著跌幅，返回要裁掉的行/列数。
    let trimmed = |vertical: bool, start: usize, step: isize| -> usize {
        let limit = scan.min(if vertical { w } else { h });
        let mut values = Vec::new();
        for k in 0..limit {
            let idx = if step > 0 { start + k } else { start - k };
            values.push(line_median(vertical, idx));
        }
        for i in 1..values.len() {
            let drop = values[i - 1] as i32 - values[i] as i32;
            if drop >= min_jump as i32 {
                let boundary = (values[i - 1] as u16 + values[i] as u16) / 2;
                let mut n = 0;
                for &m in &values {
                    if (m as u16) >= boundary {
                        n += 1;
                    } else {
                        break;
                    }
                }
                return n;
            }
        }
        0
    };

    let left = trimmed(true, 0, 1);
    let right = trimmed(true, w - 1, -1);
    let top = trimmed(false, 0, 1);
    let bottom = trimmed(false, h - 1, -1);
    r.x += left as u32;
    r.w = r.w.saturating_sub(left as u32 + right as u32);
    r.y += top as u32;
    r.h = r.h.saturating_sub(top as u32 + bottom as u32);
    r
}

/// 裁掉「白缝外溢的过渡行/列」。
///
/// 判据：边缘线上的内容像素（min < threshold）中位数，比紧邻的内侧线亮 `min_drop`
/// 以上，说明这一行是画布白到子图内容的插值过渡，而不是子图自己的内容。
/// 气泡白底上下都是白、没有这种亮度落差，不会被误裁。
pub fn trim_transition(img: &RgbImage, threshold: u8, min_drop: u8) -> Rect {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut r = Rect { x: 0, y: 0, w: w as u32, h: h as u32 };
    if w < 3 || h < 3 {
        return r;
    }
    let median = |r: Rect, vertical: bool, index: usize| -> Option<u8> {
        let len = if vertical { r.h } else { r.w } as usize;
        let mut values: Vec<u8> = (0..len)
            .filter_map(|i| {
                let (x, y) = if vertical {
                    (index, r.y as usize + i)
                } else {
                    (r.x as usize + i, index)
                };
                let v = img
                    .get_pixel(x as u32, y as u32)
                    .0
                    .iter()
                    .copied()
                    .min()
                    .unwrap_or(255);
                (v < threshold).then_some(v)
            })
            .collect();
        if values.is_empty() || values.len() < len / 20 {
            return None;
        }
        values.sort_unstable();
        Some(values[values.len() / 2])
    };

    loop {
        let before = r;
        if let (Some(edge), Some(inner)) =
            (median(r, false, r.y as usize), median(r, false, r.y as usize + 1))
        {
            if edge as i32 - inner as i32 >= min_drop as i32 && r.h > 2 {
                r.y += 1;
                r.h -= 1;
            }
        }
        if r.h > 2 {
            let y_edge = (r.y + r.h - 1) as usize;
            if let (Some(edge), Some(inner)) =
                (median(r, false, y_edge), median(r, false, y_edge - 1))
            {
                if edge as i32 - inner as i32 >= min_drop as i32 {
                    r.h -= 1;
                }
            }
        }
        if let (Some(edge), Some(inner)) =
            (median(r, true, r.x as usize), median(r, true, r.x as usize + 1))
        {
            if edge as i32 - inner as i32 >= min_drop as i32 && r.w > 2 {
                r.x += 1;
                r.w -= 1;
            }
        }
        if r.w > 2 {
            let x_edge = (r.x + r.w - 1) as usize;
            if let (Some(edge), Some(inner)) =
                (median(r, true, x_edge), median(r, true, x_edge - 1))
            {
                if edge as i32 - inner as i32 >= min_drop as i32 {
                    r.w -= 1;
                }
            }
        }
        if r == before {
            break;
        }
    }
    r
}

/// 裁掉近白质量高、且没有长内容段的边缘行/列（白缝外溢残留）。
///
/// 这是间隙的直接判据：近白像素占该线 >= `mass`，同时最长连续非近白段
/// （允许 `gap` 个近白像素断开）小于线长的 `max_run_ratio`。
pub fn trim_nearwhite_gap(
    img: &RgbImage,
    threshold: u8,
    mass: f32,
    max_run_ratio: f32,
    gap: usize,
) -> Rect {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut r = Rect { x: 0, y: 0, w: w as u32, h: h as u32 };
    if w < 3 || h < 3 {
        return r;
    }
    let is_gap = |r: Rect, vertical: bool, index: usize| -> bool {
        let len = if vertical { r.h } else { r.w } as usize;
        let v = |i: usize| {
            let (x, y) = if vertical {
                (index, r.y as usize + i)
            } else {
                (r.x as usize + i, index)
            };
            img.get_pixel(x as u32, y as u32)
                .0
                .iter()
                .copied()
                .min()
                .unwrap_or(255)
        };
        let near = (0..len).filter(|&i| v(i) >= threshold).count();
        if near as f32 / (len as f32) < mass {
            return false;
        }
        let mut best = 0usize;
        let mut cur = 0usize;
        let mut blanks = 0usize;
        for i in 0..len {
            if v(i) < threshold {
                cur += 1;
                blanks = 0;
                best = best.max(cur);
            } else {
                blanks += 1;
                if blanks > gap {
                    cur = 0;
                }
            }
        }
        (best as f32 / len as f32) < max_run_ratio
    };

    loop {
        let before = r;
        if r.h > 2 && is_gap(r, false, r.y as usize) {
            r.y += 1;
            r.h -= 1;
        }
        if r.h > 2 && is_gap(r, false, (r.y + r.h - 1) as usize) {
            r.h -= 1;
        }
        if r.w > 2 && is_gap(r, true, r.x as usize) {
            r.x += 1;
            r.w -= 1;
        }
        if r.w > 2 && is_gap(r, true, (r.x + r.w - 1) as usize) {
            r.w -= 1;
        }
        if r == before {
            break;
        }
    }
    r
}

/// 按「非白像素的亮度分档众数」逐线分类并内缩。
///
/// 精确像素值的众数会被纯白带偏；先把非白像素(min < threshold)按 `bucket` 分档，
/// 取像素最多的档作为这条线的代表档：
/// - 档起点 >= `band_max`（默认 220）**且**近白像素(min >= threshold)占比 >= `near_mass`：
///   是画布白的外溢/间隙；
/// - 档起点 <  `band_max`，或近白像素不多（面板本身是浅蓝）：是真正的子图内容。
///
/// 非白像素占比不足 `min_mass` 的线也算间隙。从每条边向内遇到第一条内容线即停。
pub fn trim_content_mode(
    img: &RgbImage,
    threshold: u8,
    min_mass: f32,
    near_mass: f32,
    band_max: u8,
    bucket: u8,
    min_dark_run: f32,
    max_trim: usize,
) -> Rect {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut r = Rect { x: 0, y: 0, w: w as u32, h: h as u32 };
    if w < 3 || h < 3 || bucket == 0 {
        return r;
    }
    let is_content = |r: Rect, vertical: bool, index: usize| -> bool {
        let len = if vertical { r.h } else { r.w } as usize;
        let mut counts = vec![0usize; 256 / bucket as usize + 1];
        let mut n = 0usize;
        let mut dark_run = 0usize;
        let mut best_dark = 0usize;
        let mut dark_blanks = 0usize;
        for i in 0..len {
            let (x, y) = if vertical {
                (index, r.y as usize + i)
            } else {
                (r.x as usize + i, index)
            };
            let v = img
                .get_pixel(x as u32, y as u32)
                .0
                .iter()
                .copied()
                .min()
                .unwrap_or(255);
            if v < band_max {
                dark_run += 1;
                dark_blanks = 0;
                best_dark = best_dark.max(dark_run);
            } else {
                dark_blanks += 1;
                if dark_blanks > 3 {
                    dark_run = 0;
                }
            }
            if v >= threshold {
                n += 1;
            } else {
                counts[v as usize / bucket as usize] += 1;
            }
        }
        // 有长而密集的深色内容段（人物/描边），一定是子图内容，不受近白外溢影响。
        if best_dark as f32 / (len as f32) >= min_dark_run {
            return true;
        }
        // n 现在是近白像素数；非白像素数 = len - n。
        if (len - n) as f32 / (len as f32) < min_mass {
            return false;
        }
        let mode = counts
            .iter()
            .enumerate()
            .max_by_key(|&(_, &c)| c)
            .map(|(i, _)| (i * bucket as usize) as u8)
            .unwrap_or(255);
        mode < band_max || n as f32 / (len as f32) < near_mass
    };

    let (mut cut_t, mut cut_b, mut cut_l, mut cut_r) = (0usize, 0usize, 0usize, 0usize);
    while cut_t < max_trim || cut_b < max_trim || cut_l < max_trim || cut_r < max_trim {
        let before = r;
        if cut_t < max_trim && r.h > 2 && !is_content(r, false, r.y as usize) {
            r.y += 1;
            r.h -= 1;
            cut_t += 1;
        }
        if cut_b < max_trim && r.h > 2 && !is_content(r, false, (r.y + r.h - 1) as usize) {
            r.h -= 1;
            cut_b += 1;
        }
        if cut_l < max_trim && r.w > 2 && !is_content(r, true, r.x as usize) {
            r.x += 1;
            r.w -= 1;
            cut_l += 1;
        }
        if cut_r < max_trim && r.w > 2 && !is_content(r, true, (r.x + r.w - 1) as usize) {
            r.w -= 1;
            cut_r += 1;
        }
        if r == before {
            break;
        }
    }
    r
}

/// 检查一张裁切图是否带白边。
///
/// 一行/列被视为「白边」的条件：其中 `min(r,g,b) >= threshold` 的像素占比 >= `blank_ratio`。
/// 容忍少量非白像素（反锯齿/噪点），但整行整列基本空白才算。
/// 从四边向内连续数这样的行/列，得到每边的白边厚度。
pub fn white_border(img: &RgbImage, threshold: u8, blank_ratio: f32) -> BorderThickness {
    let (w, h) = (img.width() as usize, img.height() as usize);
    if w == 0 || h == 0 {
        return BorderThickness { top: 0, right: 0, bottom: 0, left: 0 };
    }
    let is_white = |x: usize, y: usize| {
        img.get_pixel(x as u32, y as u32)
            .0
            .iter()
            .copied()
            .min()
            .unwrap_or(255)
            >= threshold
    };
    let row_blank = |y: usize| {
        (0..w).filter(|&x| is_white(x, y)).count() as f32 / w as f32 >= blank_ratio
    };
    let col_blank = |x: usize| {
        (0..h).filter(|&y| is_white(x, y)).count() as f32 / h as f32 >= blank_ratio
    };

    let mut top = 0;
    while top < h && row_blank(top) {
        top += 1;
    }
    let mut bottom = 0;
    while bottom < h - top && row_blank(h - 1 - bottom) {
        bottom += 1;
    }
    let mut left = 0;
    while left < w && col_blank(left) {
        left += 1;
    }
    let mut right = 0;
    while right < w - left && col_blank(w - 1 - right) {
        right += 1;
    }
    BorderThickness {
        top: top as u32,
        right: right as u32,
        bottom: bottom as u32,
        left: left as u32,
    }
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

/// 采样画布背景色：最外圈像素按 4bit 量化取众数，再在众数桶内取均值。
/// 比只取四角稳——子图可能正好贴着某个角。
pub fn sample_bg_color(img: &RgbImage) -> [u8; 3] {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let mut buckets: std::collections::HashMap<u16, (u64, u64, u64, usize)> =
        std::collections::HashMap::new();
    let mut add = |p: [u8; 3]| {
        let key = ((p[0] as u16 >> 4) << 8) | ((p[1] as u16 >> 4) << 4) | (p[2] as u16 >> 4);
        let e = buckets.entry(key).or_default();
        e.0 += p[0] as u64;
        e.1 += p[1] as u64;
        e.2 += p[2] as u64;
        e.3 += 1;
    };
    for x in 0..w {
        add(img.get_pixel(x as u32, 0).0);
        add(img.get_pixel(x as u32, (h - 1) as u32).0);
    }
    for y in 0..h {
        add(img.get_pixel(0, y as u32).0);
        add(img.get_pixel((w - 1) as u32, y as u32).0);
    }
    let (_, (r, g, b, n)) = buckets
        .into_iter()
        .max_by_key(|(_, v)| v.3)
        .expect("图片至少有一个边缘像素");
    [
        (r / n as u64) as u8,
        (g / n as u64) as u8,
        (b / n as u64) as u8,
    ]
}

/// 从画布四边漫灌背景：返回「与画布边缘连通且颜色接近背景」的掩膜。
fn background_mask(img: &RgbImage, opts: &Options) -> Vec<bool> {
    let (w, h) = (img.width() as usize, img.height() as usize);
    let bg = opts.bg_color.unwrap_or_else(|| sample_bg_color(img));
    let tol = opts.bg_tolerance as i16;
    let mut mask = vec![false; w * h];
    let mut stack = Vec::new();
    let seed = |x: usize, y: usize, mask: &mut Vec<bool>, stack: &mut Vec<usize>| {
        let i = y * w + x;
        if mask[i] {
            return;
        }
        let p = img.get_pixel(x as u32, y as u32).0;
        if p.iter().zip(bg).any(|(&v, c)| (v as i16 - c as i16).abs() > tol) {
            return;
        }
        mask[i] = true;
        stack.push(i);
    };
    for x in 0..w {
        seed(x, 0, &mut mask, &mut stack);
        seed(x, h - 1, &mut mask, &mut stack);
    }
    for y in 0..h {
        seed(0, y, &mut mask, &mut stack);
        seed(w - 1, y, &mut mask, &mut stack);
    }
    while let Some(i) = stack.pop() {
        let (y, x) = (i / w, i % w);
        for (nx, ny) in [(x.wrapping_sub(1), y), (x + 1, y), (x, y.wrapping_sub(1)), (x, y + 1)] {
            if nx < w && ny < h {
                seed(nx, ny, &mut mask, &mut stack);
            }
        }
    }
    mask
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

/// 漫灌补集的 8-邻接连通域 = 一张子图。面积用原始前景算，不受闭运算影响。
fn components(fg: &[bool], w: usize, h: usize, opts: &Options) -> Vec<Rect> {
    let mut labels = vec![0u32; w * h];
    let mut groups: Vec<Vec<usize>> = vec![Vec::new()];
    let mut next_label = 1u32;
    let mut stack = Vec::new();
    for i in 0..w * h {
        if !fg[i] || labels[i] != 0 {
            continue;
        }
        labels[i] = next_label;
        groups.push(Vec::new());
        stack.push(i);
        while let Some(p) = stack.pop() {
            groups[next_label as usize].push(p);
            let (py, px) = (p / w, p % w);
            // 4-邻接：错位的子图可能只在角上斜着碰到，8-邻接会把两张粘成一张。
            for (dy, dx) in [(0isize, 1isize), (0, -1), (1, 0), (-1, 0)] {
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
        next_label += 1;
    }

    let mut out = Vec::new();
    for g in groups.iter().skip(1) {
        if g.len() < opts.min_area as usize {
            continue;
        }
        let mut x0 = w;
        let mut y0 = h;
        let mut x1 = 0;
        let mut y1 = 0;
        for &i in g {
            let (y, x) = (i / w, i % w);
            x0 = x0.min(x);
            y0 = y0.min(y);
            x1 = x1.max(x);
            y1 = y1.max(y);
        }
        out.push(Rect {
            x: x0 as u32,
            y: y0 as u32,
            w: (x1 - x0 + 1) as u32,
            h: (y1 - y0 + 1) as u32,
        });
    }
    out
}

/// 安全网：丢掉被包含或高度重叠的小框。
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
    kept
}

#[cfg(test)]
mod tests {
    use super::*;

    fn canvas(w: u32, h: u32, c: [u8; 3]) -> RgbImage {
        RgbImage::from_pixel(w, h, Rgb(c))
    }

    fn block(img: &mut RgbImage, x: u32, y: u32, w: u32, h: u32) {
        for yy in y..y + h {
            for xx in x..x + w {
                img.put_pixel(xx, yy, Rgb([30, 60, 90]));
            }
        }
    }

    fn outline_block(img: &mut RgbImage, x: u32, y: u32, w: u32, h: u32) {
        for yy in y..y + h {
            for xx in x..x + w {
                if xx == x || xx == x + w - 1 || yy == y || yy == y + h - 1 {
                    img.put_pixel(xx, yy, Rgb([20, 20, 20]));
                }
            }
        }
    }

    #[test]
    fn misaligned_vertical_stack() {
        let mut img = canvas(100, 160, [255, 255, 255]);
        block(&mut img, 5, 10, 60, 50);
        block(&mut img, 28, 90, 55, 50);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![
                Rect { x: 5, y: 10, w: 60, h: 50 },
                Rect { x: 28, y: 90, w: 55, h: 50 },
            ]
        );
    }

    #[test]
    fn misaligned_grid_four() {
        let mut img = canvas(120, 120, [255, 255, 255]);
        block(&mut img, 3, 4, 40, 45);
        block(&mut img, 66, 2, 45, 40);
        block(&mut img, 8, 70, 42, 44);
        block(&mut img, 65, 68, 48, 46);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![
                Rect { x: 66, y: 2, w: 45, h: 40 },
                Rect { x: 3, y: 4, w: 40, h: 45 },
                Rect { x: 65, y: 68, w: 48, h: 46 },
                Rect { x: 8, y: 70, w: 42, h: 44 },
            ]
        );
    }

    #[test]
    fn staggered_same_row_different_widths() {
        // 同一行里两张图：偏左/偏右、一宽一窄、上下也错开。
        let mut img = canvas(160, 100, [255, 255, 255]);
        block(&mut img, 5, 12, 48, 40);
        block(&mut img, 82, 25, 66, 55);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![
                Rect { x: 5, y: 12, w: 48, h: 40 },
                Rect { x: 82, y: 25, w: 66, h: 55 },
            ]
        );
    }

    #[test]
    fn diagonally_touching_images_stay_separate() {
        let mut img = canvas(100, 100, [255, 255, 255]);
        block(&mut img, 0, 0, 50, 50);
        block(&mut img, 50, 50, 50, 50);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(split_image(&img, &opts).len(), 2);
    }

    #[test]
    fn white_inside_bordered_image_is_one_sub_image() {
        let mut img = canvas(100, 100, [255, 255, 255]);
        outline_block(&mut img, 10, 10, 60, 50);
        block(&mut img, 30, 25, 8, 8);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(
            split_image(&img, &opts),
            vec![Rect { x: 10, y: 10, w: 60, h: 50 }]
        );
    }

    #[test]
    fn nonwhite_canvas() {
        let mut img = canvas(100, 100, [220, 220, 220]);
        block(&mut img, 5, 5, 30, 20);
        block(&mut img, 50, 40, 35, 25);
        let opts = Options { min_area: 10, ..Options::default() };
        assert_eq!(split_image(&img, &opts).len(), 2);
    }

    #[test]
    fn white_border_thickness() {
        let mut img = canvas(50, 50, [255, 255, 255]);
        block(&mut img, 5, 3, 40, 42);
        assert_eq!(
            white_border(&img, 245, 0.99),
            BorderThickness { top: 3, right: 5, bottom: 5, left: 5 }
        );
    }

    #[test]
    fn tight_image_has_no_white_border() {
        let mut img = canvas(50, 50, [255, 255, 255]);
        block(&mut img, 0, 0, 50, 50);
        assert!(!white_border(&img, 245, 0.99).has_any());
    }

    #[test]
    fn trim_white_border_all_sides() {
        let mut img = canvas(50, 50, [255, 255, 255]);
        for yy in 5..45 {
            for xx in 4..46 {
                img.put_pixel(xx, yy, Rgb([30, 60, 90]));
            }
        }
        assert_eq!(
            trim_white_border(&img, 245, 32, 3),
            Rect { x: 4, y: 5, w: 42, h: 40 }
        );
    }

    #[test]
    fn trim_white_border_needs_content_segment() {
        let mut img = canvas(40, 10, [255, 255, 255]);
        for y in 1..10 {
            block(&mut img, 0, y, 40, 1);
        }
        for x in 0..8 {
            img.put_pixel(x, 0, Rgb([30, 60, 90]));
        }
        // 顶行的连续非近白段只有 8px，下面才是 40px 的密集内容。
        assert_eq!(trim_white_border(&img, 245, 32, 3).y, 1);
        assert_eq!(trim_white_border(&img, 245, 8, 3).y, 0);
    }

    #[test]
    fn edge_ratios_and_histogram() {
        let mut img = canvas(10, 10, [255, 255, 255]);
        for x in 0..10 {
            img.put_pixel(x, 9, Rgb([250, 250, 250]));
        }
        let r = edge_non_white_ratios(&img, 255);
        assert_eq!(r.bottom, 1.0);
        assert_eq!(r.top, 0.0);
        let h = edge_min_channel_histograms(&img);
        assert_eq!(h.bottom[250], 10);
        assert_eq!(h.top[255], 10);
    }

    #[test]
    fn trim_edge_jump_cuts_leading_gutter_columns() {
        let mut img = canvas(40, 10, [255, 255, 255]);
        for y in 0..10 {
            img.put_pixel(0, y, Rgb([247, 247, 247]));
            img.put_pixel(1, y, Rgb([235, 235, 235]));
            block(&mut img, 2, y, 38, 1);
        }
        let r = trim_edge_jump(&img, 8, 20);
        assert_eq!(r.x, 2);
        assert_eq!(r.w, 38);
    }

    #[test]
    fn trim_content_mode_cuts_bleed_row() {
        let mut img = canvas(40, 5, [255, 255, 255]);
        for x in 0..20 {
            img.put_pixel(x, 0, Rgb([235, 250, 255])); // 外溢：近白档 224
        }
        block(&mut img, 0, 1, 40, 4);
        let r = trim_content_mode(&img, 245, 0.05, 0.3, 220, 16, 0.1, 8);
        assert_eq!(r.y, 1);
    }

    #[test]
    fn trim_content_mode_keeps_light_blue_panel() {
        let mut img = canvas(40, 5, [255, 255, 255]);
        for y in 0..5 {
            for x in 0..40 {
                img.put_pixel(x, y, Rgb([235, 250, 255])); // 整幅浅蓝，近白质量 0
            }
        }
        let r = trim_content_mode(&img, 245, 0.05, 0.3, 220, 16, 0.1, 8);
        assert_eq!(r, Rect { x: 0, y: 0, w: 40, h: 5 });
    }

    #[test]
    fn trim_nearwhite_gap_rows() {
        let mut img = canvas(40, 10, [255, 255, 255]);
        block(&mut img, 0, 0, 40, 7);
        for y in 7..10 {
            for x in 0..40 {
                img.put_pixel(x, y, Rgb([249, 249, 249]));
            }
        }
        assert_eq!(
            trim_nearwhite_gap(&img, 245, 0.8, 0.1, 3),
            Rect { x: 0, y: 0, w: 40, h: 7 }
        );
    }

    #[test]
    fn trim_nearwhite_gap_keeps_bubble_row() {
        let mut img = canvas(40, 10, [255, 255, 255]);
        for x in 0..20 {
            img.put_pixel(x, 0, Rgb([249, 249, 249]));
        }
        block(&mut img, 20, 0, 20, 1); // 另一半是内容，模拟气泡白底 + 深色描边
        block(&mut img, 0, 1, 40, 9);
        assert_eq!(trim_nearwhite_gap(&img, 245, 0.8, 0.1, 3).y, 0);
    }

    #[test]
    fn trim_transition_row() {
        let mut img = canvas(40, 5, [255, 255, 255]);
        for x in 0..30 {
            img.put_pixel(x, 0, Rgb([235, 250, 255])); // 过渡行 min=235
        }
        for y in 1..5 {
            block(&mut img, 0, y, 40, 1); // 内容 min=30
        }
        let r = trim_transition(&img, 245, 30);
        assert_eq!(r.y, 1);
        assert_eq!(r.h, 4);
    }

    #[test]
    fn trim_transition_keeps_uniform_content() {
        let img = canvas(40, 5, [255, 255, 255]);
        let r = trim_transition(&img, 245, 30);
        assert_eq!(r, Rect { x: 0, y: 0, w: 40, h: 5 });
    }

    #[test]
    fn rle_and_line_stats() {
        let mut img = canvas(10, 3, [255, 255, 255]);
        for y in 0..3 {
            img.put_pixel(0, y, Rgb([247, 247, 247]));
            img.put_pixel(1, y, Rgb([100, 100, 100]));
        }
        assert_eq!(min_channel_rle(&img, true, 0), vec![(247, 3)]);
        let s = line_stats(&img, true, 0, 245);
        assert_eq!(s.median, 247);
        assert_eq!(s.near_white_ratio, 1.0);
        assert_eq!(s.longest_content_run, 0);
        let s = line_stats(&img, true, 1, 245);
        assert_eq!(s.longest_content_run, 3);
    }

    #[test]
    fn nested_boxes_are_pruned() {
        let outer = Rect { x: 0, y: 0, w: 100, h: 100 };
        let inner = Rect { x: 30, y: 30, w: 20, h: 20 };
        assert_eq!(prune(vec![inner, outer]), vec![outer]);
    }
}
