import React from "react";
import { AbsoluteFill, Audio, Sequence } from "remotion";
import { SubtitleBar } from "../../components/math/SubtitleBar";
import {
  CHAPTER02_DURATION_FRAMES,
  CHAPTER02_START_FRAME,
  CHAPTER03_START_FRAME,
  PART1_AUDIO_CLIPS,
} from "./audio-track";
import { Chapter02Scene } from "./Chapter02Scene";
import { PART1_SUBTITLES } from "./subtitles";

export { CHAPTER02_DURATION_FRAMES };

/** 02 章：连续画面 + 独立字幕/音频时间轴（均由 audio.json 驱动，不切画面）。 */
export const LogarithmChapter02: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Chapter02Scene />
      {PART1_AUDIO_CLIPS.filter(
        (c) => c.startFrame >= CHAPTER02_START_FRAME && c.startFrame < CHAPTER03_START_FRAME,
      ).map((clip) => (
        <Sequence
          key={clip.src}
          from={clip.startFrame - CHAPTER02_START_FRAME}
          durationInFrames={clip.durationInFrames}
        >
          <Audio src={clip.src} />
        </Sequence>
      ))}
      <SubtitleBar
        lines={PART1_SUBTITLES.filter(
          (l) => l.startFrame >= CHAPTER02_START_FRAME && l.startFrame < CHAPTER03_START_FRAME,
        ).map((l) => ({
          ...l,
          startFrame: l.startFrame - CHAPTER02_START_FRAME,
          endFrame: l.endFrame - CHAPTER02_START_FRAME,
        }))}
      />
    </AbsoluteFill>
  );
};
