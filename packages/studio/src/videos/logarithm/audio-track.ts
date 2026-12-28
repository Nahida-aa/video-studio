// 由 scripts/gen_subtitles.py 从 audio.json 生成。
// 逐句 wav 独立排布，startFrame 含行尾停顿，音频与字幕共用同一时间轴。
import { staticFile } from "remotion";

export type AudioClip = { startFrame: number; durationInFrames: number; src: string };

export const PART1_AUDIO_CLIPS: AudioClip[] = [
  { startFrame: 0, durationInFrames: 48, src: staticFile("audio/logarithm/part1/01-001.wav") },
  { startFrame: 61, durationInFrames: 93, src: staticFile("audio/logarithm/part1/01-002.wav") },
  { startFrame: 168, durationInFrames: 172, src: staticFile("audio/logarithm/part1/01-003.wav") },
  { startFrame: 353, durationInFrames: 104, src: staticFile("audio/logarithm/part1/01-004.wav") },
  { startFrame: 470, durationInFrames: 101, src: staticFile("audio/logarithm/part1/01-005.wav") },
  { startFrame: 578, durationInFrames: 153, src: staticFile("audio/logarithm/part1/01-006.wav") },
  { startFrame: 745, durationInFrames: 182, src: staticFile("audio/logarithm/part1/01-007.wav") },
  { startFrame: 940, durationInFrames: 91, src: staticFile("audio/logarithm/part1/01-008.wav") },
  { startFrame: 1044, durationInFrames: 38, src: staticFile("audio/logarithm/part1/01-009.wav") },
  { startFrame: 1095, durationInFrames: 115, src: staticFile("audio/logarithm/part1/02-001.wav") },
  { startFrame: 1223, durationInFrames: 39, src: staticFile("audio/logarithm/part1/02-002.wav") },
  { startFrame: 1275, durationInFrames: 178, src: staticFile("audio/logarithm/part1/02-003.wav") },
  { startFrame: 1460, durationInFrames: 62, src: staticFile("audio/logarithm/part1/02-004.wav") },
  { startFrame: 1535, durationInFrames: 53, src: staticFile("audio/logarithm/part1/02-005.wav") },
  { startFrame: 1601, durationInFrames: 144, src: staticFile("audio/logarithm/part1/02-006.wav") },
  { startFrame: 1758, durationInFrames: 89, src: staticFile("audio/logarithm/part1/02-007.wav") },
  { startFrame: 1860, durationInFrames: 93, src: staticFile("audio/logarithm/part1/02-008.wav") },
  { startFrame: 1966, durationInFrames: 139, src: staticFile("audio/logarithm/part1/02-009.wav") },
  { startFrame: 2118, durationInFrames: 176, src: staticFile("audio/logarithm/part1/02-010.wav") },
  { startFrame: 2307, durationInFrames: 106, src: staticFile("audio/logarithm/part1/03-001.wav") },
  { startFrame: 2426, durationInFrames: 72, src: staticFile("audio/logarithm/part1/03-002.wav") },
  { startFrame: 2511, durationInFrames: 54, src: staticFile("audio/logarithm/part1/03-003.wav") },
  { startFrame: 2578, durationInFrames: 77, src: staticFile("audio/logarithm/part1/03-004.wav") },
  { startFrame: 2668, durationInFrames: 70, src: staticFile("audio/logarithm/part1/03-005.wav") },
  { startFrame: 2745, durationInFrames: 72, src: staticFile("audio/logarithm/part1/03-006.wav") },
  { startFrame: 2830, durationInFrames: 102, src: staticFile("audio/logarithm/part1/03-007.wav") },
  { startFrame: 2945, durationInFrames: 115, src: staticFile("audio/logarithm/part1/03-008.wav") },
  { startFrame: 3074, durationInFrames: 117, src: staticFile("audio/logarithm/part1/03-009.wav") },
  { startFrame: 3204, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3298, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3367, durationInFrames: 87, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3467, durationInFrames: 105, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3585, durationInFrames: 91, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3683, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3750, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3830, durationInFrames: 79, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3916, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4025, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4134, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4207, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4346, durationInFrames: 74, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4433, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4512, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4655, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4774, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4892, durationInFrames: 131, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5036, durationInFrames: 62, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5105, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5236, durationInFrames: 38, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5281, durationInFrames: 135, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5429, durationInFrames: 120, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5562, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5620, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5782, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5858, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5948, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6033, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6170, durationInFrames: 125, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6308, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6398, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6528, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6661, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6747, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6886, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7054, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7151, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7296, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7395, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7547, durationInFrames: 111, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7671, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7756, durationInFrames: 135, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7904, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8111, durationInFrames: 83, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8208, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8393, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8485, durationInFrames: 67, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8559, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8644, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8739, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8856, durationInFrames: 106, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8975, durationInFrames: 129, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9118, durationInFrames: 52, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9184, durationInFrames: 146, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9344, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9443, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9579, durationInFrames: 65, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9657, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9808, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9898, durationInFrames: 122, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10028, durationInFrames: 115, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10150, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10235, durationInFrames: 110, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10358, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10489, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10651, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10808, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10964, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11046, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11246, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11336, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11485, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11596, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11696, durationInFrames: 144, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11853, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11906, durationInFrames: 81, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 11994, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12085, durationInFrames: 73, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12171, durationInFrames: 119, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12303, durationInFrames: 146, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12462, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12597, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12706, durationInFrames: 140, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12859, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12951, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13051, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13197, durationInFrames: 110, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13320, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13458, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13519, durationInFrames: 69, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13602, durationInFrames: 100, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13709, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13765, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13823, durationInFrames: 91, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13927, durationInFrames: 161, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14101, durationInFrames: 63, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14178, durationInFrames: 133, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14324, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14422, durationInFrames: 85, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14515, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3204;
export const CHAPTER05_START_FRAME = 4346;
export const CHAPTER06_START_FRAME = 5429;
export const CHAPTER07_START_FRAME = 6308;
export const CHAPTER08_START_FRAME = 8111;
export const CHAPTER09_START_FRAME = 9344;
export const CHAPTER10_START_FRAME = 10358;
export const CHAPTER11_START_FRAME = 11596;
export const CHAPTER12_START_FRAME = 12597;
export const CHAPTER13_START_FRAME = 13458;
export const CHAPTER14_START_FRAME = 14422;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 898;
export const CHAPTER04_DURATION_FRAMES = 1143;
export const CHAPTER05_DURATION_FRAMES = 1084;
export const CHAPTER06_DURATION_FRAMES = 880;
export const CHAPTER07_DURATION_FRAMES = 1804;
export const CHAPTER08_DURATION_FRAMES = 1234;
export const CHAPTER09_DURATION_FRAMES = 1015;
export const CHAPTER10_DURATION_FRAMES = 1239;
export const CHAPTER11_DURATION_FRAMES = 1002;
export const CHAPTER12_DURATION_FRAMES = 862;
export const CHAPTER13_DURATION_FRAMES = 965;
export const CHAPTER14_DURATION_FRAMES = 164;
