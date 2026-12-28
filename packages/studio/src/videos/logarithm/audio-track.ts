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
  { startFrame: 3209, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3304, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3373, durationInFrames: 86, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3472, durationInFrames: 106, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3591, durationInFrames: 91, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3689, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3756, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3836, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3922, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4030, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4139, durationInFrames: 61, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4213, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4352, durationInFrames: 73, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4438, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4518, durationInFrames: 129, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4660, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4779, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4898, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5041, durationInFrames: 63, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5111, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5241, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5287, durationInFrames: 135, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5435, durationInFrames: 119, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5568, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5626, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5787, durationInFrames: 64, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5864, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5954, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6039, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6176, durationInFrames: 125, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6314, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6404, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6534, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6667, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6752, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6892, durationInFrames: 154, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7060, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7157, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7301, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7401, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7553, durationInFrames: 111, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7677, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7762, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7909, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8116, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8213, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8398, durationInFrames: 79, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8490, durationInFrames: 68, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8565, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8650, durationInFrames: 81, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8744, durationInFrames: 111, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8862, durationInFrames: 105, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8980, durationInFrames: 130, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9123, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9189, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9349, durationInFrames: 87, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9449, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9585, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9662, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9814, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9903, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10033, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10156, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10240, durationInFrames: 111, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10364, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10495, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10656, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10814, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10970, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11051, durationInFrames: 188, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11252, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11342, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11490, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11602, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11701, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11859, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11911, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12000, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12091, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12176, durationInFrames: 120, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12309, durationInFrames: 146, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12468, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12603, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12712, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12865, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12957, durationInFrames: 86, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13057, durationInFrames: 138, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13202, durationInFrames: 111, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13326, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13464, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13525, durationInFrames: 69, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13607, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13715, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13770, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13828, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13933, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14107, durationInFrames: 63, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14183, durationInFrames: 134, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14330, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14427, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14520, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3209;
export const CHAPTER05_START_FRAME = 4352;
export const CHAPTER06_START_FRAME = 5435;
export const CHAPTER07_START_FRAME = 6314;
export const CHAPTER08_START_FRAME = 8116;
export const CHAPTER09_START_FRAME = 9349;
export const CHAPTER10_START_FRAME = 10364;
export const CHAPTER11_START_FRAME = 11602;
export const CHAPTER12_START_FRAME = 12603;
export const CHAPTER13_START_FRAME = 13464;
export const CHAPTER14_START_FRAME = 14427;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 903;
export const CHAPTER04_DURATION_FRAMES = 1144;
export const CHAPTER05_DURATION_FRAMES = 1084;
export const CHAPTER06_DURATION_FRAMES = 880;
export const CHAPTER07_DURATION_FRAMES = 1803;
export const CHAPTER08_DURATION_FRAMES = 1234;
export const CHAPTER09_DURATION_FRAMES = 1016;
export const CHAPTER10_DURATION_FRAMES = 1239;
export const CHAPTER11_DURATION_FRAMES = 1002;
export const CHAPTER12_DURATION_FRAMES = 862;
export const CHAPTER13_DURATION_FRAMES = 964;
export const CHAPTER14_DURATION_FRAMES = 164;
