import React from "react";
import { AbsoluteFill, Audio, Sequence } from "remotion";
import { SubtitleBar } from "../../components/math/SubtitleBar";
import { CHAPTER01_DURATION_FRAMES, PART1_AUDIO_CLIPS } from "./audio-track";
import { Chapter01Scene } from "./Chapter01Scene";
import { PART1_SUBTITLES } from "./subtitles";

export { CHAPTER01_DURATION_FRAMES };

/** 01 章：连续画面 + 独立字幕/音频时间轴（均由 audio.json 驱动，不切画面）。 */
export const LogarithmChapter01: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Chapter01Scene />
      {PART1_AUDIO_CLIPS.filter((c) => c.startFrame < CHAPTER01_DURATION_FRAMES).map((clip) => (
        <Sequence key={clip.src} from={clip.startFrame} durationInFrames={clip.durationInFrames}>
          <Audio src={clip.src} />
        </Sequence>
      ))}
      <SubtitleBar lines={PART1_SUBTITLES} />
    </AbsoluteFill>
  );
};
