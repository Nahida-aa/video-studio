# 程序化视频渲染探索笔记（docs/rendering/）

这里专门维护「代码生成视频」的选型对比与各条路线的落地记录。

- [Remotion vs 自研帧管道](./remotion-vs-custom.md)：回应「Remotion 是不是偏向非代码用户」，对比 Playwright/WebGL/Manim，并记录 `packages/studio` 的工程约定。
- `packages/studio/src/videos/logarithm/reference.ts`：原视频 `xMygCJ1FoMQ` 的真实章节时间码（对轴用）。
- [换底公式续作分镜草案](./changing-base-storyboard.md)：推导、幂次表验证、常数缩放直觉与工程意义。
- [音频接入方案](./audio-later.md)：先音后画的对轴流程、Remotion `<Audio>` 挂法与渲染后混音。
- [LocalDub 的语音克隆用法](./tts-localdub.md)：参考音策略、VoxCPM Gradio 请求参数（cfg/seed）、失败与复用机制。
- 待补：接入 TTS 后的逐句对轴流程。

## 当前状态

| 项 | 状态 |
| --- | --- |
| `packages/studio`（Remotion 4 + React 19 + KaTeX） | 可跑，`LogarithmIntro` 7 个场景可抽帧 |
| 分镜脚本 | `script.ts` 为占位节奏（66s），真实时间码见 `reference.ts` |
| 音频 | **未接入**，当前只做画面与字幕占位 |
| 渲染验收 | `just studio-still` 抽帧 + `just studio-check` 类型检查 |
