# 固定参考音（voice）

所有讲解视频共用同一个音色：**不能因为换一期视频就换一个声音。**

## 当前固定声音

| 项 | 值 |
| --- | --- |
| 文件 | `fixed-ref.wav`（不入库，见 `.gitignore`） |
| 来源 | `/home/aa/repos/ai_ls/vox-lab/data/voice/夏安安_zh_female/这个纸箱还可以接着用.wav`（见同目录 `metadata.json` 推荐） |
| 处理 | 仅降电平到 -1 dBFS（`volume=0.89`）以消除原样本 2 个满幅采样点；内容/采样率/声道不变 |
| sha256 | `47d0a0ab2dad1b3aa3d837ac74ca0e325dbd98c5b2f894d8f770d5b3cd948f09` |
| 规格 | 2.40s / 48000Hz / 单声道 / PCM s16le |
| 内容 | 一句完整、语调平稳的中性中文口播（参考音转录不参与克隆，见 `docs/rendering/tts-localdub.md`） |

重建命令：

```bash
ffmpeg -y -i /home/aa/repos/ai_ls/vox-lab/data/voice/夏安安_zh_female/这个纸箱还可以接着用.wav \
  -af volume=0.89 -c:a pcm_s16le -ar 48000 -ac 1 \
  packages/studio/assets/voice/fixed-ref.wav
```

## 使用约定

- 合成走 vox-lab 的 `voice-clone-cli`（`/home/aa/repos/ai_ls/vox-lab/packages/tools/voice-clone-cli`），
  参数固定为 `cfg=3`、`seed=42`、`dit_steps=10`、voice-control 模式（不传转写，只定音色）；
  CLI 要求参考音为 16-bit PCM WAV，`fixed-ref.wav` 已满足且无校验警告；
- **不要**用每期视频自己的素材做参考音（那是给原视频配音的做法）；新系列 / 新主持人才换参考音，并在本文件更新 sha256；
- 换声音时必须重合成所有句子（`just studio-tts ... --force`），并重跑 `scripts/gen_subtitles.py` 与舞台时间轴对齐，不能新旧混用；
