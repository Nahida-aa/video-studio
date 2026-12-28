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
  { startFrame: 3703, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3784, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3864, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3949, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 4058, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4167, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4240, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4379, durationInFrames: 74, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4466, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4545, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4688, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4807, durationInFrames: 105, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4926, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5069, durationInFrames: 62, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5139, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5269, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5315, durationInFrames: 134, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5462, durationInFrames: 120, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5595, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5653, durationInFrames: 149, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5815, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5891, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5981, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6067, durationInFrames: 123, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6204, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6341, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6431, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6562, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6695, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6780, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6919, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7087, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7185, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7329, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7428, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7581, durationInFrames: 110, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7704, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7789, durationInFrames: 135, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7937, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8144, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8241, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8426, durationInFrames: 79, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8518, durationInFrames: 67, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8593, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8677, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8772, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8889, durationInFrames: 106, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 9008, durationInFrames: 130, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9151, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9217, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9377, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9476, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9613, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9690, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9841, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9931, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10061, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10184, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10268, durationInFrames: 110, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10391, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10523, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10684, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10841, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10997, durationInFrames: 69, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11079, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11279, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11369, durationInFrames: 136, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11518, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11629, durationInFrames: 87, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11729, durationInFrames: 144, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11887, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11939, durationInFrames: 81, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12028, durationInFrames: 83, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12118, durationInFrames: 73, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12204, durationInFrames: 119, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12337, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12495, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12631, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12740, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12892, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12984, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13084, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13230, durationInFrames: 110, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13354, durationInFrames: 124, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13492, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13552, durationInFrames: 70, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13635, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13743, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13798, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13856, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13961, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14134, durationInFrames: 64, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14211, durationInFrames: 133, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14358, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14455, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14548, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3318;
export const CHAPTER05_START_FRAME = 4379;
export const CHAPTER06_START_FRAME = 5462;
export const CHAPTER07_START_FRAME = 6341;
export const CHAPTER08_START_FRAME = 8144;
export const CHAPTER09_START_FRAME = 9377;
export const CHAPTER10_START_FRAME = 10391;
export const CHAPTER11_START_FRAME = 11629;
export const CHAPTER12_START_FRAME = 12631;
export const CHAPTER13_START_FRAME = 13492;
export const CHAPTER14_START_FRAME = 14455;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 1012;
export const CHAPTER04_DURATION_FRAMES = 1062;
export const CHAPTER05_DURATION_FRAMES = 1084;
export const CHAPTER06_DURATION_FRAMES = 880;
export const CHAPTER07_DURATION_FRAMES = 1804;
export const CHAPTER08_DURATION_FRAMES = 1234;
export const CHAPTER09_DURATION_FRAMES = 1015;
export const CHAPTER10_DURATION_FRAMES = 1239;
export const CHAPTER11_DURATION_FRAMES = 1003;
export const CHAPTER12_DURATION_FRAMES = 862;
export const CHAPTER13_DURATION_FRAMES = 964;
export const CHAPTER14_DURATION_FRAMES = 164;
