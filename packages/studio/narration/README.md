# 文案（narration）

流程固定为 **文案 → 逐句 TTS → 量出时长 → 排画面**，不允许先写死场景秒数。

## 文件约定

- 一个视频一个 `.md`，与 `src/videos/<name>/` 同名目录对应（如 `logarithm/part1.md`）；
- `## 01 hook` 这样的标题 = 章节编号 + 场景 slug，**TTS 不读标题**；
- 标题下**一行一句**，一行产出一个音频文件；空行只是阅读分组，不产生停顿；
- 每段画面说明用引用块 `> 画面：…` 写在对应讲解行**前面**；TTS 解析时会跳过所有 `>` 行，不会念出来。
  画面说明重点写**动的东西**（什么出现、什么移动、什么被替换），而不只是静态构图；
- **标点就是停顿长度**（作者的固定约定，不要"补全"）：
  - 逗号 / 分号 / 冒号结尾 = **短停顿**（0.24s，实测模型自己念逗号的长度）；
  - 句号 / 问号 / **行尾什么都没有** = **长停顿**（0.44s）；
  - 所以行尾缺句号**不是漏写**，是"这句说完了"的等价写法，不要去加；
  - 数值由 `scripts/pauses.ts` 决定，写进 `audio.json` 的 `pauseAfterSec`，排时间轴直接用。
- 数字直接写阿拉伯数字（`32`、`256`），模型会念成"三十二"；ASR 复述回来是 `32×8等于256`，已验证；
- 不要写 Markdown 公式（`$...$`），数学要写成口语：
  - ✅「以 2 为底，32 的对数是 5」
  - ❌「`$\log_2 32=5$`」
- 一行尽量 10–30 个汉字；超过 35 字先拆句，否则断句会飘。句内逗号可以保留（模型自己会停 0.2s 左右），只有真的读不过来才拆行。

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

参考音是**全系列固定声音** `../assets/voice/fixed-ref.wav`（来自 vox-lab `data/voice/夏安安_zh_female/这个纸箱还可以接着用.wav`），不要按视频更换，见 `../assets/voice/README.md`。合成通过 vox-lab 的 `voice-clone-cli` 完成，参数与 LocalDub 一致：`cfg=3`、`seed=42`、`dit_steps=10`、isolated 克隆（不传转写），见 `docs/rendering/tts-localdub.md`。
