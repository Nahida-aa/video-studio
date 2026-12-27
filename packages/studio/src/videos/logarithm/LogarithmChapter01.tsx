import React from "react";
import { AbsoluteFill } from "remotion";
import { SubtitleBar } from "../../components/math/SubtitleBar";
import { Chapter01Scene } from "./Chapter01Scene";
import { PART1_SUBTITLES } from "./subtitles";

/** 01 章：连续画面 + 独立字幕时间轴（字幕由 audio.json 驱动，不切画面）。 */
export const CHAPTER01_DURATION_FRAMES = 1098; // 01 章旁白 36.58s，略留尾部

export const LogarithmChapter01: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Chapter01Scene />
      <SubtitleBar lines={PART1_SUBTITLES} />
    </AbsoluteFill>
  );
};
