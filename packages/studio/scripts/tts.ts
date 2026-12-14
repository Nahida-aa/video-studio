/**
 * 单句语音克隆（VoxCPM cloud Gradio）。
 *
 * 与 LocalDub 的 tts 步骤保持同一套参数（`packages/core/src/steps/tts/mod.rs`）：
 *   text, control_instruction="", ref_wav, use_prompt_text=false, prompt_text="",
 *   cfg_value=3, normalize=false, denoise=false, dit_steps=10, seed=42
 * 参考音只用来说音色（isolated clone），不传原始转写，避免英文转写给中文带偏发音。
 *
 * 用法（在 packages/studio 下）：
 *   bun scripts/tts.ts --text "我们每天都在做乘法。" \
 *     --ref assets/voice/eigen-narrator.wav --out ../../tmp/voice_test/line01.wav
 */

import { Client, handle_file } from "@gradio/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const CLOUD_URL = "https://voxcpm.modelbest.cn";

type Args = {
  text: string;
  ref: string;
  out: string;
  cfg: number;
  seed: number;
};

function parseArgs(argv: string[]): Args {
  const a: Args = {
    text: "",
    ref: "",
    out: "",
    cfg: 3,
    seed: 42,
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i] ?? "";
    if (k === "--text") a.text = v();
    else if (k === "--ref") a.ref = v();
    else if (k === "--out") a.out = v();
    else if (k === "--cfg") a.cfg = Number(v());
    else if (k === "--seed") a.seed = Number(v());
    else throw new Error(`未知参数: ${k}`);
  }
  if (!a.text || !a.ref || !a.out) {
    throw new Error("需要 --text / --ref / --out");
  }
  return a;
}

/** 解析 server 返回的 WAV（PCM16 / Float32），统一写成 48k 单声道 16bit。 */
function decodeWav(buf: ArrayBuffer): { samples: Float32Array; sampleRate: number } {
  const view = new DataView(buf);
  let offset = 12;
  let sampleRate = 48000;
  let bits = 16;
  let format = 1;
  const readStr = (pos: number, len: number) =>
    Array.from(new Uint8Array(buf, pos, len), (c) => String.fromCharCode(c)).join("");

  while (offset + 8 <= buf.byteLength) {
    const id = readStr(offset, 4);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt ") {
      format = view.getUint16(offset + 8, true);
      sampleRate = view.getUint32(offset + 12, true);
      bits = view.getUint16(offset + 22, true);
    } else if (id === "data") {
      const start = offset + 8;
      const bytes = Math.min(size, buf.byteLength - start);
      if (format === 3 && bits === 32) {
        return { samples: new Float32Array(buf.slice(start, start + bytes)), sampleRate };
      }
      const count = bytes >> 1;
      const int16 = new Int16Array(buf, start, count);
      const samples = new Float32Array(count);
      for (let i = 0; i < count; i++) samples[i] = int16[i] / 32768;
      return { samples, sampleRate };
    }
    offset += 8 + size + (size & 1);
  }
  const count = buf.byteLength >> 1;
  const int16 = new Int16Array(buf, 0, count);
  const samples = new Float32Array(count);
  for (let i = 0; i < count; i++) samples[i] = int16[i] / 32768;
  return { samples, sampleRate };
}

function encodeWav(samples: Float32Array, sampleRate: number): Buffer {
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE((s * 32767) | 0, 44 + i * 2);
  }
  return buf;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const t0 = Date.now();

  const attempt = async () => {
    console.log(`[tts] connect ${CLOUD_URL}`);
    const client = await withTimeout(Client.connect(CLOUD_URL), 60_000, "connect");

    const result = await withTimeout(
      client.predict("/generate", [
        args.text,
        "",
        handle_file(args.ref),
        false,
        "",
        args.cfg,
        false,
        false,
        10,
        String(args.seed),
      ]),
      240_000,
      "predict",
    );

    const data = result.data as Array<{ url?: string; path?: string } | undefined>;
    const url = data?.[0]?.url ?? data?.[0]?.path;
    if (!url) throw new Error(`返回里没有音频: ${JSON.stringify(result.data)}`);

    const resp = await withTimeout(fetch(url), 60_000, "download");
    if (!resp.ok) throw new Error(`下载音频失败: ${resp.status}`);
    return decodeWav(await resp.arrayBuffer());
  };

  let samples: Float32Array | undefined;
  let sampleRate = 48000;
  let lastErr: unknown;
  for (let i = 1; i <= 2 && !samples; i++) {
    try {
      const r = await attempt();
      samples = r.samples;
      sampleRate = r.sampleRate;
    } catch (e) {
      lastErr = e;
      console.warn(`[tts] 第 ${i} 次失败: ${(e as Error).message}`);
      if (i < 2) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  if (!samples) throw lastErr ?? new Error("合成失败");

  mkdirSync(dirname(args.out), { recursive: true });
  writeFileSync(args.out, encodeWav(samples, sampleRate));

  const sec = samples.length / sampleRate;
  console.log(
    `[tts] ${sec.toFixed(2)}s @${sampleRate}Hz -> ${args.out}（耗时 ${((Date.now() - t0) / 1000).toFixed(1)}s）`,
  );
}

/** 云端排队/连接偶发挂死：给每步设置上限，交给上层重试。 */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} 超过 ${ms / 1000}s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

main().catch((e) => {
  console.error("[tts] FAILED:", e);
  process.exit(1);
});
