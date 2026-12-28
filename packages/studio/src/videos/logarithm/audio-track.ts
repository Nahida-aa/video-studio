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
  { startFrame: 2845, durationInFrames: 101, src: staticFile("audio/logarithm/part1/03-007.wav") },
  { startFrame: 2959, durationInFrames: 116, src: staticFile("audio/logarithm/part1/03-008.wav") },
  { startFrame: 3088, durationInFrames: 117, src: staticFile("audio/logarithm/part1/03-009.wav") },
  { startFrame: 3218, durationInFrames: 81, src: staticFile("audio/logarithm/part1/04-001.wav") },
  { startFrame: 3312, durationInFrames: 62, src: staticFile("audio/logarithm/part1/04-002.wav") },
  { startFrame: 3382, durationInFrames: 86, src: staticFile("audio/logarithm/part1/04-003.wav") },
  { startFrame: 3481, durationInFrames: 105, src: staticFile("audio/logarithm/part1/04-004.wav") },
  { startFrame: 3600, durationInFrames: 90, src: staticFile("audio/logarithm/part1/04-005.wav") },
  { startFrame: 3698, durationInFrames: 54, src: staticFile("audio/logarithm/part1/04-006.wav") },
  { startFrame: 3765, durationInFrames: 67, src: staticFile("audio/logarithm/part1/04-007.wav") },
  { startFrame: 3845, durationInFrames: 78, src: staticFile("audio/logarithm/part1/04-008.wav") },
  { startFrame: 3930, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-009.wav") },
  { startFrame: 4039, durationInFrames: 96, src: staticFile("audio/logarithm/part1/04-010.wav") },
  { startFrame: 4148, durationInFrames: 60, src: staticFile("audio/logarithm/part1/04-011.wav") },
  { startFrame: 4222, durationInFrames: 125, src: staticFile("audio/logarithm/part1/04-012.wav") },
  { startFrame: 4360, durationInFrames: 74, src: staticFile("audio/logarithm/part1/05-001.wav") },
  { startFrame: 4447, durationInFrames: 72, src: staticFile("audio/logarithm/part1/05-002.wav") },
  { startFrame: 4526, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-003.wav") },
  { startFrame: 4669, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-004.wav") },
  { startFrame: 4788, durationInFrames: 106, src: staticFile("audio/logarithm/part1/05-005.wav") },
  { startFrame: 4907, durationInFrames: 130, src: staticFile("audio/logarithm/part1/05-006.wav") },
  { startFrame: 5050, durationInFrames: 63, src: staticFile("audio/logarithm/part1/05-007.wav") },
  { startFrame: 5120, durationInFrames: 117, src: staticFile("audio/logarithm/part1/05-008.wav") },
  { startFrame: 5250, durationInFrames: 39, src: staticFile("audio/logarithm/part1/05-009.wav") },
  { startFrame: 5296, durationInFrames: 134, src: staticFile("audio/logarithm/part1/05-010.wav") },
  { startFrame: 5443, durationInFrames: 120, src: staticFile("audio/logarithm/part1/06-001.wav") },
  { startFrame: 5576, durationInFrames: 45, src: staticFile("audio/logarithm/part1/06-002.wav") },
  { startFrame: 5635, durationInFrames: 148, src: staticFile("audio/logarithm/part1/06-003.wav") },
  { startFrame: 5796, durationInFrames: 63, src: staticFile("audio/logarithm/part1/06-004.wav") },
  { startFrame: 5872, durationInFrames: 77, src: staticFile("audio/logarithm/part1/06-005.wav") },
  { startFrame: 5962, durationInFrames: 72, src: staticFile("audio/logarithm/part1/06-006.wav") },
  { startFrame: 6048, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-007.wav") },
  { startFrame: 6185, durationInFrames: 124, src: staticFile("audio/logarithm/part1/06-008.wav") },
  { startFrame: 6322, durationInFrames: 77, src: staticFile("audio/logarithm/part1/07-001.wav") },
  { startFrame: 6412, durationInFrames: 117, src: staticFile("audio/logarithm/part1/07-002.wav") },
  { startFrame: 6543, durationInFrames: 120, src: staticFile("audio/logarithm/part1/07-003.wav") },
  { startFrame: 6676, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-004.wav") },
  { startFrame: 6761, durationInFrames: 126, src: staticFile("audio/logarithm/part1/07-005.wav") },
  { startFrame: 6900, durationInFrames: 155, src: staticFile("audio/logarithm/part1/07-006.wav") },
  { startFrame: 7068, durationInFrames: 91, src: staticFile("audio/logarithm/part1/07-007.wav") },
  { startFrame: 7166, durationInFrames: 131, src: staticFile("audio/logarithm/part1/07-008.wav") },
  { startFrame: 7310, durationInFrames: 86, src: staticFile("audio/logarithm/part1/07-009.wav") },
  { startFrame: 7409, durationInFrames: 140, src: staticFile("audio/logarithm/part1/07-010.wav") },
  { startFrame: 7562, durationInFrames: 110, src: staticFile("audio/logarithm/part1/07-011.wav") },
  { startFrame: 7685, durationInFrames: 72, src: staticFile("audio/logarithm/part1/07-012.wav") },
  { startFrame: 7771, durationInFrames: 134, src: staticFile("audio/logarithm/part1/07-013.wav") },
  { startFrame: 7918, durationInFrames: 194, src: staticFile("audio/logarithm/part1/07-014.wav") },
  { startFrame: 8125, durationInFrames: 84, src: staticFile("audio/logarithm/part1/08-001.wav") },
  { startFrame: 8222, durationInFrames: 172, src: staticFile("audio/logarithm/part1/08-002.wav") },
  { startFrame: 8407, durationInFrames: 79, src: staticFile("audio/logarithm/part1/08-003.wav") },
  { startFrame: 8499, durationInFrames: 67, src: staticFile("audio/logarithm/part1/08-004.wav") },
  { startFrame: 8574, durationInFrames: 77, src: staticFile("audio/logarithm/part1/08-005.wav") },
  { startFrame: 8658, durationInFrames: 82, src: staticFile("audio/logarithm/part1/08-006.wav") },
  { startFrame: 8753, durationInFrames: 110, src: staticFile("audio/logarithm/part1/08-007.wav") },
  { startFrame: 8870, durationInFrames: 106, src: staticFile("audio/logarithm/part1/08-008.wav") },
  { startFrame: 8989, durationInFrames: 130, src: staticFile("audio/logarithm/part1/08-009.wav") },
  { startFrame: 9132, durationInFrames: 53, src: staticFile("audio/logarithm/part1/08-010.wav") },
  { startFrame: 9198, durationInFrames: 147, src: staticFile("audio/logarithm/part1/08-011.wav") },
  { startFrame: 9358, durationInFrames: 86, src: staticFile("audio/logarithm/part1/09-001.wav") },
  { startFrame: 9457, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-002.wav") },
  { startFrame: 9594, durationInFrames: 64, src: staticFile("audio/logarithm/part1/09-003.wav") },
  { startFrame: 9671, durationInFrames: 138, src: staticFile("audio/logarithm/part1/09-004.wav") },
  { startFrame: 9822, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-005.wav") },
  { startFrame: 9912, durationInFrames: 123, src: staticFile("audio/logarithm/part1/09-006.wav") },
  { startFrame: 10042, durationInFrames: 116, src: staticFile("audio/logarithm/part1/09-007.wav") },
  { startFrame: 10165, durationInFrames: 77, src: staticFile("audio/logarithm/part1/09-008.wav") },
  { startFrame: 10249, durationInFrames: 110, src: staticFile("audio/logarithm/part1/09-009.wav") },
  { startFrame: 10372, durationInFrames: 118, src: staticFile("audio/logarithm/part1/10-001.wav") },
  { startFrame: 10504, durationInFrames: 148, src: staticFile("audio/logarithm/part1/10-002.wav") },
  { startFrame: 10665, durationInFrames: 144, src: staticFile("audio/logarithm/part1/10-003.wav") },
  { startFrame: 10822, durationInFrames: 143, src: staticFile("audio/logarithm/part1/10-004.wav") },
  { startFrame: 10978, durationInFrames: 69, src: staticFile("audio/logarithm/part1/10-005.wav") },
  { startFrame: 11060, durationInFrames: 187, src: staticFile("audio/logarithm/part1/10-006.wav") },
  { startFrame: 11260, durationInFrames: 77, src: staticFile("audio/logarithm/part1/10-007.wav") },
  { startFrame: 11350, durationInFrames: 136, src: staticFile("audio/logarithm/part1/10-008.wav") },
  { startFrame: 11499, durationInFrames: 98, src: staticFile("audio/logarithm/part1/10-009.wav") },
  { startFrame: 11610, durationInFrames: 87, src: staticFile("audio/logarithm/part1/11-001.wav") },
  { startFrame: 11710, durationInFrames: 144, src: staticFile("audio/logarithm/part1/11-002.wav") },
  { startFrame: 11868, durationInFrames: 39, src: staticFile("audio/logarithm/part1/11-003.wav") },
  { startFrame: 11920, durationInFrames: 82, src: staticFile("audio/logarithm/part1/11-004.wav") },
  { startFrame: 12009, durationInFrames: 83, src: staticFile("audio/logarithm/part1/11-005.wav") },
  { startFrame: 12100, durationInFrames: 72, src: staticFile("audio/logarithm/part1/11-006.wav") },
  { startFrame: 12185, durationInFrames: 119, src: staticFile("audio/logarithm/part1/11-007.wav") },
  { startFrame: 12318, durationInFrames: 145, src: staticFile("audio/logarithm/part1/11-008.wav") },
  { startFrame: 12476, durationInFrames: 122, src: staticFile("audio/logarithm/part1/11-009.wav") },
  { startFrame: 12612, durationInFrames: 102, src: staticFile("audio/logarithm/part1/12-001.wav") },
  { startFrame: 12721, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-002.wav") },
  { startFrame: 12873, durationInFrames: 79, src: staticFile("audio/logarithm/part1/12-003.wav") },
  { startFrame: 12965, durationInFrames: 87, src: staticFile("audio/logarithm/part1/12-004.wav") },
  { startFrame: 13065, durationInFrames: 139, src: staticFile("audio/logarithm/part1/12-005.wav") },
  { startFrame: 13211, durationInFrames: 110, src: staticFile("audio/logarithm/part1/12-006.wav") },
  { startFrame: 13335, durationInFrames: 125, src: staticFile("audio/logarithm/part1/12-007.wav") },
  { startFrame: 13473, durationInFrames: 47, src: staticFile("audio/logarithm/part1/13-001.wav") },
  { startFrame: 13533, durationInFrames: 70, src: staticFile("audio/logarithm/part1/13-002.wav") },
  { startFrame: 13616, durationInFrames: 101, src: staticFile("audio/logarithm/part1/13-003.wav") },
  { startFrame: 13724, durationInFrames: 48, src: staticFile("audio/logarithm/part1/13-004.wav") },
  { startFrame: 13779, durationInFrames: 45, src: staticFile("audio/logarithm/part1/13-005.wav") },
  { startFrame: 13837, durationInFrames: 92, src: staticFile("audio/logarithm/part1/13-006.wav") },
  { startFrame: 13942, durationInFrames: 160, src: staticFile("audio/logarithm/part1/13-007.wav") },
  { startFrame: 14115, durationInFrames: 64, src: staticFile("audio/logarithm/part1/13-008.wav") },
  { startFrame: 14192, durationInFrames: 134, src: staticFile("audio/logarithm/part1/13-009.wav") },
  { startFrame: 14339, durationInFrames: 84, src: staticFile("audio/logarithm/part1/13-010.wav") },
  { startFrame: 14436, durationInFrames: 86, src: staticFile("audio/logarithm/part1/14-001.wav") },
  { startFrame: 14529, durationInFrames: 57, src: staticFile("audio/logarithm/part1/14-002.wav") },
];

export const CHAPTER01_START_FRAME = 0;
export const CHAPTER02_START_FRAME = 1095;
export const CHAPTER03_START_FRAME = 2307;
export const CHAPTER04_START_FRAME = 3218;
export const CHAPTER05_START_FRAME = 4360;
export const CHAPTER06_START_FRAME = 5443;
export const CHAPTER07_START_FRAME = 6322;
export const CHAPTER08_START_FRAME = 8125;
export const CHAPTER09_START_FRAME = 9358;
export const CHAPTER10_START_FRAME = 10372;
export const CHAPTER11_START_FRAME = 11610;
export const CHAPTER12_START_FRAME = 12612;
export const CHAPTER13_START_FRAME = 13473;
export const CHAPTER14_START_FRAME = 14436;

export const CHAPTER01_DURATION_FRAMES = 1096;
export const CHAPTER02_DURATION_FRAMES = 1213;
export const CHAPTER03_DURATION_FRAMES = 912;
export const CHAPTER04_DURATION_FRAMES = 1143;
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
