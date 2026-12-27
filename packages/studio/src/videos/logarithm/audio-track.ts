// 由 scripts/gen_subtitles.py 从 audio.json 生成。
// 逐句 wav 独立排布，startFrame 含行尾停顿，音频与字幕共用同一时间轴。
import { staticFile } from "remotion";

export type AudioClip = { startFrame: number; durationInFrames: number; src: string };

export const PART1_AUDIO_CLIPS: AudioClip[] = [
  { startFrame: 0, durationInFrames: 69, src: staticFile("audio/logarithm/part1/01-001.wav") },
  { startFrame: 82, durationInFrames: 80, src: staticFile("audio/logarithm/part1/01-002.wav") },
  { startFrame: 175, durationInFrames: 172, src: staticFile("audio/logarithm/part1/01-003.wav") },
  { startFrame: 361, durationInFrames: 103, src: staticFile("audio/logarithm/part1/01-004.wav") },
  { startFrame: 477, durationInFrames: 101, src: staticFile("audio/logarithm/part1/01-005.wav") },
  { startFrame: 585, durationInFrames: 154, src: staticFile("audio/logarithm/part1/01-006.wav") },
  { startFrame: 752, durationInFrames: 182, src: staticFile("audio/logarithm/part1/01-007.wav") },
  { startFrame: 947, durationInFrames: 91, src: staticFile("audio/logarithm/part1/01-008.wav") },
  { startFrame: 1052, durationInFrames: 32, src: staticFile("audio/logarithm/part1/01-009.wav") },
  { startFrame: 1097, durationInFrames: 115, src: staticFile("audio/logarithm/part1/02-001.wav") },
  { startFrame: 1225, durationInFrames: 39, src: staticFile("audio/logarithm/part1/02-002.wav") },
  { startFrame: 1277, durationInFrames: 178, src: staticFile("audio/logarithm/part1/02-003.wav") },
  { startFrame: 1462, durationInFrames: 62, src: staticFile("audio/logarithm/part1/02-004.wav") },
  { startFrame: 1538, durationInFrames: 52, src: staticFile("audio/logarithm/part1/02-005.wav") },
  { startFrame: 1603, durationInFrames: 144, src: staticFile("audio/logarithm/part1/02-006.wav") },
  { startFrame: 1760, durationInFrames: 89, src: staticFile("audio/logarithm/part1/02-007.wav") },
  { startFrame: 1862, durationInFrames: 93, src: staticFile("audio/logarithm/part1/02-008.wav") },
  { startFrame: 1968, durationInFrames: 139, src: staticFile("audio/logarithm/part1/02-009.wav") },
  { startFrame: 2120, durationInFrames: 176, src: staticFile("audio/logarithm/part1/02-010.wav") },
  { startFrame: 2309, durationInFrames: 106, src: staticFile("audio/logarithm/part1/03-001.wav") },
  { startFrame: 2428, durationInFrames: 72, src: staticFile("audio/logarithm/part1/03-002.wav") },
  { startFrame: 2513, durationInFrames: 69, src: staticFile("audio/logarithm/part1/03-003.wav") },
  { startFrame: 2595, durationInFrames: 77, src: staticFile("audio/logarithm/part1/03-004.wav") },
  { startFrame: 2685, durationInFrames: 130, src: staticFile("audio/logarithm/part1/03-005.wav") },
  { startFrame: 2828, durationInFrames: 100, src: staticFile("audio/logarithm/part1/03-006.wav") },
  { startFrame: 2941, durationInFrames: 110, src: staticFile("audio/logarithm/part1/03-007.wav") },
  { startFrame: 3064, durationInFrames: 117, src: staticFile("audio/logarithm/part1/03-008.wav") },
  { startFrame: 3194, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3289, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3358, durationInFrames: 86, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3458, durationInFrames: 105, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3576, durationInFrames: 91, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3674, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3741, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3821, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3907, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4016, durationInFrames: 95, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4124, durationInFrames: 61, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4198, durationInFrames: 126, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4337, durationInFrames: 73, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4423, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4503, durationInFrames: 129, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4645, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4764, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4883, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5026, durationInFrames: 63, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5096, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5226, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5272, durationInFrames: 135, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5420, durationInFrames: 119, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5553, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5611, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5772, durationInFrames: 64, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5849, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5939, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6024, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6161, durationInFrames: 125, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6299, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6389, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6519, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6652, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6737, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6877, durationInFrames: 154, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7045, durationInFrames: 90, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7142, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7286, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7386, durationInFrames: 139, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7538, durationInFrames: 110, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7662, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7747, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7894, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8101, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8198, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8384, durationInFrames: 78, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8475, durationInFrames: 68, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8550, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8635, durationInFrames: 81, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8729, durationInFrames: 111, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8847, durationInFrames: 105, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8966, durationInFrames: 129, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9108, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9174, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9334, durationInFrames: 87, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9434, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9570, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9647, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9799, durationInFrames: 76, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9888, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10018, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10141, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10225, durationInFrames: 111, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10349, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10480, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10641, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10799, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10955, durationInFrames: 68, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11036, durationInFrames: 188, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11237, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11327, durationInFrames: 135, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11475, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11587, durationInFrames: 86, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11686, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11844, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11896, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 11985, durationInFrames: 84, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12076, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12161, durationInFrames: 120, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12294, durationInFrames: 146, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12453, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12588, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12697, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12850, durationInFrames: 78, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12942, durationInFrames: 86, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13042, durationInFrames: 138, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13187, durationInFrames: 111, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13311, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13449, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13510, durationInFrames: 69, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13592, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13700, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13755, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13813, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13918, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14092, durationInFrames: 63, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14168, durationInFrames: 134, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14315, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14412, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14505, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1097;
export const CHAPTER03_START_FRAME = 2309;
export const CHAPTER04_START_FRAME = 3194;
export const CHAPTER05_START_FRAME = 4337;
export const CHAPTER06_START_FRAME = 5420;
export const CHAPTER07_START_FRAME = 6299;
export const CHAPTER08_START_FRAME = 8101;
export const CHAPTER09_START_FRAME = 9334;
export const CHAPTER10_START_FRAME = 10349;
export const CHAPTER11_START_FRAME = 11587;
export const CHAPTER12_START_FRAME = 12588;
export const CHAPTER13_START_FRAME = 13449;
export const CHAPTER14_START_FRAME = 14412;

export const CHAPTER01_DURATION_FRAMES = 1098;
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
