/**
 * 对数讲解第一期分镜脚本（对照 xMygCJ1FoMQ 的 7 章结构）。
 * 音频以后再接，当前按 30fps 的节奏给每个场景预留占位帧段，方便预览与后续对齐 TTS。
 */

export const FPS = 30;

export type SceneSpec = {
  id: string;
  title: string;
  startSec: number;
  durationSec: number;
  /** 画面底部字幕（口语化，一句话说完一个知识点） */
  caption: string;
  /** 内部备注：这一场要演示什么，不进画面 */
  summary: string;
};

export const LOGARITHM_SCENES: SceneSpec[] = [
  {
    id: "hook",
    title: "1. 乘法曾经的艰难",
    startSec: 0,
    durationSec: 6,
    caption: "手算 48,392 × 79,416，要花上一整天",
    summary: "400年前手算大数乘法的痛苦 → 能不能把乘法变成加法？",
  },
  {
    id: "powers-table",
    title: "2. 倍增技巧与计数原理",
    startSec: 6,
    durationSec: 12,
    caption: "上排 2 的幂相乘，下排的指数相加",
    summary: "上排 2,4,8,16,32,64（×2 弧线），下排计数 1..6；上乘变下加。",
  },
  {
    id: "gaps",
    title: "3. 离散幂次的间隙问题",
    startSec: 18,
    durationSec: 8,
    caption: "7 夹在 4 和 8 中间，它的指数该是多少？",
    summary: "7×12 落在间隙里 → 引入小数指数填满空隙（2^{2.8} ≈ 7）。",
  },
  {
    id: "flip-curve",
    title: "4. 翻转指数曲线得到对数",
    startSec: 26,
    durationSec: 12,
    caption: "把指数曲线沿 y = x 翻转，就得到对数曲线",
    summary: "y = 2^x 沿 y = x 翻转成 x = log_2(y) → 填满纳皮尔的表。",
  },
  {
    id: "rules",
    title: "5. 乘法变加法的规则与应用",
    startSec: 38,
    durationSec: 10,
    caption: "乘法变加法，除法变减法，乘方变乘法",
    summary: "log(a·b) = log(a)+log(b)、除变减、幂变乘，算 32×8=256。",
  },
  {
    id: "slide-rule",
    title: "6. 计算尺的物理实现",
    startSec: 48,
    durationSec: 10,
    caption: "计算尺把对数刻度刻在木头上，滑动就是相加",
    summary: "把刻度按对数排开：1,2,4,8 等距；两把尺子滑动把长度相加。",
  },
  {
    id: "modern-and-e",
    title: "7. 线性化增长与自然对数 e",
    startSec: 58,
    durationSec: 8,
    caption: "对数把指数增长拉成直线；下一期：自然对数 e",
    summary: "把指数爆发拉直成直线（分贝/震级），引出下期悬念 e ≈ 2.718。",
  },
];

export const TOTAL_SECONDS = LOGARITHM_SCENES.reduce(
  (sum, s) => sum + s.durationSec,
  0,
);
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;
