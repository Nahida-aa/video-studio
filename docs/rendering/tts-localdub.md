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

- **参考音换成固定的一段**：我们不是给原视频配音，而是新讲解，所以从原视频 `vocals` 里截一段干净人声（`assets/voice/eigen-narrator.wav`，3.0s–15.75s，12.75s @48k 单声道），全片复用；
- **同 seed=42 / cfg=3 / isolated 克隆**，与 LocalDub 保持一致，方便比较；
- 句级合成，句子之间后续用固定静音拼接（LocalDub 的 `mix_audio` 才处理拉伸/提前，我们不需要压时长）；
- 保存 `text hash + durationMs`，文案改一句只重合成那一句。

## 4. 已知坑

- `use_prompt_text=true` 且 `prompt_text` 是英文原句时，中文译文会带出英文口音——LocalDub 因此明确关闭；
- 每个进程只生成一句会重复连接 Gradio；批量时复用同一个 `Client`；
- 云端排队可能 > 3 分钟，脚本必须可断点续传（按文件存在 + hash 跳过）。
