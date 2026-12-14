import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Series,
  useCurrentFrame,
} from "remotion";
import { CaptionLine, SubtitleBar } from "../../components/math/SubtitleBar";
import { FPS, LOGARITHM_SCENES, TOTAL_FRAMES } from "./script";
import { FlipCurveScene } from "./scenes/FlipCurveScene";
import { GapsScene } from "./scenes/GapsScene";
import { HookScene } from "./scenes/HookScene";
import { ModernAndEScene } from "./scenes/ModernAndEScene";
import { PowersTableScene } from "./scenes/PowersTableScene";
import { RulesScene } from "./scenes/RulesScene";
import { SlideRuleScene } from "./scenes/SlideRuleScene";

export const LOGARITHM_DURATION_FRAMES = TOTAL_FRAMES;

const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: HookScene,
  "powers-table": PowersTableScene,
  gaps: GapsScene,
  "flip-curve": FlipCurveScene,
  rules: RulesScene,
  "slide-rule": SlideRuleScene,
  "modern-and-e": ModernAndEScene,
};

const FADE_FRAMES = 8;

/** 场景之间做一个短淡入淡出，避免硬切。 */
const FadeScene: React.FC<{
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ durationInFrames, children }) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(
    interpolate(frame, [0, FADE_FRAMES], [0, 1], {
      extrapolateRight: "clamp",
    }),
    interpolate(
      frame,
      [durationInFrames - FADE_FRAMES, durationInFrames - 1],
      [1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    ),
  );
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

const CAPTIONS: CaptionLine[] = LOGARITHM_SCENES.map((s) => ({
  startFrame: s.startSec * FPS,
  endFrame: (s.startSec + s.durationSec) * FPS,
  text: s.caption,
}));

export const LogarithmIntro: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d12" }}>
      <Series>
        {LOGARITHM_SCENES.map((scene) => {
          const Comp = SCENE_COMPONENTS[scene.id];
          const durationInFrames = scene.durationSec * FPS;
          return (
            <Series.Sequence
              key={scene.id}
              durationInFrames={durationInFrames}
            >
              <FadeScene durationInFrames={durationInFrames}>
                <Comp />
              </FadeScene>
            </Series.Sequence>
          );
        })}
      </Series>
      <SubtitleBar lines={CAPTIONS} />
    </AbsoluteFill>
  );
};
