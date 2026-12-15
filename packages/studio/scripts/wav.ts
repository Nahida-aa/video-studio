/**
 * WAV 读写与静音分析（PCM16 / Float32，单声道或取首声道）。
 *
 * 只依赖 Node，不调用 ffmpeg：TTS 返回的 WAV 本来就要解码一次，
 * 顺手在同一份采样上做静音检测，比再起一个进程稳定。
 */

export type Wav = {
  samples: Float32Array;
  sampleRate: number;
};

export type Silence = {
  /** 秒 */
  start: number;
  end: number;
  duration: number;
};

/** 解析 WAV（PCM16 / Float32 / 立体声取左声道）。 */
export function decodeWav(buf: ArrayBuffer): Wav {
  const view = new DataView(buf);
  const readStr = (pos: number, len: number) =>
    Array.from(new Uint8Array(buf, pos, len), (c) => String.fromCharCode(c)).join("");

  let offset = 12;
  let sampleRate = 48000;
  let bits = 16;
  let format = 1;
  let channels = 1;

  while (offset + 8 <= buf.byteLength) {
    const id = readStr(offset, 4);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt ") {
      format = view.getUint16(offset + 8, true);
      channels = Math.max(1, view.getUint16(offset + 10, true));
      sampleRate = view.getUint32(offset + 12, true);
      bits = view.getUint16(offset + 22, true);
    } else if (id === "data") {
      const start = offset + 8;
      const bytes = Math.min(size, buf.byteLength - start);
      if (format === 3 && bits === 32) {
        const interleaved = new Float32Array(buf.slice(start, start + bytes));
        return { samples: pickChannel(interleaved, channels), sampleRate };
      }
      const count = (bytes >> 1) & ~0;
      const interleaved = new Int16Array(buf, start, count);
      const samples = new Float32Array(count / channels);
      for (let i = 0; i < samples.length; i++) samples[i] = interleaved[i * channels] / 32768;
      return { samples, sampleRate };
    }
    offset += 8 + size + (size & 1);
  }
  throw new Error("WAV 里找不到 data 块");
}

function pickChannel(interleaved: Float32Array, channels: number): Float32Array {
  if (channels === 1) return interleaved;
  const out = new Float32Array(Math.floor(interleaved.length / channels));
  for (let i = 0; i < out.length; i++) out[i] = interleaved[i * channels];
  return out;
}

/** 写成 16bit 单声道 WAV。 */
export function encodeWav({ samples, sampleRate }: Wav): Buffer {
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

export type SilenceOpts = {
  /** 低于这个音量算静音，默认 -45dB（人声底噪之上、呼吸之下）。 */
  thresholdDb?: number;
  /** 短于这个长度的静音不算停顿，默认 0.12s。 */
  minDuration?: number;
  /** 分析窗口，默认 10ms。 */
  windowMs?: number;
};

/**
 * 找出所有静音段（按 10ms 窗口的 RMS 判定，再回退到样本边界）。
 * 返回的段包含首尾静音。
 */
export function detectSilence(wav: Wav, opts: SilenceOpts = {}): Silence[] {
  const thresholdDb = opts.thresholdDb ?? -45;
  const minDuration = opts.minDuration ?? 0.12;
  const window = Math.max(1, Math.round((wav.sampleRate * (opts.windowMs ?? 10)) / 1000));
  const amplitude = 10 ** (thresholdDb / 20);
  const frames = Math.floor(wav.samples.length / window);

  const silent: boolean[] = new Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    const base = f * window;
    for (let i = 0; i < window; i++) {
      const s = wav.samples[base + i];
      sum += s * s;
    }
    silent[f] = Math.sqrt(sum / window) < amplitude;
  }

  const out: Silence[] = [];
  let runStart = -1;
  for (let f = 0; f <= frames; f++) {
    const isSilent = f < frames ? silent[f] : false;
    if (isSilent && runStart < 0) runStart = f;
    if (!isSilent && runStart >= 0) {
      const start = runStart / (wav.sampleRate / window);
      const end = f / (wav.sampleRate / window);
      if (end - start >= minDuration) out.push({ start, end, duration: end - start });
      runStart = -1;
    }
  }
  return out;
}

/** 秒 → 采样点（四舍五入）。 */
const toSample = (wav: Wav, sec: number) => Math.round(sec * wav.sampleRate);

/**
 * 把超过 maxPause 的静音压到 maxPause，返回新采样与改动列表。
 * 只动超标的间隙：正常逗号/句号停顿（0.2–0.5s）原样保留，
 * 这样语气不会被打平，只砍掉 TTS 偶发的超长空档。
 */
export function capPauses(
  wav: Wav,
  maxPause: number,
  opts: SilenceOpts = {},
): { wav: Wav; edits: Array<Silence & { cut: number }> } {
  const silences = detectSilence(wav, opts);
  const edits: Array<Silence & { cut: number }> = [];
  const keep: Array<[number, number]> = [];

  let cursor = 0;
  for (const s of silences) {
    const start = toSample(wav, s.start);
    const end = toSample(wav, s.end);
    const capSamples = toSample(wav, maxPause);
    if (end - start <= capSamples) continue;
    // 前半段留下 maxPause，后半段丢掉
    keep.push([cursor, start + capSamples]);
    cursor = end;
    edits.push({ ...s, cut: s.duration - maxPause });
  }
  if (edits.length === 0) return { wav, edits };

  keep.push([cursor, wav.samples.length]);
  const total = keep.reduce((n, [a, b]) => n + (b - a), 0);
  const samples = new Float32Array(total);
  let at = 0;
  for (const [a, b] of keep) {
    samples.set(wav.samples.subarray(a, b), at);
    at += b - a;
  }
  return { wav: { samples, sampleRate: wav.sampleRate }, edits };
}

/** 去掉首尾静音，各留 edgeSec（默认 0.05s）。 */
export function trimEdges(
  wav: Wav,
  edgeSec = 0.05,
  opts: SilenceOpts = {},
): { wav: Wav; head: number; tail: number } {
  const silences = detectSilence(wav, opts);
  const edge = toSample(wav, edgeSec);
  let from = 0;
  let to = wav.samples.length;
  let head = 0;
  let tail = 0;

  const first = silences[0];
  if (first && first.start === 0) {
    from = Math.max(0, toSample(wav, first.end) - edge);
    head = first.end - edgeSec;
  }
  const last = silences[silences.length - 1];
  if (last && toSample(wav, last.end) >= wav.samples.length - 1) {
    to = Math.min(to, toSample(wav, last.start) + edge);
    tail = last.duration - edgeSec;
  }
  if (from === 0 && to === wav.samples.length) return { wav, head: 0, tail: 0 };
  return {
    wav: { samples: wav.samples.slice(from, to), sampleRate: wav.sampleRate },
    head: Math.max(0, head),
    tail: Math.max(0, tail),
  };
}
