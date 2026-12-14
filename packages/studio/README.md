# @video-studio/studio

程序化数学视频渲染（Remotion 4 + React 19 + TypeScript + KaTeX）。

选型理由与工程约定见 [docs/rendering/remotion-vs-custom.md](../../docs/rendering/remotion-vs-custom.md)。

## 常用命令（在仓库根执行）

```bash
bun install --cwd packages/studio   # 首次
just studio-dev                     # 可视化预览 / 逐帧调试
just studio-check                   # tsc --noEmit
just studio-still LogarithmIntro 1050 tmp/studio_check/s4.png
just studio-render LogarithmIntro out/logarithm.mp4 --width=1280 --height=720
```

直接用 bun 也行：

```bash
cd packages/studio
bun run dev
bunx remotion still src/index.ts LogarithmIntro ../../tmp/s.png --frame=390 --browser-executable=/usr/bin/chromium
```

## 新增一个视频

1. 在 `src/videos/<name>/` 下建 `script.ts`（章节与时长）和场景组件；
2. 用 `src/components/math/*` 拼画面，公式一律用 `Formula`（KaTeX）；
3. 在 `src/Root.tsx` 注册 `<Composition>`；
4. `just studio-still <id> <frame>` 抽帧检查排版，再 `studio-render` 导出。
