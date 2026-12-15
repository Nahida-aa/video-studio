/**
 * 配音后处理：去首尾静音 + 压缩偶发超长停顿。
 *
 * 背景：一行文案 = 一个 TTS 片段，句内逗号由模型自己断。实测正常逗号
 * 停顿约 0.25s、句号约 0.45s，都不需要动；只有模型偶发的 >0.6s 空档
 * 会让节奏发塌。这里只砍超标间隙，正常语气原样保留。
 *
 * 用法（在 packages/studio 下）：
 *   bun scripts/audio_fix.ts --in ../../tmp/voice_test/pause_test.wav \
 *     --out ../../tmp/voice_test/pause_test.fixed.wav
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { capPauses, decodeWav, detectSilence, encodeWav, trimEdges } from "./wav.ts";

type Args = {
  in: string;
  out: string;
  maxPause: number;
  edge: number;
  thresholdDb: number;
};

function parseArgs(argv: string[]): Args {
  const a: Args = {
    in: "",
    out: "",
    maxPause: 0.6,
    edge: 0.05,
    thresholdDb: -45,
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i] ?? "";
    if (k === "--in") a.in = v();
    else if (k === "--out") a.out = v();
    else if (k === "--max-pause") a.maxPause = Number(v());
    else if (k === "--edge") a.edge = Number(v());
    else if (k === "--threshold") a.thresholdDb = Number(v());
    else throw new Error(`未知参数: ${k}`);
  }
  if (!a.in) throw new Error("需要 --in");
  return a;
}

const fmt = (s: number) => `${s.toFixed(2)}s`;

function main() {
  const args = parseArgs(process.argv.slice(2));
  const src = resolve(args.in);
  const buf = readFileSync(src);
  const wav = decodeWav(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
  const rawDur = wav.samples.length / wav.sampleRate;

  const gaps = detectSilence(wav, { thresholdDb: args.thresholdDb });
  console.log(`[fix] 原始 ${fmt(rawDur)}，检出 ${gaps.length} 段静音：`);
  for (const g of gaps) console.log(`  ${fmt(g.start)} → ${fmt(g.end)}  ${fmt(g.duration)}`);

  const trimmed = trimEdges(wav, args.edge, { thresholdDb: args.thresholdDb });
  const capped = capPauses(trimmed.wav, args.maxPause, { thresholdDb: args.thresholdDb });
  const outDur = capped.wav.samples.length / capped.wav.sampleRate;

  console.log(`[fix] 首 ${fmt(trimmed.head)} / 尾 ${fmt(trimmed.tail)} 静音已去`);
  if (capped.edits.length === 0) {
    console.log(`[fix] 内停顿都 ≤ ${args.maxPause}s，未改`);
  } else {
    for (const e of capped.edits) {
      console.log(`[fix] 内停顿 ${fmt(e.duration)} → ${fmt(args.maxPause)}（砍 ${fmt(e.cut)}）`);
    }
  }
  console.log(`[fix] ${fmt(rawDur)} → ${fmt(outDur)}（-${fmt(rawDur - outDur)}）`);

  if (args.out) {
    const dst = resolve(args.out);
    mkdirSync(dirname(dst), { recursive: true });
    writeFileSync(dst, encodeWav(capped.wav));
    console.log(`[fix] -> ${args.out}`);
  }
}

main();
