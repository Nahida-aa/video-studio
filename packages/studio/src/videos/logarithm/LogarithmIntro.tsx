import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { SubtitleBar, CaptionLine } from "../../components/math/SubtitleBar";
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

const CAPTIONS: CaptionLine[] = LOGARITHM_SCENES.map((s) => ({
  startFrame: s.startSec * FPS,
  endFrame: (s.startSec + s.durationSec) * FPS,
  text: `${s.title} — ${s.summary}`,
}));

export const LogarithmIntro: React.FC = () => {
  return (
    <AbsoluteFill>
      <Series>
        {LOGARITHM_SCENES.map((scene) => {
          const Comp = SCENE_COMPONENTS[scene.id];
          return (
            <Series.Sequence
              key={scene.id}
              durationInFrames={scene.durationSec * FPS}
            >
              <Comp />
            </Series.Sequence>
          );
        })}
      </Series>
      <SubtitleBar lines={CAPTIONS} />
    </AbsoluteFill>
  );
};
