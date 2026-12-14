# Remotion vs 自研帧管道：选型评估与落地

本文记录 `packages/studio` 为什么选 Remotion、它到底面向谁，以及和本仓库里已有几种渲染路线的关系。

## 1. 先回答那个问题：Remotion 偏向非代码用户吗？

**不。** 恰恰相反，Remotion 是**面向写代码的人**的：

- 一个视频就是一个 React 组件，`useCurrentFrame()` 拿到帧号，用 `interpolate` / `spring` 算动画值，和写 CSS 动画没有本质区别；
- 没有时间轴 GUI，没有拖拽关键帧，参数、颜色、时长都在 TS 里；
- 它的可视化界面（Remotion Studio）是**预览与调参器**，不是剪辑器——只负责逐帧查看、改 props 热更新。

所以「非代码用户友好」这件事 Remotion 并不提供。真正面向非代码用户的是 Canva / 剪映 / After Effects 这一类。Remotion 的价值在于：**把视频变成可复用、可版本控制、可参数化的前端工程**，而不是让不写代码的人做视频。

反过来说，它要求你接受两件事：

1. 会 React/TS（否则调试成本比直接上 AE 还高）；
2. 画面完全由代码描述（没有手工微调，改一像素也要改代码）。

## 2. 和本仓库其它几条路线的关系

| 路线 | 代表 | 强项 | 短板 |
| --- | --- | --- | --- |
| **Remotion**（当前） | `packages/studio` | React 组件化、文本/公式/排版极易做、Studio 预览、`still` 单帧抽检、TS 类型检查 | 需要 React 生态；不适合逐像素图像处理；渲染走 Chromium，长视频较慢 |
| **Playwright + ffmpeg** | `world-execute-me-lyric-mv/export`、`world-execute-me-dsh-pv` | 完全掌控每一帧（DOM/Canvas/PIL），可复用已有 web 页面 | 动画、时间轴、缓动要自己写；没有预览器 |
| **WebGL2 / Three.js 实时** | `world-execute-web` | 实时、粒子/3D/着色器、性能上限高 | 数学排版能力几乎为零，KaTeX 得自己叠 |
| **Manim**（未安装） | 3Blue1Brown 风格 | 数学动画的最强现成方案，公式/坐标系/变换开箱即用 | Python 生态，接入本仓库的 TS/Rust 工具有割裂；样式定制不如 CSS 灵活 |

关键判断：**数学讲解的主体是排版、公式、坐标系和少量二维动画**，不是 3D、不是逐像素合成。Remotion 正好覆盖这一块，而且它和本仓库其余工具可以共存——需要复杂图像处理时，仍然可以把 Rust/ffmpeg 生成好的素材当静态资源塞进 Remotion。

「我是想都要的」是成立的：这几条路线不是互斥的底座，可以按镜头类型分工。当前先用 Remotion 打通「脚本 → 分镜 → 渲染 → 抽检」这条主链路。

## 3. `packages/studio` 的工程结构

```
packages/studio/
  src/index.ts                     # registerRoot + 引入 katex css
  src/Root.tsx                     # Composition 注册表（id/时长/fps/分辨率）
  src/components/math/
    MathGrid.tsx                   # 深色背景 + 网格 + 调色板 MATH_PALETTE
    Formula.tsx                    # KaTeX 公式渲染（字号/颜色/辉光）
    MathAxes.tsx                   # 坐标系、刻度、mapX/mapY 映射
    MathCurve.tsx                  # 函数曲线，支持按 progress 逐段画出
    JumpArc.tsx                    # 「×2」跳步弧线
    SubtitleBar.tsx                # 底部字幕条（按帧区间切换）
  src/videos/logarithm/
    script.ts                      # 分镜数据（章节、时长、摘要）
    reference.ts                   # 原视频 xMygCJ1FoMQ 的真实章节时间码
    LogarithmIntro.tsx             # <Series> 组装 + 字幕
    scenes/*.tsx                   # 每个章节一个场景组件
```

约定：

- 时长、fps、分辨率只在 `Root.tsx` 注册；场景内部只关心「当前帧 → 画面」。
- 一个场景一个文件，动画曲线用 `spring` / `interpolate`，不引入动画库。
- 公式一律走 `Formula`（KaTeX），不要在 SVG 里手绘数学符号。
- 新场景先在 `script.ts` 加章节，再写组件，最后挂进 `LogarithmIntro` 的 `SCENE_COMPONENTS`。

## 4. 常用命令

```bash
just studio-dev                                  # Remotion Studio 预览
just studio-check                                # tsc --noEmit
just studio-still LogarithmIntro 1050 tmp/studio_check/s4.png
just studio-render LogarithmIntro out/logarithm.mp4 --width=1280 --height=720
```

`--browser-executable=/usr/bin/chromium` 已写进 justfile：本机没有 Remotion 自带 Chrome 可用。

## 5. 已知取舍与 TODO

- 当前 `script.ts` 的秒数是**占位节奏**（合计 66s），原视频 673.75s。音频接上后再按 TTS 实际时长重排，真实章节时间码见 `reference.ts`。
- 字幕目前直接复用章节摘要，接 TTS 后应改为逐句字幕（参考 `xMygCJ1FoMQ/translate/zh.json` 的 162 段）。
- 抽帧渲染偏慢（Chromium 冷启动 + 每次重新 bundle），后续可以用 `bunx remotion studio` 常驻预览来避免反复抽帧。
- 中文字体依赖 `Noto Sans CJK SC`，等宽/数学字体依赖 `DejaVu Serif`，换机器时需确认已安装。
