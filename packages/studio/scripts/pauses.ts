/**
 * 行间停顿长度：由行尾标点决定（口播稿的硬规则）。
 *
 * 作者约定：
 *   - **逗号 = 短停顿**（一句话还没说完）
 *   - **句号 / 无符号 = 长停顿**（一个意思说完了）
 *
 * 实测（固定参考音、cfg=3）模型自己的停顿是：逗号 ~0.24s、句号 ~0.44s。
 * 所以行与行之间用同一套数值，听感才连贯——逗号结尾的行如果用句号
 * 那么长的间隔，会变成「语调悬着、但停了一下」的怪味。
 */

/** 逗号 / 分号 / 冒号：话没说完，短停顿。 */
const SHORT = new Set([",", "，", ";", "；", ":", "：", "、"]);

/** 句末标点：意思说完了，长停顿。 */
const LONG = new Set([".", "。", "?", "？", "!", "！", "…", "—"]);

export type PauseSpec = {
  /** 这一行后面留多少秒 */
  sec: number;
  /** 依据：行尾标点归类 */
  kind: "short" | "long";
};

/** 模型自己念逗号的停顿（秒），实测 0.24。 */
export const COMMA_PAUSE_SEC = 0.24;
/** 模型自己念句号的停顿（秒），实测 0.44。 */
export const SENTENCE_PAUSE_SEC = 0.44;

/**
 * 按行尾标点给出停顿。
 * 行尾没有任何标点 = 句号（作者的约定，不是漏写）。
 */
export function pauseAfter(text: string): PauseSpec {
  const tail = text.trim().slice(-1);
  if (SHORT.has(tail)) return { sec: COMMA_PAUSE_SEC, kind: "short" };
  if (LONG.has(tail)) return { sec: SENTENCE_PAUSE_SEC, kind: "long" };
  // 无标点：作者视为句号
  return { sec: SENTENCE_PAUSE_SEC, kind: "long" };
}
