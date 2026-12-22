"""从 audio.json 生成字幕独立时间轴 subtitles.ts。
运行：python3 packages/studio/scripts/gen_subtitles.py
"""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
audio = root / "public/audio/logarithm/part1/audio.json"
out = root / "src/videos/logarithm/subtitles.ts"
FPS = 30

d = json.loads(audio.read_text())
lines, f = [], 0.0
for e in d["entries"]:
    start = round(f * FPS)
    f += e["durationSec"] + e["pauseAfterSec"]
    end = round(f * FPS)
    text = e["text"].replace("\\", "\\\\").replace('"', '\\"')
    lines.append(f'  {{ startFrame: {start}, endFrame: {end}, text: "{text}" }},')

out.write_text(
    "// 由 scripts/gen_subtitles.py 从 audio.json 生成（逐句时长 + 行尾停顿）。\n"
    "// 字幕是独立时间轴，不驱动画面。\n"
    'import type { CaptionLine } from "../../components/math/SubtitleBar";\n\n'
    "export const PART1_SUBTITLES: CaptionLine[] = [\n"
    + "\n".join(lines)
    + "\n];\n"
)
print(f"wrote {len(lines)} lines -> {out}")
