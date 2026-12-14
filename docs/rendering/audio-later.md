# 音频接入方案（当前未接）

第一期现在只有画面与占位字幕。这一步记录将来怎么把 TTS / 原声接进来，避免到时候推翻时间轴。

## 1. 时间轴以谁为准

两个可选方向：

| 方向 | 做法 | 代价 |
| --- | --- | --- |
| **先音后画**（推荐） | 先按 `xMygCJ1FoMQ/translate/zh.json` 的 162 段文案生成 TTS，拿到每段真实时长，再回头定 `script.ts` 的 `durationSec`，画面跟着音频走 | 需要一次性重排分镜时长；但字幕天然对齐 |
| **先画后音** | 保留现在的占位节奏，TTS 生成后拉伸/裁剪配音去适配 | 语速会不自然，长句会被压扁 |

理由：数学讲解的节奏由「一顿、一句推导」决定，硬剪音频比改几十行 `durationSec` 难得多。

## 2. 推荐流程

1. 用 `zh.json` 的 `start/end` 作为粗参考，把 162 句合并成 20–30 条「一口气念完」的句子；
2. 每条生成 TTS，`ffprobe` 拿时长，写入 `script.ts`（或新建 `timeline.ts` 由脚本生成）；
3. 画面场景切分按句子边界对齐，`FPS = 30`，帧数 = `Math.round(秒 * 30)`；
4. 音频在 Remotion 里这样挂：

```tsx
import { Audio, staticFile, Sequence } from "remotion";

<Sequence from={startFrame} durationInFrames={lenFrames}>
  <Audio src={staticFile("audio/seg-03.mp3")} />
</Sequence>
```

素材放 `packages/studio/public/audio/`（Remotion 的 `staticFile` 根目录是 `public/`）。

## 3. 也可以渲染后再混

如果配音已经是整段 `wav`/`m4a`，直接：

```bash
ffmpeg -i out/logarithm.mp4 -i voice.wav -c:v copy -c:a aac -shortest out/logarithm_mixed.mp4
```

适合一次性配音；但后期改一句就要重混，不如 Remotion 内挂 `<Audio>` 灵活。

## 4. 注意

- 参考视频原声是 640×360、30fps、673.75s；我们现在的画面是 1920×1080（可导出任意分辨率），音频对轴只关心秒数，不关心分辨率。
- 字幕条 `SubtitleBar` 已按帧区间切换，接入逐句音频后应改为「一句一条字幕」，而不是现在一章一条。
- 中文 TTS 音色未定；等选定后再补 `public/audio/README.md` 记录音色与参数。
