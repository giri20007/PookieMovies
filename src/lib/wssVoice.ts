"use client";

/**
 * Lightweight G.711 mu-law (8 kHz) voice capture + jitter-buffered Web Audio player.
 * Used as an automatic fallback when WebRTC P2P media cannot pierce symmetric carrier NAT.
 */

const TARGET_SAMPLE_RATE = 8000;
const FRAME_SAMPLES = 1440; // 180 ms at 8 kHz
const MULAW_BIAS = 0x84;
const MULAW_CLIP = 32635;

export function linearToMuLaw(sampleFloat: number): number {
  let sample = Math.max(-1, Math.min(1, sampleFloat)) * 32767;
  const sign = sample < 0 ? 0x80 : 0;
  if (sample < 0) sample = -sample;
  if (sample > MULAW_CLIP) sample = MULAW_CLIP;
  sample += MULAW_BIAS;

  let exponent = 7;
  for (
    let expMask = 0x4000;
    (sample & expMask) === 0 && exponent > 0;
    exponent--, expMask >>= 1
  ) {}
  const mantissa = (sample >> (exponent + 3)) & 0x0f;
  return ~(sign | (exponent << 4) | mantissa) & 0xff;
}

export function muLawToLinear(uVal: number): number {
  const u = ~uVal & 0xff;
  const sign = u & 0x80;
  const exponent = (u >> 4) & 0x07;
  const mantissa = u & 0x0f;
  let t = ((mantissa << 3) + MULAW_BIAS) << exponent;
  t -= MULAW_BIAS;
  return (sign !== 0 ? -t : t) / 32768;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function startWssMicCapture(
  stream: MediaStream,
  onEncodedFrame: (pcmBase64: string, sampleRate: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return () => {};

  let stopped = false;
  try {
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const src = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(2048, 1, 1);
    const silentGain = ctx.createGain();
    silentGain.gain.value = 0;

    const inputRate = ctx.sampleRate || 48000;
    const ratio = inputRate / TARGET_SAMPLE_RATE;
    const frameBuf = new Uint8Array(FRAME_SAMPLES);
    let framePos = 0;
    let peakInFrame = 0;
    let activeUntilTs = 0;
    let srcCursor = 0;

    processor.onaudioprocess = (ev) => {
      if (stopped) return;
      const input = ev.inputBuffer.getChannelData(0);
      if (!input || input.length === 0) return;

      while (srcCursor < input.length) {
        const idx0 = Math.floor(srcCursor);
        const idx1 = Math.min(input.length - 1, idx0 + 1);
        const frac = srcCursor - idx0;
        const sample = input[idx0] + (input[idx1] - input[idx0]) * frac;
        const abs = Math.abs(sample);
        if (abs > peakInFrame) peakInFrame = abs;

        frameBuf[framePos++] = linearToMuLaw(sample);
        if (framePos >= FRAME_SAMPLES) {
          const now = Date.now();
          if (peakInFrame > 0.012) {
            activeUntilTs = now + 520;
          }
          if (now <= activeUntilTs) {
            onEncodedFrame(bytesToBase64(frameBuf), TARGET_SAMPLE_RATE);
          }
          framePos = 0;
          peakInFrame = 0;
        }
        srcCursor += ratio;
      }
      srcCursor -= input.length;
    };

    src.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(ctx.destination);

    return () => {
      stopped = true;
      processor.onaudioprocess = null;
      try {
        src.disconnect();
        processor.disconnect();
        silentGain.disconnect();
      } catch {}
      ctx.close().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

export interface WssVoicePlayer {
  unlock: () => void;
  playFrame: (pcmBase64: string, sampleRate?: number) => void;
  close: () => void;
}

export function createWssVoicePlayer(
  onSpeakingChange: (speaking: boolean) => void
): WssVoicePlayer {
  let ctx: AudioContext | null = null;
  let nextPlayTime = 0;
  let speakingTimer = 0;
  let closed = false;

  const ensureCtx = (): AudioContext | null => {
    if (closed || typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  return {
    unlock() {
      ensureCtx();
    },
    playFrame(pcmBase64: string, sampleRate = TARGET_SAMPLE_RATE) {
      if (closed) return;
      const audioCtx = ensureCtx();
      if (!audioCtx) return;

      try {
        const bytes = base64ToBytes(pcmBase64);
        if (bytes.length === 0) return;

        const buffer = audioCtx.createBuffer(1, bytes.length, sampleRate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < bytes.length; i++) {
          channel[i] = muLawToLinear(bytes[i]);
        }

        const now = audioCtx.currentTime;
        if (nextPlayTime < now || nextPlayTime > now + 0.65) {
          nextPlayTime = now + 0.045;
        }

        const src = audioCtx.createBufferSource();
        src.buffer = buffer;
        src.connect(audioCtx.destination);
        src.start(nextPlayTime);
        nextPlayTime += buffer.duration;

        onSpeakingChange(true);
        if (speakingTimer) window.clearTimeout(speakingTimer);
        speakingTimer = window.setTimeout(() => {
          onSpeakingChange(false);
        }, 450);
      } catch {}
    },
    close() {
      closed = true;
      if (speakingTimer) window.clearTimeout(speakingTimer);
      onSpeakingChange(false);
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
      nextPlayTime = 0;
    },
  };
}
