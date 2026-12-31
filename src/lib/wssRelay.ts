"use client";

/**
 * Minimal browser-native MQTT 3.1.1 over WebSocket (WSS) client.
 * Zero external dependencies — acts as an instant fallback room transport
 * when WebRTC P2P is blocked by mobile carrier CGNAT / symmetric NAT.
 */

const BROKER_URLS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
];

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function encodeRemainingLength(len: number): number[] {
  const out: number[] = [];
  let x = len;
  do {
    let digit = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) digit |= 0x80;
    out.push(digit);
  } while (x > 0);
  return out;
}

function encodeUtf8String(str: string): Uint8Array {
  const bytes = textEncoder.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function buildPacket(firstByte: number, bodyParts: Uint8Array[]): Uint8Array {
  let bodyLen = 0;
  for (const p of bodyParts) bodyLen += p.length;
  const rem = encodeRemainingLength(bodyLen);
  const out = new Uint8Array(1 + rem.length + bodyLen);
  out[0] = firstByte;
  out.set(rem, 1);
  let offset = 1 + rem.length;
  for (const p of bodyParts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export function encodeConnectPacket(clientId: string): Uint8Array {
  const protoName = encodeUtf8String("MQTT");
  const flagsAndKeepAlive = new Uint8Array([
    0x04, // Protocol Level 4 (MQTT 3.1.1)
    0x02, // Clean Session
    0x00,
    0x1e, // KeepAlive 30s
  ]);
  const clientBytes = encodeUtf8String(clientId);
  return buildPacket(0x10, [protoName, flagsAndKeepAlive, clientBytes]);
}

export function encodeSubscribePacket(packetId: number, topic: string): Uint8Array {
  const pid = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeUtf8String(topic);
  const qos = new Uint8Array([0x00]);
  return buildPacket(0x82, [pid, topicBytes, qos]);
}

export function encodePublishPacket(topic: string, payload: string): Uint8Array {
  const topicBytes = encodeUtf8String(topic);
  const msgBytes = textEncoder.encode(payload);
  return buildPacket(0x30, [topicBytes, msgBytes]);
}

export function decodeMqttFrames(
  buf: Uint8Array
): { packets: Array<{ type: number; byte0: number; body: Uint8Array }>; rest: Uint8Array } {
  const packets: Array<{ type: number; byte0: number; body: Uint8Array }> = [];
  let offset = 0;

  while (offset + 2 <= buf.length) {
    const byte0 = buf[offset];
    let multiplier = 1;
    let remLen = 0;
    let idx = offset + 1;
    let completeHeader = false;

    while (idx < buf.length && idx - offset <= 4) {
      const encodedByte = buf[idx++];
      remLen += (encodedByte & 0x7f) * multiplier;
      if ((encodedByte & 0x80) === 0) {
        completeHeader = true;
        break;
      }
      multiplier *= 128;
    }

    if (!completeHeader) break;
    const totalLen = idx - offset + remLen;
    if (offset + totalLen > buf.length) break;

    packets.push({
      type: byte0 & 0xf0,
      byte0,
      body: buf.subarray(idx, offset + totalLen),
    });
    offset += totalLen;
  }

  return {
    packets,
    rest: offset < buf.length ? buf.slice(offset) : new Uint8Array(0),
  };
}

export function parsePublishBody(byte0: number, body: Uint8Array): string | null {
  if (body.length < 2) return null;
  const topicLen = (body[0] << 8) | body[1];
  let pos = 2 + topicLen;
  const qos = (byte0 & 0x06) >> 1;
  if (qos > 0) pos += 2;
  if (pos > body.length) return null;
  return textDecoder.decode(body.subarray(pos));
}

export interface RoomWssRelay {
  publish: (payload: Record<string, any>) => void;
  isConnected: () => boolean;
  close: () => void;
}

export function connectRoomWssRelay(
  roomCode: string,
  clientId: string,
  onPacket: (data: any) => void,
  onConnected?: () => void
): RoomWssRelay {
  let closed = false;
  let ready = false;
  let ws: WebSocket | null = null;
  let pingTimer = 0;
  let retryTimer = 0;
  let brokerIdx = 0;
  let packetSeq = 1;
  let rxBuffer: Uint8Array = new Uint8Array(0);
  const pendingQueue: string[] = [];

  const topic = `pookiem/v1/room/${roomCode.replace(/[^A-Z0-9_-]/g, "")}`;
  const mqttClientId = `pkm_${clientId}_${Math.random().toString(36).slice(2, 6)}`.slice(0, 23);

  const openSocket = () => {
    if (closed || typeof window === "undefined") return;
    ready = false;
    rxBuffer = new Uint8Array(0);

    const url = BROKER_URLS[brokerIdx % BROKER_URLS.length];
    try {
      const sock = new WebSocket(url, "mqtt");
      sock.binaryType = "arraybuffer";
      ws = sock;

      const connectGuard = window.setTimeout(() => {
        if (!ready && sock === ws && !closed) {
          try {
            sock.close();
          } catch {}
        }
      }, 6500);

      sock.onopen = () => {
        if (closed || sock !== ws) return;
        try {
          sock.send(encodeConnectPacket(mqttClientId));
        } catch {}
      };

      sock.onmessage = (evt) => {
        if (closed || sock !== ws) return;
        const chunk =
          evt.data instanceof ArrayBuffer
            ? new Uint8Array(evt.data)
            : typeof evt.data === "string"
            ? textEncoder.encode(evt.data)
            : null;
        if (!chunk) return;

        const combined = new Uint8Array(rxBuffer.length + chunk.length);
        combined.set(rxBuffer, 0);
        combined.set(chunk, rxBuffer.length);
        const { packets, rest } = decodeMqttFrames(combined);
        rxBuffer = rest;

        for (const pkt of packets) {
          if (pkt.type === 0x20 && pkt.body.length >= 2 && pkt.body[1] === 0x00) {
            window.clearTimeout(connectGuard);
            ready = true;
            try {
              sock.send(encodeSubscribePacket(packetSeq++, topic));
            } catch {}
            while (pendingQueue.length > 0) {
              const queued = pendingQueue.shift();
              if (queued) {
                try {
                  sock.send(encodePublishPacket(topic, queued));
                } catch {}
              }
            }
            onConnected?.();
          } else if (pkt.type === 0x30) {
            const rawText = parsePublishBody(pkt.byte0, pkt.body);
            if (!rawText) continue;
            try {
              const parsed = JSON.parse(rawText);
              onPacket(parsed);
            } catch {}
          }
        }
      };

      const scheduleReconnect = () => {
        window.clearTimeout(connectGuard);
        if (sock !== ws) return;
        ready = false;
        ws = null;
        if (closed) return;
        brokerIdx += 1;
        if (retryTimer) window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(openSocket, 2200);
      };

      sock.onerror = scheduleReconnect;
      sock.onclose = scheduleReconnect;
    } catch {
      brokerIdx += 1;
      retryTimer = window.setTimeout(openSocket, 2500);
    }
  };

  openSocket();

  pingTimer = window.setInterval(() => {
    if (ready && ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(new Uint8Array([0xc0, 0x00]));
      } catch {}
    }
  }, 20000);

  return {
    publish(payload: Record<string, any>) {
      if (closed) return;
      let serialized = "";
      try {
        serialized = JSON.stringify(payload);
      } catch {
        return;
      }
      if (ready && ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(encodePublishPacket(topic, serialized));
        } catch {}
      } else if (pendingQueue.length < 16) {
        pendingQueue.push(serialized);
      }
    },
    isConnected() {
      return ready && ws !== null && ws.readyState === WebSocket.OPEN;
    },
    close() {
      closed = true;
      ready = false;
      window.clearInterval(pingTimer);
      window.clearTimeout(retryTimer);
      if (ws) {
        try {
          ws.send(new Uint8Array([0xe0, 0x00]));
        } catch {}
        try {
          ws.close();
        } catch {}
        ws = null;
      }
    },
  };
}
