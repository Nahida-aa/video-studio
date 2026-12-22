// 由 scripts/gen_subtitles.py 从 audio.json 生成（逐句时长 + 行尾停顿）。
// 字幕是独立时间轴，不驱动画面。
import type { CaptionLine } from "../../components/math/SubtitleBar";

export const PART1_SUBTITLES: CaptionLine[] = [
  { startFrame: 0, endFrame: 88, text: "我们每天都在做乘法." },
  { startFrame: 88, endFrame: 213, text: "输入两个数,答案立刻就出来了." },
  { startFrame: 213, endFrame: 397, text: "但四百年前,手工计算两个大数的乘积,可能要花掉一个人大半天." },
  { startFrame: 397, endFrame: 491, text: "而且他们有成千上万道这样的计算要做。" },
  { startFrame: 491, endFrame: 590, text: "于是人们开始问一个奇怪的问题:" },
  { startFrame: 590, endFrame: 720, text: "有没有可能把乘法变成一种更容易的运算,比如加法?" },
  { startFrame: 720, endFrame: 878, text: "举个例子,两个大数相加几乎不费力,相乘却又慢又痛苦." },
  { startFrame: 878, endFrame: 1001, text: "那么,一个怎么变成另一个呢?" },
  { startFrame: 1001, endFrame: 1058, text: "我们来一探究竟." },
  { startFrame: 1058, endFrame: 1181, text: "要看出其中的诀窍,我们从一个数的幂开始." },
  { startFrame: 1181, endFrame: 1236, text: "就拿2来说." },
  { startFrame: 1236, endFrame: 1426, text: "然后是4,然后是8,然后是16,然后是32,然后是64," },
  { startFrame: 1426, endFrame: 1498, text: "每一个都是前一个乘以2。" },
  { startFrame: 1498, endFrame: 1562, text: "我们把它们排成一行." },
  { startFrame: 1562, endFrame: 1723, text: "然后在每个数下面,写下是几个2相乘,才得到它." },
  { startFrame: 1723, endFrame: 1814, text: "4是两个2相乘,下面写2." },
  { startFrame: 1814, endFrame: 1914, text: "8是三个2相乘,下面写3." },
  { startFrame: 1914, endFrame: 2066, text: "16对应4,32对应5,64对应6." },
  { startFrame: 2066, endFrame: 2249, text: "现在我们有了两行,上面是真正的数字,下面是小小的计数数." },
  { startFrame: 2249, endFrame: 2337, text: "现在我们从上面一行挑两个数字." },
  { startFrame: 2337, endFrame: 2413, text: "挑4和8,把它们相乘." },
  { startFrame: 2413, endFrame: 2479, text: "4乘8等于32." },
  { startFrame: 2479, endFrame: 2578, text: "现在看看4和8下面的计数." },
  { startFrame: 2578, endFrame: 2702, text: "4下面写的是2,8下面写的是3." },
  { startFrame: 2702, endFrame: 2819, text: "把这两个计数加起来,2加3等于5." },
  { startFrame: 2819, endFrame: 2930, text: "而这个5,正好就是32下面那个计数." },
  { startFrame: 2930, endFrame: 3055, text: "所以上面4乘8,正好对应下面的2加3." },
];
