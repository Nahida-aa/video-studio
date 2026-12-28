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
  { startFrame: 2683, durationInFrames: 69, src: staticFile("audio/logarithm/part1/03-005.wav") },
  { startFrame: 2759, durationInFrames: 72, src: staticFile("audio/logarithm/part1/03-006.wav") },
  { startFrame: 2845, durationInFrames: 100, src: staticFile("audio/logarithm/part1/03-007.wav") },
  { startFrame: 2958, durationInFrames: 110, src: staticFile("audio/logarithm/part1/03-008.wav") },
  { startFrame: 3081, durationInFrames: 117, src: staticFile("audio/logarithm/part1/03-009.wav") },
  { startFrame: 3211, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3305, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3375, durationInFrames: 86, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3474, durationInFrames: 106, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3593, durationInFrames: 90, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3691, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3758, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3838, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3923, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4032, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4141, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4215, durationInFrames: 125, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4354, durationInFrames: 73, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4440, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4519, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4662, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4781, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4900, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5043, durationInFrames: 63, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5113, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5243, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5289, durationInFrames: 134, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5437, durationInFrames: 119, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5569, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5628, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5789, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5866, durationInFrames: 76, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5956, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6041, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6178, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6316, durationInFrames: 76, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6406, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6536, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6669, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6754, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6893, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7061, durationInFrames: 91, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7159, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7303, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7402, durationInFrames: 140, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7555, durationInFrames: 110, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7678, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7764, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7911, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8118, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8215, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8400, durationInFrames: 79, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8492, durationInFrames: 68, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8567, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8651, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8746, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8864, durationInFrames: 105, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8982, durationInFrames: 130, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9125, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9191, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9351, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9451, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9587, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9664, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9815, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9905, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10035, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10158, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10242, durationInFrames: 110, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10366, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10497, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10658, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10815, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10972, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11053, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11254, durationInFrames: 76, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11344, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11492, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11603, durationInFrames: 87, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11703, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11861, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11913, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12002, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12093, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12178, durationInFrames: 120, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12311, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12470, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12605, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12714, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12866, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12958, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13058, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13204, durationInFrames: 111, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13328, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13466, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13526, durationInFrames: 70, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13609, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13717, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13772, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13830, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13935, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14108, durationInFrames: 64, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14185, durationInFrames: 134, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14332, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14429, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14522, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3211;
export const CHAPTER05_START_FRAME = 4354;
export const CHAPTER06_START_FRAME = 5437;
export const CHAPTER07_START_FRAME = 6316;
export const CHAPTER08_START_FRAME = 8118;
export const CHAPTER09_START_FRAME = 9351;
export const CHAPTER10_START_FRAME = 10366;
export const CHAPTER11_START_FRAME = 11603;
export const CHAPTER12_START_FRAME = 12605;
export const CHAPTER13_START_FRAME = 13466;
export const CHAPTER14_START_FRAME = 14429;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 905;
export const CHAPTER04_DURATION_FRAMES = 1144;
export const CHAPTER05_DURATION_FRAMES = 1084;
export const CHAPTER06_DURATION_FRAMES = 880;
export const CHAPTER07_DURATION_FRAMES = 1803;
export const CHAPTER08_DURATION_FRAMES = 1234;
export const CHAPTER09_DURATION_FRAMES = 1016;
export const CHAPTER10_DURATION_FRAMES = 1238;
export const CHAPTER11_DURATION_FRAMES = 1003;
export const CHAPTER12_DURATION_FRAMES = 862;
export const CHAPTER13_DURATION_FRAMES = 964;
export const CHAPTER14_DURATION_FRAMES = 164;
