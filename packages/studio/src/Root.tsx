import React from "react";
import { Composition } from "remotion";
import {
  LOGARITHM_DURATION_FRAMES,
  LogarithmIntro,
} from "./videos/logarithm/LogarithmIntro";
import {
  PART1_DURATION_FRAMES,
  LogarithmPart1,
} from "./videos/logarithm/LogarithmPart1";
import {
  CHAPTER01_DURATION_FRAMES,
  LogarithmChapter01,
} from "./videos/logarithm/LogarithmChapter01";
import {
  CHAPTER02_DURATION_FRAMES,
  LogarithmChapter02,
} from "./videos/logarithm/LogarithmChapter02";
import {
  CHAPTER03_DURATION_FRAMES,
  LogarithmChapter03,
} from "./videos/logarithm/LogarithmChapter03";
import {
  CHAPTER04_DURATION_FRAMES,
  LogarithmChapter04,
} from "./videos/logarithm/LogarithmChapter04";
import {
  CHAPTER05_DURATION_FRAMES,
  LogarithmChapter05,
} from "./videos/logarithm/LogarithmChapter05";
import {
  CHAPTER06_DURATION_FRAMES,
  LogarithmChapter06,
} from "./videos/logarithm/LogarithmChapter06";
import {
  TYPING_COMPARE_DURATION,
  TypingCompare,
} from "./videos/logarithm/TypingCompare";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LogarithmIntro"
        component={LogarithmIntro}
        durationInFrames={LOGARITHM_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmPart1"
        component={LogarithmPart1}
        durationInFrames={PART1_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter01"
        component={LogarithmChapter01}
        durationInFrames={CHAPTER01_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter02"
        component={LogarithmChapter02}
        durationInFrames={CHAPTER02_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter03"
        component={LogarithmChapter03}
        durationInFrames={CHAPTER03_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter04"
        component={LogarithmChapter04}
        durationInFrames={CHAPTER04_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter05"
        component={LogarithmChapter05}
        durationInFrames={CHAPTER05_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="LogarithmChapter06"
        component={LogarithmChapter06}
        durationInFrames={CHAPTER06_DURATION_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TypingCompare"
        component={TypingCompare}
        durationInFrames={TYPING_COMPARE_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
