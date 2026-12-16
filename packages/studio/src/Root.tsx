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
    </>
  );
};
