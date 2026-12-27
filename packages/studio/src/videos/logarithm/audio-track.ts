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
  { startFrame: 2511, durationInFrames: 69, src: staticFile("audio/logarithm/part1/03-003.wav") },
  { startFrame: 2593, durationInFrames: 77, src: staticFile("audio/logarithm/part1/03-004.wav") },
  { startFrame: 2683, durationInFrames: 129, src: staticFile("audio/logarithm/part1/03-005.wav") },
  { startFrame: 2826, durationInFrames: 100, src: staticFile("audio/logarithm/part1/03-006.wav") },
  { startFrame: 2939, durationInFrames: 110, src: staticFile("audio/logarithm/part1/03-007.wav") },
  { startFrame: 3062, durationInFrames: 117, src: staticFile("audio/logarithm/part1/03-008.wav") },
  { startFrame: 3192, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3286, durationInFrames: 63, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3356, durationInFrames: 86, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3455, durationInFrames: 106, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3574, durationInFrames: 90, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3672, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3739, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3819, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3904, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4013, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4122, durationInFrames: 61, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4196, durationInFrames: 125, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4335, durationInFrames: 73, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4421, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4501, durationInFrames: 129, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4643, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4762, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4881, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5024, durationInFrames: 63, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5094, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5224, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5270, durationInFrames: 134, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5418, durationInFrames: 119, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5551, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5609, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5770, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5847, durationInFrames: 76, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5937, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6022, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6159, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6297, durationInFrames: 76, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6387, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6517, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6650, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6735, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6874, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7042, durationInFrames: 91, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7140, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7284, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7384, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7536, durationInFrames: 110, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7660, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7745, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7892, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8099, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8196, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8381, durationInFrames: 79, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8473, durationInFrames: 68, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8548, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8632, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8727, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8845, durationInFrames: 105, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8963, durationInFrames: 130, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9106, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9172, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9332, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9432, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9568, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9645, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9796, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9886, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10016, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10139, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10223, durationInFrames: 111, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10347, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10478, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10639, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10796, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10953, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11034, durationInFrames: 188, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11235, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11325, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11473, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11585, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11684, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11842, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11894, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 11983, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12074, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12159, durationInFrames: 120, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12292, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12451, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12586, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12695, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12848, durationInFrames: 78, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12940, durationInFrames: 86, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13040, durationInFrames: 138, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13185, durationInFrames: 111, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13309, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13447, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13508, durationInFrames: 69, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13590, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13698, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13753, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13811, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13916, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14089, durationInFrames: 64, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14166, durationInFrames: 134, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14313, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14410, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14503, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3192;
export const CHAPTER05_START_FRAME = 4335;
export const CHAPTER06_START_FRAME = 5418;
export const CHAPTER07_START_FRAME = 6297;
export const CHAPTER08_START_FRAME = 8099;
export const CHAPTER09_START_FRAME = 9332;
export const CHAPTER10_START_FRAME = 10347;
export const CHAPTER11_START_FRAME = 11585;
export const CHAPTER12_START_FRAME = 12586;
export const CHAPTER13_START_FRAME = 13447;
export const CHAPTER14_START_FRAME = 14410;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 886;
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
