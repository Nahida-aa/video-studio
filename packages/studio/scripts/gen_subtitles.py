"""从 audio.json 生成字幕与音频独立时间轴（subtitles.ts / audio-track.ts）。
运行：python3 packages/studio/scripts/gen_subtitles.py
"""
import json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
audio = root / "public/audio/logarithm/part1/audio.json"
sub_out = root / "src/videos/logarithm/subtitles.ts"
audio_out = root / "src/videos/logarithm/audio-track.ts"
FPS = 30

d = json.loads(audio.read_text())
lines, clips, f = [], [], 0.0
chapter_starts = {}
for e in d["entries"]:
    start = round(f * FPS)
    if e["section"].split("-")[0].isdigit():
        num = int(e["section"].split("-")[0])
        chapter_starts.setdefault(num, start)
    end = round((f + e["durationSec"]) * FPS)
    f += e["durationSec"] + e["pauseAfterSec"]
    line_end = round(f * FPS)
    text = e["text"].replace("\\", "\\\\").replace('"', '\\"')
    lines.append(f'  {{ startFrame: {start}, endFrame: {line_end}, text: "{text}" }},')
    # 音频按实际时长排，不含行尾停顿；停顿由 startFrame 之间的空隙自然形成。
    clips.append(
        f'  {{ startFrame: {start}, durationInFrames: {end - start}, '
        f'src: staticFile("audio/logarithm/part1/{e["file"]}") }},'
    )

sub_out.write_text(
    "// 由 scripts/gen_subtitles.py 从 audio.json 生成（逐句时长 + 行尾停顿）。\n"
    "// 字幕是独立时间轴，不驱动画面。\n"
    'import type { CaptionLine } from "../../components/math/SubtitleBar";\n\n'
    "export const PART1_SUBTITLES: CaptionLine[] = [\n"
    + "\n".join(lines)
    + "\n];\n"
)
audio_out.write_text(
    "// 由 scripts/gen_subtitles.py 从 audio.json 生成。\n"
    "// 逐句 wav 独立排布，startFrame 含行尾停顿，音频与字幕共用同一时间轴。\n"
    'import { staticFile } from "remotion";\n\n'
    "export type AudioClip = { startFrame: number; durationInFrames: number; src: string };\n\n"
    "export const PART1_AUDIO_CLIPS: AudioClip[] = [\n"
    + "\n".join(clips)
    + "\n];\n\n"
    + "\n".join(
        f"export const CHAPTER{num:02d}_START_FRAME = {chapter_starts[num]};"
        for num in sorted(chapter_starts)
    )
    + "\n\n"
    + "\n".join(
        f"export const CHAPTER{num:02d}_DURATION_FRAMES = {chapter_starts.get(num + 1, round(f * FPS)) + 1 - chapter_starts[num]};"
        for num in sorted(chapter_starts)
    )
    + "\n"
)
print(f"wrote {len(lines)} subtitles + {len(clips)} audio clips; chapters={sorted(chapter_starts)}")
