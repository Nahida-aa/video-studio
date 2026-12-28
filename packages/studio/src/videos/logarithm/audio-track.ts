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
  { startFrame: 3487, durationInFrames: 94, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3594, durationInFrames: 91, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3692, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3772, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3852, durationInFrames: 79, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3938, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 4047, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4156, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4229, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4368, durationInFrames: 73, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4455, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4534, durationInFrames: 129, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4677, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4795, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4914, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5058, durationInFrames: 62, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5127, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5257, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5303, durationInFrames: 135, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5451, durationInFrames: 120, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5584, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5642, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5803, durationInFrames: 64, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5880, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5970, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6055, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6192, durationInFrames: 125, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6330, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6420, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6550, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6683, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6769, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6908, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7076, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7173, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7318, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7417, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7569, durationInFrames: 111, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7693, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7778, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7926, durationInFrames: 193, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8133, durationInFrames: 83, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8230, durationInFrames: 171, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8415, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8506, durationInFrames: 68, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8581, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8666, durationInFrames: 81, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8761, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8878, durationInFrames: 106, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8997, durationInFrames: 129, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9140, durationInFrames: 52, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9205, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9365, durationInFrames: 87, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9465, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9601, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9679, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9830, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9920, durationInFrames: 122, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10049, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10172, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10256, durationInFrames: 111, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10380, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10511, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10672, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10830, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10986, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11068, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11268, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11358, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11506, durationInFrames: 99, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11618, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11717, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11875, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11927, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12016, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12107, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12193, durationInFrames: 119, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12325, durationInFrames: 146, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12484, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12619, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12728, durationInFrames: 140, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12881, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12973, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13073, durationInFrames: 138, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13219, durationInFrames: 110, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13342, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13480, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13541, durationInFrames: 69, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13624, durationInFrames: 100, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13731, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13786, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13845, durationInFrames: 91, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13949, durationInFrames: 161, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14123, durationInFrames: 63, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14200, durationInFrames: 133, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14346, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14443, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14536, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3318;
export const CHAPTER05_START_FRAME = 4368;
export const CHAPTER06_START_FRAME = 5451;
export const CHAPTER07_START_FRAME = 6330;
export const CHAPTER08_START_FRAME = 8133;
export const CHAPTER09_START_FRAME = 9365;
export const CHAPTER10_START_FRAME = 10380;
export const CHAPTER11_START_FRAME = 11618;
export const CHAPTER12_START_FRAME = 12619;
export const CHAPTER13_START_FRAME = 13480;
export const CHAPTER14_START_FRAME = 14443;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 1012;
export const CHAPTER04_DURATION_FRAMES = 1051;
export const CHAPTER05_DURATION_FRAMES = 1084;
export const CHAPTER06_DURATION_FRAMES = 880;
export const CHAPTER07_DURATION_FRAMES = 1804;
export const CHAPTER08_DURATION_FRAMES = 1233;
export const CHAPTER09_DURATION_FRAMES = 1016;
export const CHAPTER10_DURATION_FRAMES = 1239;
export const CHAPTER11_DURATION_FRAMES = 1002;
export const CHAPTER12_DURATION_FRAMES = 862;
export const CHAPTER13_DURATION_FRAMES = 964;
export const CHAPTER14_DURATION_FRAMES = 165;
