import React from "react";
import { AbsoluteFill, Audio, Sequence } from "remotion";
import { SubtitleBar } from "../../components/math/SubtitleBar";
import {
  CHAPTER06_DURATION_FRAMES,
  CHAPTER06_START_FRAME,
  CHAPTER07_START_FRAME,
  PART1_AUDIO_CLIPS,
} from "./audio-track";
import { Chapter06Scene } from "./Chapter06Scene";
import { PART1_SUBTITLES } from "./subtitles";

export { CHAPTER06_DURATION_FRAMES };

/** 06 章：连续画面 + 独立字幕/音频时间轴（均由 audio.json 驱动，不切画面）。 */
export const LogarithmChapter06: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Chapter06Scene />
      {PART1_AUDIO_CLIPS.filter(
        (c) => c.startFrame >= CHAPTER06_START_FRAME && c.startFrame < CHAPTER07_START_FRAME,
      ).map((clip) => (
        <Sequence
          key={clip.src}
          from={clip.startFrame - CHAPTER06_START_FRAME}
          durationInFrames={clip.durationInFrames}
        >
          <Audio src={clip.src} />
        </Sequence>
      ))}
      <SubtitleBar
        lines={PART1_SUBTITLES.filter(
          (l) => l.startFrame >= CHAPTER06_START_FRAME && l.startFrame < CHAPTER07_START_FRAME,
        ).map((l) => ({
          ...l,
          startFrame: l.startFrame - CHAPTER06_START_FRAME,
          endFrame: l.endFrame - CHAPTER06_START_FRAME,
        }))}
      />
    </AbsoluteFill>
  );
};
