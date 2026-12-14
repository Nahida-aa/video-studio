/**
 * 逐句语音克隆（VoxCPM cloud Gradio），对齐 LocalDub 的 tts 步骤。
 *
 * 请求参数（`packages/core/src/steps/tts/mod.rs`）：
 *   text, control_instruction="", ref_wav, use_prompt_text=false, prompt_text="",
 *   cfg_value=3, normalize=false, denoise=false, dit_steps=10, seed=42
 * 参考音只定音色（isolated clone），不传转写，避免原句语言把中文发音带偏。
 *
 * 两种用法（在 packages/studio 下）：
 *   单句：
 *     bun scripts/tts.ts --text "我们每天都在做乘法。" \
 *       --ref assets/voice/fixed-ref.wav --out ../../tmp/voice_test/line01.wav
 *   整篇（按 md 一行一句，hash 未变且文件在就跳过）：
 *     bun scripts/tts.ts --narration narration/logarithm/part1.md \
 *       --ref assets/voice/fixed-ref.wav --out-dir public/audio/logarithm/part1
 */

import { Client, handle_file } from "@gradio/client";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const CLOUD_URL = "https://voxcpm.modelbest.cn";
const AUDIO_VERSION = 1;

type Args = {
  text: string;
  narration: string;
  ref: string;
  out: string;
  outDir: string;
  cfg: number;
  seed: number;
  force: boolean;
  dryRun: boolean;
  only: string[];
};

type Line = {
  /** 稳定 ID：章节 slug + 章节内序号，如 01-hook/003 */
  id: string;
  section: string;
  sectionOrder: number;
  lineOrder: number;
  text: string;
};

type AudioEntry = {
  id: string;
  section: string;
  text: string;
  hash: string;
  file: string;
  durationSec: number;
  cfg: number;
  seed: number;
  refSha: string;
};

type AudioManifest = {
  version: number;
  ref: string;
  refSha: string;
  cfg: number;
  seed: number;
  entries: AudioEntry[];
};

function parseArgs(argv: string[]): Args {
  const a: Args = {
    text: "",
    narration: "",
    ref: "",
    out: "",
    outDir: "",
    cfg: 3,
    seed: 42,
    force: false,
    dryRun: false,
    only: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i] ?? "";
    if (k === "--text") a.text = v();
    else if (k === "--narration") a.narration = v();
    else if (k === "--ref") a.ref = v();
    else if (k === "--out") a.out = v();
    else if (k === "--out-dir") a.outDir = v();
    else if (k === "--cfg") a.cfg = Number(v());
    else if (k === "--seed") a.seed = Number(v());
    else if (k === "--force") a.force = true;
    else if (k === "--dry-run") a.dryRun = true;
    else if (k === "--only") a.only.push(v());
    else throw new Error(`未知参数: ${k}`);
  }
  if (!a.ref) throw new Error("需要 --ref（固定参考音 assets/voice/fixed-ref.wav）");
  if (a.narration !== "") {
    if (!a.outDir) throw new Error("整篇模式需要 --out-dir");
  } else if (!a.text || !a.out) {
    throw new Error("单句模式需要 --text / --out");
  }
  return a;
}

function sha256(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

/** 解析口播稿：`## 01 hook` 分章，标题下非空、非引用行一句一条。 */
export function parseNarration(md: string): Line[] {
  const lines: Line[] = [];
  let section = "";
  let sectionOrder = 0;
  let lineOrder = 0;
  let fence = false;

  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    if (line.startsWith("## ")) {
      const heading = line.slice(3).trim();
      const m = /^(\d+)\s+(.+)$/.exec(heading);
      sectionOrder = m ? Number(m[1]) : sectionOrder + 1;
      section = m ? `${m[1].padStart(2, "0")}-${m[2]}` : heading;
      lineOrder = 0;
      continue;
    }
    if (!section) continue;
    if (line === "" || line.startsWith("#") || line.startsWith(">")) continue;
    // 口头稿里不会出现列表/表格；出现了就直接报错，防止把格式符号读进去。
    if (/^([-*+]|\d+\.)\s|^\|/.test(line)) {
      throw new Error(`口播稿不应包含列表/表格行: ${line}`);
    }
    lineOrder += 1;
    lines.push({
      id: `${section}/${String(lineOrder).padStart(3, "0")}`,
      section,
      sectionOrder,
      lineOrder,
      text: line,
    });
  }

  if (lines.length === 0) throw new Error("口播稿里没有可合成句子");
  return lines;
}

/** 解析 server 返回的 WAV（PCM16 / Float32）。 */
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

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} 超过 ${ms / 1000}s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

class Synth {
  private client?: Awaited<ReturnType<typeof Client.connect>>;
  constructor(
    private ref: string,
    private cfg: number,
    private seed: number,
  ) {}

  private async connect() {
    if (!this.client) {
      console.log(`[tts] connect ${CLOUD_URL}`);
      this.client = await withTimeout(Client.connect(CLOUD_URL), 60_000, "connect");
    }
    return this.client;
  }

  async synthesize(text: string): Promise<{ samples: Float32Array; sampleRate: number }> {
    const client = await this.connect();
    const result = await withTimeout(
      client.predict("/generate", [
        text,
        "",
        handle_file(this.ref),
        false,
        "",
        this.cfg,
        false,
        false,
        10,
        String(this.seed),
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
  }
}

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  let lastErr: unknown;
  for (let i = 1; i <= 2; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      console.warn(`[tts] ${label} 第 ${i} 次失败: ${(e as Error).message}`);
      if (i < 2) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastErr ?? new Error(`${label} 失败`);
}

function readManifest(path: string): AudioManifest | undefined {
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as AudioManifest;
  } catch {
    return undefined;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const ref = resolve(args.ref);
  if (!existsSync(ref)) throw new Error(`参考音不存在: ${ref}`);
  const refSha = sha256(readFileSync(ref));

  if (args.narration === "") {
    await runSingle(args, refSha);
    return;
  }

  const mdPath = resolve(args.narration);
  const lines = parseNarration(readFileSync(mdPath, "utf8"));
  if (args.dryRun) {
    const bySection = new Map<string, number>();
    for (const l of lines) bySection.set(l.section, (bySection.get(l.section) ?? 0) + 1);
    for (const [section, count] of bySection) console.log(`  ${section}: ${count} 句`);
    console.log(`[tts] dry-run：${lines.length} 句，未调用云端`);
    return;
  }
  const outDir = resolve(args.outDir);
  mkdirSync(outDir, { recursive: true });
  const manifestPath = join(outDir, "audio.json");
  const old = readManifest(manifestPath);
  const oldById = new Map((old?.entries ?? []).map((e) => [e.id, e]));

  const entries: AudioEntry[] = [];
  const synth = new Synth(ref, args.cfg, args.seed);
  const t0 = Date.now();
  let done = 0;
  let reused = 0;

  for (const line of lines) {
    const hash = sha256(
      `${AUDIO_VERSION}|${refSha}|${args.cfg}|${args.seed}|${line.text}`,
    );
    const file = `${String(line.sectionOrder).padStart(2, "0")}-${String(line.lineOrder).padStart(3, "0")}.wav`;
    const filePath = join(outDir, file);
    const prev = oldById.get(line.id);
    const wanted = args.only.length > 0 ? args.only.includes(line.id) : true;
    const canReuse =
      !args.force &&
      wanted &&
      prev?.hash === hash &&
      existsSync(filePath) &&
      prev.durationSec > 0;

    if (canReuse) {
      entries.push({ ...prev, file });
      reused += 1;
      continue;
    }

    if (args.only.length > 0 && !wanted) {
      if (prev) entries.push(prev);
      continue;
    }

    const { samples, sampleRate } = await withRetry(
      () => synth.synthesize(line.text),
      `合成 ${line.id}`,
    );
    const durationSec = samples.length / sampleRate;
    writeFileSync(filePath, encodeWav(samples, sampleRate));
    entries.push({
      id: line.id,
      section: line.section,
      text: line.text,
      hash,
      file,
      durationSec,
      cfg: args.cfg,
      seed: args.seed,
      refSha,
    });
    done += 1;
    console.log(
      `[tts] ${line.id} ${durationSec.toFixed(2)}s (${done} 新 / ${reused} 复用) ${line.text.slice(0, 18)}…`,
    );
    writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          version: AUDIO_VERSION,
          ref: args.ref,
          refSha,
          cfg: args.cfg,
          seed: args.seed,
          entries,
        } satisfies AudioManifest,
        null,
        2,
      ) + "\n",
    );
  }

  writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        version: AUDIO_VERSION,
        ref: args.ref,
        refSha,
        cfg: args.cfg,
        seed: args.seed,
        entries,
      } satisfies AudioManifest,
      null,
      2,
    ) + "\n",
  );
  const total = entries.reduce((s, e) => s + e.durationSec, 0);
  console.log(
    `[tts] 完成：${entries.length} 句，新增 ${done}，复用 ${reused}，总时长 ${total.toFixed(1)}s，耗时 ${((Date.now() - t0) / 1000).toFixed(0)}s`,
  );
  console.log(`[tts] manifest: ${manifestPath}`);
}

async function runSingle(args: Args, refSha: string) {
  const synth = new Synth(resolve(args.ref), args.cfg, args.seed);
  const t0 = Date.now();
  const { samples, sampleRate } = await withRetry(
    () => synth.synthesize(args.text),
    "合成",
  );
  mkdirSync(dirname(args.out), { recursive: true });
  writeFileSync(args.out, encodeWav(samples, sampleRate));
  const sec = samples.length / sampleRate;
  console.log(
    `[tts] ${sec.toFixed(2)}s @${sampleRate}Hz -> ${args.out}（耗时 ${((Date.now() - t0) / 1000).toFixed(1)}s, ref ${refSha.slice(0, 8)}）`,
  );
}

main().catch((e) => {
  console.error("[tts] FAILED:", e);
  process.exit(1);
});
