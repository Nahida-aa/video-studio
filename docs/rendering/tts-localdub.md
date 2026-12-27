# LocalDub 的语音克隆用法（我们照抄什么）

来源：`LocalDub/packages/core/src/steps/tts/mod.rs`、`steps/tts/args.rs`、仓库根 `input.jsonc`、`vox-lab/packages/voxcpm-cloud/src/{cloud.rs,index.ts}`。

## 1. 它怎么用参考音

LocalDub **不做「一个固定音色」的配音**，而是逐段克隆：

- `split_audio` 先把原视频分离成 `vocals`，并按字幕时间轴切成逐段人声；
- `tts` 对第 i 段译文，优先用**本段的人声**做参考音（同一说话人、同一语气）；
- 本段人声为空/太小（< ~37KB 裸 PCM）时，退回「第一段非静音 vocals」；
- 参考音短于 2500ms 且开了 `ref_audio_x2` 时，把参考音拼两遍再送（短参考音的稳定性 hack，当前配置默认关闭）。

结论：**参考音只需要是目标音色的干净人声，不必和要合成的文本内容相同。**

## 2. 请求参数（cloud 运行时）

VoxCPM Gradio `/generate` 的 10 个位置参数，LocalDub 的取值：

| # | 参数 | LocalDub 值 | 说明 |
| --- | --- | --- | --- |
| 1 | `text` | 本段中文译文 | 要合成的内容 |
| 2 | `control_instruction` | `""` | 不用 Voice Design 描述 |
| 3 | `ref_wav` | 本段 vocals | 音色来源 |
| 4 | `use_prompt_text` | **`false`** | isolated 克隆；不传参考音转写 |
| 5 | `prompt_text_value` | `""`（被忽略） | 开启文本引导才生效 |
| 6 | `cfg_value` | **`3`**（`input.jsonc`；代码默认 2.0） | 越高越贴参考/引导，过高不自然 |
| 7 | `do_normalize` | `false` | 不做文本归一化 |
| 8 | `denoise` | `false` | 不降噪参考音 |
| 9 | `dit_steps` | `10`（硬编码） | 扩散步数 |
| 10 | `seed_value` | **`42`**（固定） | 全片同 seed，避免逐段音色漂移；`null` 则随机 |

配套策略：

- 失败重试 2 次（指数退避 + jitter）；仍失败的段标 error，不写静音占位；
- 合成结果 < 100ms 视为无效；
- `skip_existing` 复用旧 wav（比对参考音与输出 mtime），`regen_indices` 强制重合成指定段；
- 输出 `tts/wavs/NNNN.wav` + `tts/tts.json`（含 `tts_duration_ms`），供 `mix_audio` 对轴。

## 3. 我们复刻时改什么

- **参考音换成固定的一段**：我们不是给原视频配音，而是新讲解，所以要一个跨视频不变的「频道声音」，见 `packages/studio/assets/voice/README.md`（`fixed-ref.wav`，2.40s @48k / mono / PCM s16le，来自 vox-lab 的夏安安素材）；
- **同 seed=42 / cfg=3 / isolated 克隆**，与 LocalDub 保持一致；
- 句级合成，句子之间由时间轴决定间隔（LocalDub 的 `mix_audio` 是为了贴回原视频的字幕槽位，我们没有槽位，不需要变速）；
- 保存 `text hash + durationMs`，文案改一句只重合成那一句。

## 4. 停顿：LocalDub 其实不处理句内停顿

查了 `steps/mix_audio/mod.rs` 全流程，它只有三个动作，**没有一个会碰句内停顿**：

| 动作 | 代码 | 作用 |
| --- | --- | --- |
| 去尾静音 | `areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_duration=0.05,areverse` | 反转只留尾部，`docs/merge-audio-design.md` 原文写明「**不会误伤段内停顿**」 |
| 借间隙 | `advance` / `delay`，上限 `max_advance_ms` / `max_delay_ms` | 段落之间挪起点，和自己的前一句串起来 |
| 变速 | `rubberband=tempo=…`，`max_speed` 1.65 | 整段压缩到原字幕槽位 |

也就是说：**TTS 输出多长的逗号停顿，成片里就是多长。** LocalDub 不需要压停顿，因为它有原视频的字幕槽位当尺子，靠变速和借间隙对齐；我们没有槽位，所以它那套逻辑对我们是空的。

### 实测停顿长度

同一句话（`我们每天都在做乘法。输入两个数，答案立刻就出来了。`，cfg=3、seed=42、固定参考音，5.12s）：

| 位置 | 停顿 | 对应标点 |
| --- | --- | --- |
| 句内 | **0.24s** | 逗号 |
| 句间 | **0.44s** | 句号 |
| 尾部 | 0.22s | — |

另一句逗号/分号密集的（`从 2 到 4，指数加了 1；从 4 到 8，指数又加 1；从 8 到 16，还是如此。`）：句内停顿 **0.12–0.24s**，没有出现长空档。

结论：这个音色 + cfg=3 的逗号停顿在 0.12–0.25s，属于正常朗读节奏，**不需要裁剪**；一行里保留逗号完全可行。

### 仍然保留的兜底

`scripts/wav.ts` + `scripts/audio_fix.ts` 做两件事，只处理异常值：

1. **去首尾静音**，各留 0.05s（TTS 每次开头都有 0.15–0.25s 空白，逐句拼起来会显拖）；
2. **只压超长停顿**：句内静音 > `--max-pause`（默认 **0.6s**）才压到 0.6s。0.25s 的逗号、0.45s 的句号原样保留，不会把语气打平。

验证：往 `line01_fixed_cfg3.wav` 中间注入 1.5s 静音，工具报 `内停顿 1.94s → 0.60s（砍 1.34s）`，总长 6.62s → 4.99s。

## 5. 已知坑

- `use_prompt_text=true` 且 `prompt_text` 是英文原句时，中文译文会带出英文口音——LocalDub 因此明确关闭；
- 每个进程只生成一句会重复连接 Gradio；批量时复用同一个 `Client`；
- 云端排队可能 > 3 分钟，脚本必须可断点续传（按文件存在 + hash 跳过）。
