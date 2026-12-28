import React from "react";
import { AbsoluteFill, Audio, Sequence } from "remotion";
import { SubtitleBar } from "../../components/math/SubtitleBar";
import {
  CHAPTER04_DURATION_FRAMES,
  CHAPTER04_START_FRAME,
  CHAPTER05_START_FRAME,
  PART1_AUDIO_CLIPS,
} from "./audio-track";
import { Chapter04Scene } from "./Chapter04Scene";
import { PART1_SUBTITLES } from "./subtitles";

export { CHAPTER04_DURATION_FRAMES };

/** 04 章：连续画面 + 独立字幕/音频时间轴（均由 audio.json 驱动，不切画面）。 */
export const LogarithmChapter04: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Chapter04Scene />
      {PART1_AUDIO_CLIPS.filter(
        (c) => c.startFrame >= CHAPTER04_START_FRAME && c.startFrame < CHAPTER05_START_FRAME,
      ).map((clip) => (
        <Sequence
          key={clip.src}
          from={clip.startFrame - CHAPTER04_START_FRAME}
          durationInFrames={clip.durationInFrames}
        >
          <Audio src={clip.src} />
        </Sequence>
      ))}
      <SubtitleBar
        lines={PART1_SUBTITLES.filter(
          (l) => l.startFrame >= CHAPTER04_START_FRAME && l.startFrame < CHAPTER05_START_FRAME,
        ).map((l) => ({
          ...l,
          startFrame: l.startFrame - CHAPTER04_START_FRAME,
          endFrame: l.endFrame - CHAPTER04_START_FRAME,
        }))}
      />
    </AbsoluteFill>
  );
};
