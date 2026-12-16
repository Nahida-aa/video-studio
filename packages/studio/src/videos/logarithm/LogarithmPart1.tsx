import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { FPS, TIMED_BEATS, TOTAL_FRAMES } from "./beats";
import { BeatScene } from "./Part1Scenes";

export const PART1_DURATION_FRAMES = TOTAL_FRAMES;

/**
 * 文案 01–03 章的可看画面。
 * 时间轴由 beats 的 designSec 决定（Series.Sequence 的时长），
 * audio.json 的每段实测时长只挂在 beat.audioSec 上供核对，不驱动画面。
 */
export const LogarithmPart1: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Series>
        {TIMED_BEATS.map((beat) => {
          const durationInFrames = beat.endFrame - beat.startFrame;
          return (
            <Series.Sequence key={beat.id} durationInFrames={durationInFrames}>
              <BeatScene beat={beat} durationInFrames={durationInFrames} />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};

export { FPS };
