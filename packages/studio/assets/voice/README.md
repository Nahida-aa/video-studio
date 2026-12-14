# 固定参考音（voice）

所有讲解视频共用同一个音色：**不能因为换一期视频就换一个声音。**

## 当前固定声音

| 项 | 值 |
| --- | --- |
| 文件 | `fixed-ref.wav`（不入库，见 `.gitignore`） |
| 来源 | `/home/aa/repos/env_ls/LocalDub/assets/media/娘带着我们爬了七座山才到.wav` |
| sha256 | `38b348568e4247a9f4f6e1b31934d77f8dddc89993c99a856eba4fe5f6ad034c` |
| 规格 | 3.25s / 44100Hz / 双声道 / PCM f32 |
| 内容 | 一句完整中文口播（参考音转录不参与克隆，见 `docs/rendering/tts-localdub.md`） |

重建命令：

```bash
cp /home/aa/repos/env_ls/LocalDub/assets/media/娘带着我们爬了七座山才到.wav \
  packages/studio/assets/voice/fixed-ref.wav
```

## 使用约定

- 合成参数固定为 LocalDub 的 cloud 配置：`cfg=3`、`seed=42`、`use_prompt_text=false`、`dit_steps=10`；
- **不要**用每期视频自己的素材做参考音（那是给原视频配音的做法）；新系列 / 新主持人才换参考音，并在本文件更新 sha256；
- 换声音时必须重合成所有句子，不能新旧混用；
- 参考音是 3.25s，短于 LocalDub 的 `ref_audio_x2` 阈值 2.5s 之上，所以不需要拼两遍。
