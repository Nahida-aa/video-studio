/**
 * 文案 01–03 章的分镜 beat（按文案里 `>` 画面描述拆）。
 *
 * 原则（见 docs/rendering）：画面是主体，时间轴由每个 beat 的设计时长决定；
 * audio.json 只是「这段旁白大概多长」的参考，不反过来决定画面停多久。
 * 旁白比 beat 短 → beat 尾部留白；旁白比 beat 长 → 优先拆画面，其次才加速。
 */
export type BeatKind =
  | "mul-formula"
  | "hand-calc"
  | "paper-pile"
  | "question"
  | "split-compare"
  | "mul-to-add-arrow"
  | "title-reveal"
  | "powers-intro"
  | "powers-grow"
  | "powers-align"
  | "powers-count"
  | "card-flip"
  | "powers-full"
  | "pick-pair"
  | "merge-pair"
  | "result-drop"
  | "focus-counts"
  | "counts-merge"
  | "sum-to-count"
  | "vertical-link"
  | "two-paths";

export type Beat = {
  id: string;
  chapter: string;
  /** 画面设计时长（秒），时间轴由此决定 */
  designSec: number;
  /** 对应旁白实测时长（秒），仅作参考 */
  audioSec: number;
  /** 这一 beat 的字幕（旁白原文），可选 */
  caption: string;
  kind: BeatKind;
};

export const CHAPTERS = [
  {
    id: "01",
    title: "为何乘法曾残酷",
    audioSec: 35.25,
    beats: [
      { id: "01-a", kind: "mul-formula", designSec: 5.0, caption: "我们每天都在做乘法. 输入两个数,答案立刻就出来了." },
      { id: "01-b", kind: "hand-calc", designSec: 5.5, caption: "但四百年前,手工计算两个大数的乘积,可能要花掉一个人大半天." },
      { id: "01-c", kind: "paper-pile", designSec: 3.5, caption: "而且他们有成千上万道这样的计算要做。" },
      { id: "01-d", kind: "question", designSec: 4.0, caption: "有没有可能把乘法变成一种更容易的运算,比如加法?" },
      { id: "01-e", kind: "split-compare", designSec: 5.5, caption: "举个例子,两个大数相加几乎不费力,相乘却又慢又痛苦." },
      { id: "01-f", kind: "mul-to-add-arrow", designSec: 3.0, caption: "那么,一个怎么变成另一个呢?" },
      { id: "01-g", kind: "title-reveal", designSec: 2.5, caption: "我们来一探究竟." },
    ] as Beat[],
  },
  {
    id: "02",
    title: "先排一张幂表",
    audioSec: 39.71,
    beats: [
      { id: "02-a", kind: "powers-intro", designSec: 3.0, caption: "要看出其中的诀窍,我们从一个数的幂开始. 就拿2来说." },
      { id: "02-b", kind: "powers-grow", designSec: 5.0, caption: "然后是4,然后是8,然后是16,然后是32,然后是64,每一个都是前一个乘以2。" },
      { id: "02-c", kind: "powers-align", designSec: 2.5, caption: "我们把它们排成一行." },
      { id: "02-d", kind: "powers-count", designSec: 4.0, caption: "然后在每个数下面,写下是几个2相乘,才得到它." },
      { id: "02-e", kind: "card-flip", designSec: 5.0, caption: "4是两个2相乘,下面写2. 8是三个2相乘,下面写3." },
      { id: "02-f", kind: "card-flip", designSec: 4.5, caption: "16对应4,32对应5,64对应6." },
      { id: "02-g", kind: "powers-full", designSec: 3.0, caption: "现在我们有了两行,上面是真正的数字,下面是小小的计数数." },
    ] as Beat[],
  },
  {
    id: "03",
    title: "第一组试验",
    audioSec: 26.87,
    beats: [
      { id: "03-a", kind: "pick-pair", designSec: 2.5, caption: "现在我们从上面一行挑两个数字." },
      { id: "03-b", kind: "merge-pair", designSec: 3.0, caption: "挑4和8,把它们相乘." },
      { id: "03-c", kind: "result-drop", designSec: 3.0, caption: "4乘8等于32." },
      { id: "03-d", kind: "focus-counts", designSec: 2.5, caption: "现在看看4和8下面的计数." },
      { id: "03-e", kind: "counts-merge", designSec: 3.0, caption: "4下面写的是2,8下面写的是3." },
      { id: "03-f", kind: "counts-merge", designSec: 3.0, caption: "把这两个计数加起来,2加3等于5." },
      { id: "03-g", kind: "vertical-link", designSec: 3.5, caption: "而这个5,正好就是32下面那个计数." },
      { id: "03-h", kind: "two-paths", designSec: 4.0, caption: "所以上面4乘8,正好对应下面的2加3." },
    ] as Beat[],
  },
];

/** 展平成 beat 列表，带 chapter 字段，便于时间轴累加。 */
export const BEATS: Beat[] = CHAPTERS.flatMap((ch) =>
  ch.beats.map((b) => ({ ...b, chapter: ch.id })),
);

export const FPS = 30;

export type TimedBeat = Beat & { startFrame: number; endFrame: number };

/** 时间轴完全由 designSec 决定；audioSec 只挂在 beat 上供核对。 */
export const TIMED_BEATS: TimedBeat[] = (() => {
  let f = 0;
  return BEATS.map((b) => {
    const frames = Math.round(b.designSec * FPS);
    const t = { ...b, startFrame: f, endFrame: f + frames };
    f += frames;
    return t;
  });
})();

export const TOTAL_FRAMES = TIMED_BEATS[TIMED_BEATS.length - 1].endFrame;
export const TOTAL_SEC = TOTAL_FRAMES / FPS;
