/**
 * 原视频 xMygCJ1FoMQ（Eigen《这是你从未真正弄懂的对数讲解》）的真实章节时间码。
 *
 * 用途：接 TTS / 对轴时以这里为准，而不是 script.ts 里按比例压缩的占位节奏。
 * 原视频规格：640x360 @30fps，总长 673.75s；中文字幕逐句数据 162 段在
 *   LocalDub/workfolder/Eigen/xMygCJ1FoMQ/translate/zh.json
 */

export type ReferenceChapter = {
  startSec: number;
  endSec: number;
  title: string;
  summary: string;
};

export const REFERENCE_TOTAL_SEC = 673.75;

export const REFERENCE_CHAPTERS: ReferenceChapter[] = [
  {
    startSec: 0,
    endSec: 31,
    title: "乘法曾经的艰难",
    summary:
      "回顾 400 年前手工进行大数乘法的艰辛，指出当时人们渴望把复杂的乘法简化为更容易的加法。",
  },
  {
    startSec: 31,
    endSec: 170,
    title: "倍增技巧与计数原理",
    summary:
      "展示 2 的幂次序列，解释核心机制：两个数的幂指数相加，等于乘积的幂指数。",
  },
  {
    startSec: 170,
    endSec: 255,
    title: "离散幂次的间隙问题",
    summary:
      "指出只用整数幂次的表无法处理中间数值（如 7 或 12），引入小数指数填补空白。",
  },
  {
    startSec: 255,
    endSec: 391,
    title: "对数曲线的几何本质",
    summary:
      "翻转指数函数图像得到对数曲线，把对数定义为「生成给定数值的指数」，并命名为对数。",
  },
  {
    startSec: 391,
    endSec: 544,
    title: "乘法变加法的规则与应用",
    summary:
      "形式化运算法则（乘变加、除变减、幂变乘），用具体数值演示查表加和替代直接乘法。",
  },
  {
    startSec: 544,
    endSec: 605,
    title: "计算尺的物理实现",
    summary:
      "利用对数刻度滑动相加长度来执行乘法，及其在工程、航天、导航中的 300 年应用史。",
  },
  {
    startSec: 605,
    endSec: REFERENCE_TOTAL_SEC,
    title: "现代应用与自然对数",
    summary:
      "对数把指数增长线性化（地震、声强），解释感知响度与能量的非线性，并引出自然对数底 e。",
  },
];

/** 把参考时间码按比例映射到当前（占位）总时长，便于先看效果。 */
export const scaleToDuration = <T extends { startSec: number; endSec: number }>(
  chapter: T,
  targetTotalSec: number,
): { startSec: number; endSec: number } => {
  const k = targetTotalSec / REFERENCE_TOTAL_SEC;
  return { startSec: chapter.startSec * k, endSec: chapter.endSec * k };
};
