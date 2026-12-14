import React from "react";
import { Composition } from "remotion";
import {
  LOGARITHM_DURATION_FRAMES,
  LogarithmIntro,
} from "./videos/logarithm/LogarithmIntro";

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
    </>
  );
};
