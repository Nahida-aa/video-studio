# 口播稿（narration）

流程固定为 **文案 → 逐句 TTS → 量出时长 → 排画面**，不允许先写死场景秒数。

## 文件约定

- 一个视频一个 `.md`，与 `src/videos/<name>/` 同名目录对应（如 `logarithm/part1.md`）；
- `## 01 hook` 这样的标题 = 章节编号 + 场景 slug，**TTS 不读标题**；
- 标题下**一行一句**，一行产出一个音频文件；空行只是阅读分组，不产生停顿；
- 句末用中文标点，TTS 依靠标点停顿；不要写 Markdown 公式（`$...$`），数学要写成口语：
  - ✅「以 2 为底，32 的对数是 5」
  - ❌「`$\log_2 32=5$`」
- 一行尽量 10–30 个汉字；超过 35 字先拆句，否则断句会飘。

## 目录

- `logarithm/part1.md`：上篇·加法与乘法（13 章），对应 `LogarithmIntro`
- `logarithm/part2.md`：下篇·换底与刻度（待写）

## 命令

```bash
cd packages/studio

# 只合成一句试听（先做音色确认）
bun scripts/tts.ts --text "我们每天都在做乘法。" \
  --ref assets/voice/fixed-ref.wav --out ../../tmp/voice_test/line01.wav

# 整篇批量（等音色确认后再跑）
bun scripts/tts.ts --narration narration/logarithm/part1.md \
  --ref assets/voice/fixed-ref.wav --out-dir public/audio/logarithm/part1
```

参考音是**全系列固定声音** `../assets/voice/fixed-ref.wav`（来自 LocalDub `assets/media/娘带着我们爬了七座山才到.wav`），不要按视频更换，见 `../assets/voice/README.md`。参数与 LocalDub 一致：`cfg=3`、`seed=42`、isolated 克隆（不传转写），见 `docs/rendering/tts-localdub.md`。
