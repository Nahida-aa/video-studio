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
  { startFrame: 3074, durationInFrames: 122, src: staticFile("audio/logarithm/part1/03-009.wav") },
  { startFrame: 3209, durationInFrames: 96, src: staticFile("audio/logarithm/part1/03-010.wav") },
  { startFrame: 3318, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3387, durationInFrames: 87, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3487, durationInFrames: 105, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3605, durationInFrames: 91, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3703, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3770, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3850, durationInFrames: 79, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3936, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 4045, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4154, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4227, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4366, durationInFrames: 74, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4453, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4532, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4675, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4794, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4912, durationInFrames: 131, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5056, durationInFrames: 62, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5125, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5256, durationInFrames: 38, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5302, durationInFrames: 134, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5449, durationInFrames: 120, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5582, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5640, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5802, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5878, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5968, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6053, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6190, durationInFrames: 125, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6328, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6418, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6548, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6682, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6767, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6906, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7074, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7171, durationInFrames: 132, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7316, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7415, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7567, durationInFrames: 111, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7691, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7776, durationInFrames: 135, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7924, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8131, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8228, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8413, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8505, durationInFrames: 67, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8579, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8664, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8759, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8876, durationInFrames: 106, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8995, durationInFrames: 129, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9138, durationInFrames: 52, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9204, durationInFrames: 146, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9364, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9463, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9599, durationInFrames: 65, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9677, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9828, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9918, durationInFrames: 122, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10048, durationInFrames: 115, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10171, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10255, durationInFrames: 110, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10378, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10509, durationInFrames: 149, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10671, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10828, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10984, durationInFrames: 69, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11066, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11266, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11356, durationInFrames: 136, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11505, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11616, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11716, durationInFrames: 144, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11873, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11926, durationInFrames: 81, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12014, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12105, durationInFrames: 73, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12191, durationInFrames: 119, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12323, durationInFrames: 146, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12482, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12617, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12727, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12879, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12971, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13071, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13217, durationInFrames: 110, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13340, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13478, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13539, durationInFrames: 70, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13622, durationInFrames: 100, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13729, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13785, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13843, durationInFrames: 91, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13948, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14121, durationInFrames: 64, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14198, durationInFrames: 133, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14344, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14442, durationInFrames: 85, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14535, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3318;
export const CHAPTER05_START_FRAME = 4366;
export const CHAPTER06_START_FRAME = 5449;
export const CHAPTER07_START_FRAME = 6328;
export const CHAPTER08_START_FRAME = 8131;
export const CHAPTER09_START_FRAME = 9364;
export const CHAPTER10_START_FRAME = 10378;
export const CHAPTER11_START_FRAME = 11616;
export const CHAPTER12_START_FRAME = 12617;
export const CHAPTER13_START_FRAME = 13478;
export const CHAPTER14_START_FRAME = 14442;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 1012;
export const CHAPTER04_DURATION_FRAMES = 1049;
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
