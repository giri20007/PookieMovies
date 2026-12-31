"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "./AuthContext";
import { connectRoomWssRelay, RoomWssRelay } from "../lib/wssRelay";
import {
  createWssVoicePlayer,
  startWssMicCapture,
  WssVoicePlayer,
} from "../lib/wssVoice";

export type CoupleRole = "pookie" | "poriki";
export type MascotActionType = "impress" | "fight" | "cuddle" | "shy";

export interface MascotActionEvent {
  id: string;
  action: MascotActionType;
  senderId: string;
  ts: number;
}

export interface MascotPose {
  senderId: string;
  role: CoupleRole;
  mode: "hero" | "flying" | "perched" | "footer";
  xPct: number;
  yPct: number;
  docPct: number;
  scrollPct: number;
  rot: number;
  scale: number;
  perchKey?: string;
  perchUseLeft?: boolean;
  nearKey?: string;
  nearRelY?: number;
  routePath?: string;
  ts: number;
}

export interface SharedFeedState {
  browsePage: number;
  browseMode: "all" | "movie" | "series";
  shuffleNonce: number;
  heroIndex?: number;
}

export interface SharedCatalogSnapshot {
  sections: { hero: any[]; rows: any[] } | null;
  browseItems: any[];
  browsePage: number;
  browseMode: "all" | "movie" | "series";
  refreshId: number;
  isReload?: boolean;
  senderId: string;
  ts: number;
}

export interface RoomChatMsg {
  id: string;
  sender: string;
  senderId: string;
  text: string;
  ts: number;
}

export interface RoomReaction {
  id: string;
  emoji: string;
  leftPct: number;
}

export interface RoomPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  updatedAt: number;
  senderId: string;
}

export interface RoomNavigationTarget {
  url: string;
  title?: string;
  senderId: string;
  ts: number;
}

interface RoomContextValue {
  roomId: string | null;
  isHost: boolean;
  myName: string;
  setMyName: (name: string) => void;
  myRole: CoupleRole;
  setMyRole: (role: CoupleRole) => void;
  partnerName: string | null;
  partnerRole: CoupleRole | null;
  connectionStatus: string;
  partnerCanControl: boolean;
  setPartnerCanControl: (val: boolean) => void;
  canControl: boolean;
  messages: RoomChatMsg[];
  unreadCount: number;
  clearUnread: () => void;
  partnerTyping: boolean;
  floatingReactions: RoomReaction[];
  latestPlayback: RoomPlaybackState | null;
  sharedFeed: SharedFeedState;
  updateSharedFeed: (partial: Partial<SharedFeedState>) => void;
  catalogSnapshot: SharedCatalogSnapshot | null;
  broadcastCatalog: (snap: Omit<SharedCatalogSnapshot, "senderId" | "ts">) => void;
  isPageReload: boolean;
  createRoom: (code: string, name?: string, role?: CoupleRole) => void;
  joinRoom: (code: string, name?: string, role?: CoupleRole) => void;
  leaveRoom: () => void;
  sendChat: (text: string) => void;
  sendTyping: (typing: boolean) => void;
  sendReaction: (emoji: string) => void;
  broadcastPlayback: (pb: Omit<RoomPlaybackState, "senderId" | "updatedAt">) => void;
  broadcastNavigate: (url: string, title?: string) => void;
  broadcastMascotPose: (pose: Omit<MascotPose, "senderId" | "ts">) => void;
  sendMascotAction: (action: MascotActionType) => void;
  subscribePlayback: (cb: (pb: RoomPlaybackState) => void) => () => void;
  subscribePartnerMascot: (cb: (pose: MascotPose) => void) => () => void;
  subscribeMascotAction: (cb: (ev: MascotActionEvent) => void) => () => void;
  micEnabled: boolean;
  partnerMicEnabled: boolean;
  isSpeaking: boolean;
  partnerSpeaking: boolean;
  voiceError: string | null;
  toggleMic: () => Promise<void>;
  clientId: string;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function useWatchRoom() {
  const ctx = useContext(RoomContext);
  if (!ctx) {
    throw new Error("useWatchRoom must be used within RoomProvider");
  }
  return ctx;
}

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading, requireAuth, recordRoomCreated } = useAuth();
  const pendingJoinHandledRef = useRef<string | null>(null);

  const clientIdRef = useRef<string>(`u_${Math.random().toString(36).slice(2, 10)}`);
  const peerRef = useRef<any>(null);
  const connsRef = useRef<any[]>([]);
  const wssRelayRef = useRef<RoomWssRelay | null>(null);
  const lastWssPartnerSeenRef = useRef<number>(0);
  const lastWssMascotSentRef = useRef<number>(0);
  const seenPacketIdsRef = useRef<Set<string>>(new Set());
  const partnerPeerIdRef = useRef<string | null>(null);
  const localAudioStreamRef = useRef<MediaStream | null>(null);
  const outgoingCallRef = useRef<any>(null);
  const incomingCallRef = useRef<any>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localVadCleanupRef = useRef<(() => void) | null>(null);
  const remoteVadCleanupRef = useRef<(() => void) | null>(null);
  const wssMicCleanupRef = useRef<(() => void) | null>(null);
  const wssVoicePlayerRef = useRef<WssVoicePlayer | null>(null);
  const playbackListenersRef = useRef<Set<(pb: RoomPlaybackState) => void>>(new Set());
  const mascotListenersRef = useRef<Set<(pose: MascotPose) => void>>(new Set());
  const actionListenersRef = useRef<Set<(ev: MascotActionEvent) => void>>(new Set());
  const latestPartnerMascotRef = useRef<MascotPose | null>(null);
  const seenReactionIdsRef = useRef<Set<string>>(new Set());
  const lastNavTsRef = useRef<number>(0);
  const needsAutoRoleRef = useRef<boolean>(false);

  const [roomId, setRoomId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [myName, setMyNameState] = useState("Pookie");
  const [myRole, setMyRoleState] = useState<CoupleRole>("pookie");
  const myNameRef = useRef(myName);
  myNameRef.current = myName;
  const myRoleRef = useRef(myRole);
  myRoleRef.current = myRole;

  const [partnerName, setPartnerName] = useState<string | null>(null);
  const partnerNameRef = useRef<string | null>(null);
  partnerNameRef.current = partnerName;
  const [partnerRole, setPartnerRole] = useState<CoupleRole | null>(null);
  const [syncMode, setSyncMode] = useState<"idle" | "p2p" | "cloud">("idle");
  const [connectionStatus, setConnectionStatus] = useState("Not in a room");
  const [partnerCanControl, setPartnerCanControlState] = useState(true);

  const [messages, setMessages] = useState<RoomChatMsg[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<RoomReaction[]>([]);
  const [latestPlayback, setLatestPlayback] = useState<RoomPlaybackState | null>(null);
  const [currentRouteUrl, setCurrentRouteUrl] = useState<string | null>(null);
  const [sharedFeed, setSharedFeed] = useState<SharedFeedState>({
    browsePage: 1,
    browseMode: "all",
    shuffleNonce: 0,
    heroIndex: 0,
  });
  const sharedFeedRef = useRef(sharedFeed);
  sharedFeedRef.current = sharedFeed;
  const [catalogSnapshot, setCatalogSnapshot] = useState<SharedCatalogSnapshot | null>(null);
  const latestCatalogRef = useRef<SharedCatalogSnapshot | null>(null);
  const [isPageReload, setIsPageReload] = useState(false);

  // Live WebRTC Voice State
  const [micEnabled, setMicEnabled] = useState(false);
  const micEnabledRef = useRef(false);
  micEnabledRef.current = micEnabled;
  const [partnerMicEnabled, setPartnerMicEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const attachVoiceLevelMeter = useCallback(
    (stream: MediaStream, onSpeakingChange: (speaking: boolean) => void) => {
      if (typeof window === "undefined") return () => {};
      try {
        const AudioCtx =
          window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return () => {};
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        let prevSpeaking = false;
        const timer = window.setInterval(() => {
          analyser.getByteFrequencyData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i];
          const avg = sum / Math.max(1, buf.length);
          const nowSpeaking = avg > 14;
          if (nowSpeaking !== prevSpeaking) {
            prevSpeaking = nowSpeaking;
            onSpeakingChange(nowSpeaking);
          }
        }, 160);
        return () => {
          window.clearInterval(timer);
          onSpeakingChange(false);
          try {
            src.disconnect();
          } catch {}
          ctx.close().catch(() => {});
        };
      } catch {
        return () => {};
      }
    },
    []
  );

  const wireMediaCall = useCallback(
    (call: any, kind: "in" | "out") => {
      if (!call) return;
      if (kind === "out") {
        try {
          outgoingCallRef.current?.close();
        } catch {}
        outgoingCallRef.current = call;
      } else {
        try {
          incomingCallRef.current?.close();
        } catch {}
        incomingCallRef.current = call;
      }

      call.on("stream", (remoteStream: MediaStream) => {
        const audioEl = remoteAudioRef.current;
        if (audioEl) {
          audioEl.srcObject = remoteStream;
          audioEl.volume = 1;
          audioEl.play().catch(() => {
            const resumeAudio = () => {
              audioEl.play().catch(() => {});
              document.removeEventListener("pointerdown", resumeAudio);
              document.removeEventListener("touchstart", resumeAudio);
            };
            document.addEventListener("pointerdown", resumeAudio, { once: true });
            document.addEventListener("touchstart", resumeAudio, { once: true, passive: true });
          });
        }
        remoteVadCleanupRef.current?.();
        remoteVadCleanupRef.current = attachVoiceLevelMeter(remoteStream, setPartnerSpeaking);
      });

      call.on("close", () => {
        if (kind === "in") {
          remoteVadCleanupRef.current?.();
          remoteVadCleanupRef.current = null;
        }
      });
      call.on("error", () => {
        if (kind === "in") {
          remoteVadCleanupRef.current?.();
          remoteVadCleanupRef.current = null;
        }
      });
    },
    [attachVoiceLevelMeter]
  );

  const stopVoiceSession = useCallback((resetAll = false) => {
    wssMicCleanupRef.current?.();
    wssMicCleanupRef.current = null;
    localVadCleanupRef.current?.();
    localVadCleanupRef.current = null;
    if (localAudioStreamRef.current) {
      localAudioStreamRef.current.getTracks().forEach((t) => {
        try {
          t.enabled = false;
          t.stop();
        } catch {}
      });
      localAudioStreamRef.current = null;
    }
    try {
      outgoingCallRef.current?.close();
    } catch {}
    outgoingCallRef.current = null;
    setMicEnabled(false);
    setIsSpeaking(false);

    if (resetAll) {
      wssVoicePlayerRef.current?.close();
      wssVoicePlayerRef.current = null;
      remoteVadCleanupRef.current?.();
      remoteVadCleanupRef.current = null;
      try {
        incomingCallRef.current?.close();
      } catch {}
      incomingCallRef.current = null;
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = null;
      }
      setPartnerMicEnabled(false);
      setPartnerSpeaking(false);
    }
  }, []);

  // Sync authenticated user profile name & role preference
  useEffect(() => {
    if (!user) return;
    if (user.name) setMyNameState(user.name);
    if (
      !roomId &&
      (user.preferences?.defaultRole === "pookie" ||
        user.preferences?.defaultRole === "poriki")
    ) {
      setMyRoleState(user.preferences.defaultRole);
    }
  }, [user?.id, user?.name, user?.preferences?.defaultRole, roomId]);

  // Hydrate saved nickname & active room on mount + handle ?join=CODE URLs (requires login)
  useEffect(() => {
    if (typeof window === "undefined" || authLoading) return;
    try {
      const navEntries = performance.getEntriesByType?.("navigation") as
        | PerformanceNavigationTiming[]
        | undefined;
      if (navEntries?.[0]?.type === "reload") {
        setIsPageReload(true);
      }
      const savedName = localStorage.getItem("pookiem_name");
      if (savedName) setMyNameState(savedName);
      const savedRole = localStorage.getItem("pookiem_role");
      if (savedRole === "pookie" || savedRole === "poriki") {
        setMyRoleState(savedRole);
      }

      const urlParams = new URLSearchParams(window.location.search);
      const joinParam = urlParams.get("join");
      if (joinParam) {
        const clean = joinParam
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "");
        if (clean.length >= 3) {
          const activateInvite = (joinedName?: string) => {
            if (joinedName) setMyNameState(joinedName);
            needsAutoRoleRef.current = true;
            setMyRoleState("pookie");
            setRoomId(clean);
            setIsHost(false);
            sessionStorage.setItem(
              "pookiem_active_room",
              JSON.stringify({ roomId: clean, isHost: false })
            );
            urlParams.delete("join");
            const nextSearch = urlParams.toString();
            const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
            window.history.replaceState({}, "", cleanUrl);
          };

          if (user) {
            activateInvite(user.name);
          } else if (pendingJoinHandledRef.current !== clean) {
            pendingJoinHandledRef.current = clean;
            requireAuth(`Sign in to join Couple Room ${clean}`, (authedUser) => {
              activateInvite(authedUser.name);
            });
          }
          return;
        }
      }

      if (user) {
        const savedRoom = sessionStorage.getItem("pookiem_active_room");
        if (savedRoom) {
          const parsed = JSON.parse(savedRoom);
          if (parsed?.roomId) {
            setRoomId(parsed.roomId);
            setIsHost(Boolean(parsed.isHost));
            if (parsed.role === "pookie" || parsed.role === "poriki") {
              setMyRoleState(parsed.role);
            }
          }
        }
      }
    } catch {}
  }, [authLoading, user, requireAuth]);

  const setMyName = useCallback((name: string) => {
    const clean = name.trim() || "Pookie";
    setMyNameState(clean);
    try {
      localStorage.setItem("pookiem_name", clean);
    } catch {}
  }, []);

  const spawnFloatingReaction = useCallback((emoji: string, id?: string) => {
    const rid = id || `${Date.now()}_${Math.random()}`;
    if (seenReactionIdsRef.current.has(rid)) return;
    seenReactionIdsRef.current.add(rid);

    const leftPct = 15 + Math.random() * 70;
    setFloatingReactions((prev) => [...prev.slice(-12), { id: rid, emoji, leftPct }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== rid));
    }, 2200);
  }, []);

  const broadcastRaw = useCallback(
    async (payload: Record<string, any>) => {
      if (!roomId) return;
      if (syncMode === "cloud") {
        fetch("/api/party", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ room: roomId, ...payload }),
        }).catch(() => {});
        return;
      }
      const packet = {
        ...payload,
        _from: clientIdRef.current,
        _pktId: `${clientIdRef.current}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      };
      for (const conn of connsRef.current) {
        if (conn && conn.open) {
          try {
            conn.send(packet);
          } catch {}
        }
      }
      wssRelayRef.current?.publish(packet);
    },
    [roomId, syncMode]
  );

  const setMyRole = useCallback(
    (role: CoupleRole) => {
      setMyRoleState(role);
      setPartnerRole((prev) =>
        prev ? (role === "poriki" ? "pookie" : "poriki") : null
      );
      needsAutoRoleRef.current = false;
      try {
        localStorage.setItem("pookiem_role", role);
        const savedRoom = sessionStorage.getItem("pookiem_active_room");
        if (savedRoom) {
          const parsed = JSON.parse(savedRoom);
          sessionStorage.setItem(
            "pookiem_active_room",
            JSON.stringify({ ...parsed, role })
          );
        }
      } catch {}
      broadcastRaw({
        roleUpdate: { role, name: myNameRef.current, isHost, senderId: clientIdRef.current },
      });
    },
    [broadcastRaw, isHost]
  );

  const handlePacketRef = useRef<(data: any, sourceConn?: any) => void>(() => {});
  handlePacketRef.current = (data: any, sourceConn?: any) => {
    if (!data || typeof data !== "object") return;
    if (data._from && data._from === clientIdRef.current) return;
    if (data._pktId) {
      if (seenPacketIdsRef.current.has(data._pktId)) return;
      seenPacketIdsRef.current.add(data._pktId);
      if (seenPacketIdsRef.current.size > 300) {
        const first = seenPacketIdsRef.current.values().next().value;
        if (first) seenPacketIdsRef.current.delete(first);
      }
    }
    if (!sourceConn && data._from) {
      lastWssPartnerSeenRef.current = Date.now();
    }

    if (data.voiceFrame?.pcm) {
      const inIce = incomingCallRef.current?.peerConnection?.iceConnectionState;
      const p2pInboundLive =
        (inIce === "connected" || inIce === "completed") &&
        Boolean(remoteVadCleanupRef.current);
      if (!p2pInboundLive) {
        wssVoicePlayerRef.current?.playFrame(
          data.voiceFrame.pcm,
          data.voiceFrame.sr || 8000
        );
      }
      return;
    }

    if (data.bye) {
      lastWssPartnerSeenRef.current = 0;
      if (connsRef.current.every((c) => !c || !c.open)) {
        setPartnerName(null);
        setPartnerRole(null);
        setPartnerMicEnabled(false);
        setPartnerSpeaking(false);
        setConnectionStatus("Waiting for partner...");
      }
      return;
    }

    if (data.heartbeat) {
      const hb = data.heartbeat;
      if (hb.senderId !== clientIdRef.current) {
        lastWssPartnerSeenRef.current = Date.now();
        if (!partnerNameRef.current && hb.name) {
          setPartnerName(hb.name);
          setConnectionStatus(`Connected with ${hb.name} ❤️`);
          if (hb.isHost && (hb.role === "pookie" || hb.role === "poriki") && !isHost) {
            setPartnerRole(hb.role);
            setMyRoleState(hb.role === "poriki" ? "pookie" : "poriki");
          } else if (isHost) {
            setPartnerRole(myRoleRef.current === "poriki" ? "pookie" : "poriki");
          }
          if (isHost) {
            wssRelayRef.current?.publish({
              _from: clientIdRef.current,
              _pktId: `${clientIdRef.current}_snap_${Date.now()}`,
              snapshot: {
                hostName: myNameRef.current,
                hostRole: myRoleRef.current,
                hostMicOn: micEnabledRef.current,
                partnerControl: partnerCanControl,
                messages: messages.slice(-40),
                playback: latestPlayback,
                sharedFeed: sharedFeedRef.current,
                catalog: latestCatalogRef.current,
                navTarget: currentRouteUrl
                  ? { url: currentRouteUrl, senderId: clientIdRef.current, ts: Date.now() }
                  : null,
              },
            });
          } else {
            wssRelayRef.current?.publish({
              _from: clientIdRef.current,
              _pktId: `${clientIdRef.current}_hb_hello_${Date.now()}`,
              hello: {
                id: clientIdRef.current,
                peerId: peerRef.current?.id,
                name: myNameRef.current,
                role: myRoleRef.current,
                micOn: micEnabledRef.current,
                reloaded: false,
              },
            });
          }
        }
      }
      return;
    }

    if (data.hello) {
      if (data.hello.peerId) {
        partnerPeerIdRef.current = data.hello.peerId;
      }
      const pName = data.hello.name || "Partner";
      const pRole: CoupleRole = isHost
        ? myRoleRef.current === "poriki"
          ? "pookie"
          : "poriki"
        : data.hello.role === "poriki" || data.hello.role === "pookie"
        ? data.hello.role
        : myRoleRef.current === "pookie"
        ? "poriki"
        : "pookie";
      setPartnerName(pName);
      setPartnerRole(pRole);
      if (typeof data.hello.micOn === "boolean") {
        setPartnerMicEnabled(data.hello.micOn);
        if (!data.hello.micOn) setPartnerSpeaking(false);
      }
      setConnectionStatus(`Connected with ${pName} ❤️`);

      if (isHost) {
        const snapPayload = {
          _from: clientIdRef.current,
          _pktId: `${clientIdRef.current}_snap_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          snapshot: {
            hostName: myNameRef.current,
            hostRole: myRoleRef.current,
            hostMicOn: micEnabledRef.current,
            partnerControl: partnerCanControl,
            messages: messages.slice(-40),
            playback: latestPlayback,
            ...(data.hello.reloaded
              ? {}
              : {
                  sharedFeed: sharedFeedRef.current,
                  catalog: latestCatalogRef.current,
                }),
            navTarget: currentRouteUrl
              ? { url: currentRouteUrl, senderId: clientIdRef.current, ts: Date.now() }
              : null,
          },
        };
        if (sourceConn?.open) {
          try {
            sourceConn.send(snapPayload);
          } catch {}
        }
        wssRelayRef.current?.publish(snapPayload);
      }
    }

    if (data.snapshot) {
      const snap = data.snapshot;
      if (snap.hostName) {
        setPartnerName(snap.hostName);
        setConnectionStatus(`Connected with ${snap.hostName} ❤️`);
      }
      if (snap.hostRole === "pookie" || snap.hostRole === "poriki") {
        setPartnerRole(snap.hostRole);
        const autoOpposite: CoupleRole =
          snap.hostRole === "poriki" ? "pookie" : "poriki";
        needsAutoRoleRef.current = false;
        setMyRoleState(autoOpposite);
        try {
          localStorage.setItem("pookiem_role", autoOpposite);
          const savedRoom = sessionStorage.getItem("pookiem_active_room");
          if (savedRoom) {
            const parsed = JSON.parse(savedRoom);
            sessionStorage.setItem(
              "pookiem_active_room",
              JSON.stringify({ ...parsed, role: autoOpposite })
            );
          }
        } catch {}
        const rolePacket = {
          _from: clientIdRef.current,
          _pktId: `${clientIdRef.current}_role_${Date.now()}`,
          roleUpdate: {
            role: autoOpposite,
            name: myNameRef.current,
            senderId: clientIdRef.current,
          },
        };
        if (sourceConn?.open) {
          try {
            sourceConn.send(rolePacket);
          } catch {}
        }
        wssRelayRef.current?.publish(rolePacket);
      }
      if (typeof snap.hostMicOn === "boolean") {
        setPartnerMicEnabled(snap.hostMicOn);
        if (!snap.hostMicOn) setPartnerSpeaking(false);
      }
      if (typeof snap.partnerControl === "boolean") {
        setPartnerCanControlState(snap.partnerControl);
      }
      if (Array.isArray(snap.messages)) {
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const merged = [...prev];
          for (const m of snap.messages) {
            if (!seen.has(m.id)) merged.push(m);
          }
          return merged.slice(-60);
        });
      }
      if (snap.playback) {
        setLatestPlayback(snap.playback);
        playbackListenersRef.current.forEach((cb) => cb(snap.playback));
      }
      if (snap.sharedFeed) {
        setSharedFeed(snap.sharedFeed);
      }
      if (snap.catalog && (!latestCatalogRef.current || snap.catalog.ts >= latestCatalogRef.current.ts)) {
        latestCatalogRef.current = snap.catalog;
        setCatalogSnapshot(snap.catalog);
      }
      if (snap.navTarget?.url && snap.navTarget.url.startsWith("/player/")) {
        router.push(snap.navTarget.url);
      }
    }

    if (typeof data.partnerControl === "boolean") {
      setPartnerCanControlState(data.partnerControl);
    }

    if (data.message) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.message.id)) return prev;
        return [...prev.slice(-59), data.message];
      });
      if (data.message.senderId !== clientIdRef.current) {
        setUnreadCount((c) => c + 1);
      }
    }

    if (data.reaction) {
      spawnFloatingReaction(data.reaction.emoji, data.reaction.id);
    }

    if (typeof data.typing === "boolean") {
      setPartnerTyping(data.typing);
    }

    if (data.playback) {
      setLatestPlayback(data.playback);
      playbackListenersRef.current.forEach((cb) => cb(data.playback));
    }

    if (data.roleUpdate && data.roleUpdate.senderId !== clientIdRef.current) {
      if (data.roleUpdate.role === "pookie" || data.roleUpdate.role === "poriki") {
        setPartnerRole(data.roleUpdate.role);
        if (!isHost) {
          const opposite: CoupleRole =
            data.roleUpdate.role === "poriki" ? "pookie" : "poriki";
          setMyRoleState(opposite);
          try {
            localStorage.setItem("pookiem_role", opposite);
            const savedRoom = sessionStorage.getItem("pookiem_active_room");
            if (savedRoom) {
              const parsed = JSON.parse(savedRoom);
              sessionStorage.setItem(
                "pookiem_active_room",
                JSON.stringify({ ...parsed, role: opposite })
              );
            }
          } catch {}
        }
      }
      if (data.roleUpdate.name) {
        setPartnerName(data.roleUpdate.name);
      }
    }

    if (data.feedSync) {
      setSharedFeed((prev) => ({ ...prev, ...data.feedSync }));
    }

    if (data.mascotAction && data.mascotAction.senderId !== clientIdRef.current) {
      actionListenersRef.current.forEach((cb) => cb(data.mascotAction));
    }

    if (data.voiceState && data.voiceState.senderId !== clientIdRef.current) {
      setPartnerMicEnabled(Boolean(data.voiceState.micOn));
      if (!data.voiceState.micOn) {
        setPartnerSpeaking(false);
      }
      if (data.voiceState.peerId) {
        partnerPeerIdRef.current = data.voiceState.peerId;
      }
    }

    if (data.catalog && data.catalog.senderId !== clientIdRef.current) {
      const curTs = latestCatalogRef.current?.ts || 0;
      if (data.catalog.isReload || data.catalog.ts >= curTs) {
        latestCatalogRef.current = data.catalog;
        setCatalogSnapshot(data.catalog);
        setSharedFeed((prev) => ({
          ...prev,
          browsePage: data.catalog.browsePage ?? prev.browsePage,
          browseMode: data.catalog.browseMode ?? prev.browseMode,
          ...(data.catalog.isReload ? { heroIndex: 0 } : {}),
        }));
      }
    }

    if (data.mascotPose && data.mascotPose.senderId !== clientIdRef.current) {
      latestPartnerMascotRef.current = data.mascotPose;
      mascotListenersRef.current.forEach((cb) => cb(data.mascotPose));
    }

    if (data.navTarget?.url && data.navTarget.senderId !== clientIdRef.current) {
      if (data.navTarget.ts > lastNavTsRef.current) {
        lastNavTsRef.current = data.navTarget.ts;
        setCurrentRouteUrl(data.navTarget.url);
        router.push(data.navTarget.url);
      }
    }

    if (isHost && sourceConn) {
      for (const c of connsRef.current) {
        if (c !== sourceConn && c.open) {
          try {
            c.send(data);
          } catch {}
        }
      }
    }
  };

  // Detect sync mode & prepare fallback voice playback when roomId becomes active
  useEffect(() => {
    if (!roomId) {
      wssVoicePlayerRef.current?.close();
      wssVoicePlayerRef.current = null;
      setSyncMode("idle");
      setPartnerName(null);
      setConnectionStatus("Not in a room");
      return;
    }

    const player = createWssVoicePlayer(setPartnerSpeaking);
    wssVoicePlayerRef.current = player;
    const unlockVoice = () => {
      player.unlock();
      if (remoteAudioRef.current?.srcObject) {
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    document.addEventListener("pointerdown", unlockVoice, { passive: true });
    document.addEventListener("touchstart", unlockVoice, { passive: true });

    let cancelled = false;
    setConnectionStatus(isHost ? "Opening room..." : "Connecting to partner...");

    fetch(`/api/party?room=${encodeURIComponent(roomId)}`)
      .then((r) => (r.ok ? r.json() : { mode: "p2p" }))
      .then((res) => {
        if (cancelled) return;
        setSyncMode(res.mode === "cloud" ? "cloud" : "p2p");
      })
      .catch(() => {
        if (!cancelled) setSyncMode("p2p");
      });

    return () => {
      cancelled = true;
      document.removeEventListener("pointerdown", unlockVoice);
      document.removeEventListener("touchstart", unlockVoice);
    };
  }, [roomId, isHost]);

  // PeerJS P2P connection lifecycle
  useEffect(() => {
    if (syncMode !== "p2p" || !roomId) return;
    let destroyed = false;
    let retryTimer = 0;
    let hostClaimRetries = 0;
    let triggerGuestConnect: (() => void) | null = null;
    const reloadedNow = isPageReload;

    const scheduleRetry = (fn: () => void, delayMs: number) => {
      if (destroyed) return;
      if (retryTimer) window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(fn, delayMs);
    };

    async function startPeer() {
      const { default: Peer } = await import("peerjs");
      if (destroyed) return;

      const hostPeerId = `pookiem-room-${roomId}-host`;
      const peer = new Peer((isHost ? hostPeerId : undefined) as any, {
        config: {
          iceCandidatePoolSize: 6,
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
            { urls: "stun:stun.cloudflare.com:3478" },
          ],
        },
      });
      peerRef.current = peer;

      const sendHelloPacket = (conn: any) => {
        if (!conn || !conn.open) return;
        try {
          conn.send({
            _from: clientIdRef.current,
            _pktId: `${clientIdRef.current}_hello_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            hello: {
              id: clientIdRef.current,
              peerId: peer.id,
              name: myNameRef.current,
              role: myRoleRef.current,
              micOn: micEnabledRef.current,
              reloaded: reloadedNow,
            },
          });
        } catch {}
      };

      const wireConn = (conn: any) => {
        connsRef.current = [...connsRef.current.filter((c) => c !== conn), conn];
        if (conn.peer) partnerPeerIdRef.current = conn.peer;

        // Guard against WebRTC ICE hanging silently in "checking" state on mobile NAT
        const openTimeout = window.setTimeout(() => {
          if (destroyed || conn.open) return;
          connsRef.current = connsRef.current.filter((c) => c !== conn);
          try {
            conn.close();
          } catch {}
          if (!isHost && connsRef.current.every((c) => !c || !c.open)) {
            if (Date.now() - lastWssPartnerSeenRef.current > 15000) {
              setConnectionStatus("Retrying partner connection...");
            }
            scheduleRetry(connectToHost, 1500);
          }
        }, 15000);

        let helloRetryTimer = 0;

        conn.on("open", () => {
          window.clearTimeout(openTimeout);
          if (conn.peer) partnerPeerIdRef.current = conn.peer;
          setConnectionStatus(
            partnerNameRef.current
              ? `Connected with ${partnerNameRef.current} ❤️`
              : "Syncing with partner..."
          );
          sendHelloPacket(conn);
          helloRetryTimer = window.setTimeout(() => {
            if (!destroyed && conn.open && !partnerNameRef.current) {
              sendHelloPacket(conn);
            }
          }, 2200);

          try {
            if (micEnabledRef.current && localAudioStreamRef.current && conn.peer) {
              conn.send({
                voiceState: {
                  micOn: true,
                  peerId: peer.id,
                  senderId: clientIdRef.current,
                },
              });
              if (!peer.destroyed && !peer.disconnected) {
                const call = peer.call(conn.peer, localAudioStreamRef.current);
                wireMediaCall(call, "out");
              }
            }
            // Also immediately push latest catalog if available
            if (latestCatalogRef.current && (isHost || reloadedNow)) {
              conn.send({ catalog: latestCatalogRef.current });
            }
          } catch {}
        });

        conn.on("data", (data: any) => {
          handlePacketRef.current(data, conn);
        });

        const handleConnDrop = () => {
          window.clearTimeout(openTimeout);
          window.clearTimeout(helloRetryTimer);
          connsRef.current = connsRef.current.filter((c) => c !== conn);
          if (connsRef.current.length === 0) {
            partnerPeerIdRef.current = null;
            try {
              outgoingCallRef.current?.close();
            } catch {}
            outgoingCallRef.current = null;
            try {
              incomingCallRef.current?.close();
            } catch {}
            incomingCallRef.current = null;
            remoteVadCleanupRef.current?.();
            remoteVadCleanupRef.current = null;

            const relayPartnerAlive =
              Date.now() - lastWssPartnerSeenRef.current < 15000;
            if (!relayPartnerAlive) {
              setPartnerName(null);
              setPartnerRole(null);
              setPartnerMicEnabled(false);
              setPartnerSpeaking(false);
              setConnectionStatus(
                isHost ? "Waiting for partner..." : "Reconnecting..."
              );
            }
            if (!isHost && !destroyed) {
              scheduleRetry(connectToHost, 2000);
            }
          }
        };

        conn.on("close", handleConnDrop);
        conn.on("error", handleConnDrop);
        conn.on("iceStateChanged", (state: string) => {
          if (state === "failed" || state === "closed") {
            handleConnDrop();
          }
        });
      };

      const connectToHost = () => {
        if (destroyed || !peer || peer.destroyed || isHost) return;
        if (connsRef.current.some((c) => c && c.open)) return;
        if (peer.disconnected) {
          try {
            peer.reconnect();
          } catch {}
          scheduleRetry(connectToHost, 1500);
          return;
        }
        // Clean up any stalled unopened attempts before placing a fresh call
        for (const stale of connsRef.current) {
          if (stale && !stale.open) {
            try {
              stale.close();
            } catch {}
          }
        }
        connsRef.current = connsRef.current.filter((c) => c && c.open);

        try {
          if (Date.now() - lastWssPartnerSeenRef.current > 15000) {
            setConnectionStatus("Connecting to partner...");
          }
          const conn = peer.connect(hostPeerId, { reliable: true });
          wireConn(conn);
        } catch {
          scheduleRetry(connectToHost, 2000);
        }
      };
      triggerGuestConnect = connectToHost;

      peer.on("open", () => {
        if (destroyed) return;
        if (isHost) {
          setConnectionStatus("Waiting for partner...");
        } else {
          setConnectionStatus("Connecting to partner...");
          connectToHost();
        }
      });

      peer.on("connection", (conn: any) => {
        wireConn(conn);
      });

      peer.on("call", (incomingCall: any) => {
        if (destroyed) return;
        if (incomingCall.peer) partnerPeerIdRef.current = incomingCall.peer;
        try {
          incomingCall.answer(localAudioStreamRef.current || undefined);
          wireMediaCall(incomingCall, "in");
        } catch {}
      });

      peer.on("error", (err: any) => {
        if (destroyed) return;
        if (err?.type === "peer-unavailable" && !isHost) {
          if (Date.now() - lastWssPartnerSeenRef.current > 15000) {
            setConnectionStatus("Waiting for host...");
          }
          scheduleRetry(connectToHost, 2000);
        } else if (err?.type === "unavailable-id" && isHost) {
          // After browser refresh or app switch, PeerJS signaling may hold old socket briefly
          if (hostClaimRetries < 15) {
            hostClaimRetries += 1;
            setConnectionStatus("Reopening room...");
            try {
              peer.destroy();
            } catch {}
            scheduleRetry(startPeer, Math.min(3000, 1200 + hostClaimRetries * 250));
          }
        } else if (
          (err?.type === "network" || err?.type === "socket-error" || err?.type === "server-error") &&
          !peer.destroyed
        ) {
          scheduleRetry(() => {
            if (!destroyed && !peer.destroyed) {
              try {
                if (peer.disconnected) peer.reconnect();
              } catch {}
              if (!isHost) connectToHost();
            }
          }, 2000);
        }
      });

      peer.on("disconnected", () => {
        if (destroyed || peer.destroyed) return;
        scheduleRetry(() => {
          if (!destroyed && !peer.destroyed) {
            try {
              peer.reconnect();
            } catch {}
          }
        }, 1200);
      });
    }

    // Parallel serverless WSS Relay for instant join & sync across mobile CGNAT
    const relay = connectRoomWssRelay(
      roomId,
      clientIdRef.current,
      (pkt) => handlePacketRef.current(pkt),
      () => {
        if (destroyed) return;
        relay.publish({
          _from: clientIdRef.current,
          _pktId: `${clientIdRef.current}_wss_hello_${Date.now()}`,
          hello: {
            id: clientIdRef.current,
            peerId: peerRef.current?.id,
            name: myNameRef.current,
            role: myRoleRef.current,
            micOn: micEnabledRef.current,
            reloaded: reloadedNow,
          },
        });
      }
    );
    wssRelayRef.current = relay;

    startPeer();

    // Keep mobile carrier WebRTC channels & WSS signaling alive
    const keepaliveId = window.setInterval(() => {
      const p = peerRef.current;
      if (p && !p.destroyed && p.disconnected) {
        try {
          p.reconnect();
        } catch {}
      }
      if (!isHost && p && !p.destroyed && p.open && connsRef.current.length === 0) {
        triggerGuestConnect?.();
      }
      const hasOpenP2P = connsRef.current.some((c) => c && c.open);
      if (!hasOpenP2P) {
        relay.publish({
          _from: clientIdRef.current,
          heartbeat: {
            senderId: clientIdRef.current,
            name: myNameRef.current,
            role: myRoleRef.current,
            isHost,
          },
        });
        if (
          partnerNameRef.current &&
          lastWssPartnerSeenRef.current > 0 &&
          Date.now() - lastWssPartnerSeenRef.current > 18000
        ) {
          setPartnerName(null);
          setPartnerRole(null);
          setPartnerMicEnabled(false);
          setPartnerSpeaking(false);
          setConnectionStatus("Waiting for partner...");
        }
      }
      for (const c of connsRef.current) {
        if (c && c.open) {
          try {
            c.send({ ping: 1 });
          } catch {}
        }
      }
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState !== "visible" || destroyed) return;
      const p = peerRef.current;
      if (p && !p.destroyed && p.disconnected) {
        try {
          p.reconnect();
        } catch {}
      }
      if (!isHost && connsRef.current.every((c) => !c || !c.open)) {
        triggerGuestConnect?.();
      }
    };
    const onBeforeUnload = () => {
      try {
        wssRelayRef.current?.publish({
          _from: clientIdRef.current,
          bye: { senderId: clientIdRef.current },
        });
      } catch {}
      try {
        peerRef.current?.destroy();
      } catch {}
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      destroyed = true;
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(keepaliveId);
      if (retryTimer) window.clearTimeout(retryTimer);
      try {
        wssRelayRef.current?.close();
      } catch {}
      wssRelayRef.current = null;
      lastWssPartnerSeenRef.current = 0;
      for (const c of connsRef.current) {
        try {
          c.close();
        } catch {}
      }
      connsRef.current = [];
      partnerPeerIdRef.current = null;
      stopVoiceSession(true);
      try {
        peerRef.current?.destroy();
      } catch {}
      peerRef.current = null;
    };
  }, [syncMode, roomId, isHost, stopVoiceSession, wireMediaCall]);

  // Optional Cloud Relay polling when Upstash Redis is configured
  useEffect(() => {
    if (syncMode !== "cloud" || !roomId) return;
    let active = true;

    fetch("/api/party", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room: roomId,
        member: {
          id: clientIdRef.current,
          name: myNameRef.current,
          role: myRoleRef.current,
          seenAt: Date.now(),
        },
      }),
    }).catch(() => {});

    const timer = window.setInterval(async () => {
      if (!active) return;
      try {
        const res = await fetch(`/api/party?room=${encodeURIComponent(roomId)}`);
        if (!res.ok) return;
        const json = await res.json();
        const st = json.state;
        if (!st) return;

        const others = Object.values(st.members || {}).filter(
          (m: any) => m.id !== clientIdRef.current && Date.now() - m.seenAt < 15000
        ) as any[];
        if (others.length > 0) {
          setPartnerName(others[0].name);
          if (others[0].role === "pookie" || others[0].role === "poriki") {
            setPartnerRole(others[0].role);
          }
          setConnectionStatus(`Connected with ${others[0].name} ❤️`);
        } else {
          setPartnerName(null);
          setPartnerRole(null);
          setConnectionStatus("Waiting for partner...");
        }
        if (st.mascots) {
          Object.values(st.mascots).forEach((mp: any) => {
            if (mp && mp.senderId !== clientIdRef.current && Date.now() - mp.ts < 8000) {
              mascotListenersRef.current.forEach((cb) => cb(mp));
            }
          });
        }

        if (typeof st.partnerControl === "boolean") {
          setPartnerCanControlState(st.partnerControl);
        }
        if (Array.isArray(st.messages)) {
          setMessages(st.messages);
        }
        if (st.playback && st.playback.senderId !== clientIdRef.current) {
          setLatestPlayback(st.playback);
          playbackListenersRef.current.forEach((cb) => cb(st.playback));
        }
        if (st.navTarget?.url && st.navTarget.senderId !== clientIdRef.current) {
          if (st.navTarget.ts > lastNavTsRef.current) {
            lastNavTsRef.current = st.navTarget.ts;
            router.push(st.navTarget.url);
          }
        }
        if (Array.isArray(st.reactions)) {
          for (const r of st.reactions) {
            if (Date.now() - r.ts < 4000) spawnFloatingReaction(r.emoji, r.id);
          }
        }
      } catch {}
    }, 1000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [syncMode, roomId, myName, router, spawnFloatingReaction]);

  // Automatically sync when Host/Controller opens a Player route (/player/...)
  useEffect(() => {
    if (!roomId) return;
    if (!pathname?.startsWith("/player/")) return;
    const canCtrl = isHost || partnerCanControl;
    if (!canCtrl) return;

    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : pathname;

    if (fullUrl === currentRouteUrl) return;
    setCurrentRouteUrl(fullUrl);
    broadcastRaw({
      navTarget: { url: fullUrl, senderId: clientIdRef.current, ts: Date.now() },
    });
  }, [pathname, roomId, isHost, partnerCanControl, currentRouteUrl, broadcastRaw]);

  const createRoom = useCallback(
    (code: string, name?: string, role?: CoupleRole) => {
      const clean = code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      if (!clean) return;
      if (name) setMyName(name);
      const chosenRole = role || myRoleRef.current;
      needsAutoRoleRef.current = false;
      setMyRoleState(chosenRole);
      try {
        localStorage.setItem("pookiem_role", chosenRole);
      } catch {}
      setMessages([]);
      setUnreadCount(0);
      setIsHost(true);
      setRoomId(clean);
      try {
        sessionStorage.setItem(
          "pookiem_active_room",
          JSON.stringify({ roomId: clean, isHost: true, role: chosenRole })
        );
      } catch {}
      recordRoomCreated().catch(() => {});
    },
    [setMyName, recordRoomCreated]
  );

  const joinRoom = useCallback(
    (code: string, name?: string, role?: CoupleRole) => {
      const clean = code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      if (!clean) return;
      if (name) setMyName(name);
      const chosenRole: CoupleRole = role || "pookie";
      needsAutoRoleRef.current = !role;
      setMyRoleState(chosenRole);
      if (role) {
        try {
          localStorage.setItem("pookiem_role", role);
        } catch {}
      }
      setMessages([]);
      setUnreadCount(0);
      setIsHost(false);
      setRoomId(clean);
      try {
        sessionStorage.setItem(
          "pookiem_active_room",
          JSON.stringify({ roomId: clean, isHost: false })
        );
      } catch {}
    },
    [setMyName]
  );

  const leaveRoom = useCallback(() => {
    try {
      wssRelayRef.current?.publish({
        _from: clientIdRef.current,
        bye: { senderId: clientIdRef.current },
      });
    } catch {}
    lastWssPartnerSeenRef.current = 0;
    setRoomId(null);
    setIsHost(false);
    setPartnerName(null);
    setPartnerRole(null);
    partnerPeerIdRef.current = null;
    stopVoiceSession(true);
    latestPartnerMascotRef.current = null;
    setMessages([]);
    setUnreadCount(0);
    setLatestPlayback(null);
    setCurrentRouteUrl(null);
    setSharedFeed({ browsePage: 1, browseMode: "all", shuffleNonce: 0, heroIndex: 0 });
    latestCatalogRef.current = null;
    setCatalogSnapshot(null);
    try {
      sessionStorage.removeItem("pookiem_active_room");
    } catch {}
  }, []);

  const updateSharedFeed = useCallback(
    (partial: Partial<SharedFeedState>) => {
      setSharedFeed((prev) => {
        const next = { ...prev, ...partial };
        broadcastRaw({ feedSync: next });
        return next;
      });
    },
    [broadcastRaw]
  );

  const broadcastCatalog = useCallback(
    (snap: Omit<SharedCatalogSnapshot, "senderId" | "ts">) => {
      if (!roomId) return;
      const full: SharedCatalogSnapshot = {
        ...snap,
        senderId: clientIdRef.current,
        ts: Date.now(),
      };
      latestCatalogRef.current = full;
      broadcastRaw({ catalog: full });
    },
    [roomId, broadcastRaw]
  );

  const setPartnerCanControl = useCallback(
    (val: boolean) => {
      setPartnerCanControlState(val);
      broadcastRaw({ partnerControl: val });
    },
    [broadcastRaw]
  );

  const sendChat = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || !roomId) return;
      const msg: RoomChatMsg = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: myName,
        senderId: clientIdRef.current,
        text: clean,
        ts: Date.now(),
      };
      setMessages((prev) => [...prev.slice(-59), msg]);
      broadcastRaw({ message: msg, typing: false });
    },
    [roomId, myName, broadcastRaw]
  );

  const sendTyping = useCallback(
    (typing: boolean) => {
      broadcastRaw({ typing });
    },
    [broadcastRaw]
  );

  const sendReaction = useCallback(
    (emoji: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      spawnFloatingReaction(emoji, id);
      broadcastRaw({ reaction: { id, emoji, ts: Date.now() } });
    },
    [spawnFloatingReaction, broadcastRaw]
  );

  const broadcastPlayback = useCallback(
    (pb: Omit<RoomPlaybackState, "senderId" | "updatedAt">) => {
      const full: RoomPlaybackState = {
        ...pb,
        updatedAt: Date.now(),
        senderId: clientIdRef.current,
      };
      setLatestPlayback(full);
      broadcastRaw({ playback: full });
    },
    [broadcastRaw]
  );

  const broadcastNavigate = useCallback(
    (url: string, title?: string) => {
      setCurrentRouteUrl(url);
      broadcastRaw({
        navTarget: { url, title, senderId: clientIdRef.current, ts: Date.now() },
      });
    },
    [broadcastRaw]
  );

  const broadcastMascotPose = useCallback(
    (pose: Omit<MascotPose, "senderId" | "ts">) => {
      if (!roomId) return;
      const full: MascotPose = {
        ...pose,
        senderId: clientIdRef.current,
        ts: Date.now(),
      };
      if (syncMode === "cloud") {
        fetch("/api/party", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ room: roomId, mascotPose: full }),
        }).catch(() => {});
        return;
      }
      let sentP2P = false;
      for (const conn of connsRef.current) {
        if (conn && conn.open) {
          try {
            conn.send({ mascotPose: full, _from: clientIdRef.current });
            sentP2P = true;
          } catch {}
        }
      }
      if (!sentP2P && Date.now() - lastWssMascotSentRef.current > 420) {
        lastWssMascotSentRef.current = Date.now();
        wssRelayRef.current?.publish({
          _from: clientIdRef.current,
          mascotPose: full,
        });
      }
    },
    [roomId, syncMode]
  );

  const subscribePlayback = useCallback((cb: (pb: RoomPlaybackState) => void) => {
    playbackListenersRef.current.add(cb);
    return () => {
      playbackListenersRef.current.delete(cb);
    };
  }, []);

  const subscribePartnerMascot = useCallback((cb: (pose: MascotPose) => void) => {
    mascotListenersRef.current.add(cb);
    if (latestPartnerMascotRef.current) {
      cb(latestPartnerMascotRef.current);
    }
    return () => {
      mascotListenersRef.current.delete(cb);
    };
  }, []);

  const sendMascotAction = useCallback(
    (action: MascotActionType) => {
      if (!roomId) return;
      const ev: MascotActionEvent = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        action,
        senderId: clientIdRef.current,
        ts: Date.now(),
      };
      actionListenersRef.current.forEach((cb) => cb(ev));
      broadcastRaw({ mascotAction: ev });
    },
    [roomId, broadcastRaw]
  );

  const subscribeMascotAction = useCallback((cb: (ev: MascotActionEvent) => void) => {
    actionListenersRef.current.add(cb);
    return () => {
      actionListenersRef.current.delete(cb);
    };
  }, []);

  const clearUnread = useCallback(() => setUnreadCount(0), []);

  const toggleMic = useCallback(async () => {
    if (!roomId) return;
    if (micEnabledRef.current) {
      stopVoiceSession(false);
      broadcastRaw({
        voiceState: { micOn: false, senderId: clientIdRef.current },
      });
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError("Mic requires HTTPS or supported browser.");
      return;
    }

    try {
      setVoiceError(null);
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (firstErr: any) {
        const errName = firstErr?.name || "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError" || errName === "SecurityError") {
          throw firstErr;
        }
        // Fallback for older Android WebViews / headsets rejecting strict audio constraints
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      localAudioStreamRef.current = stream;
      localVadCleanupRef.current?.();
      localVadCleanupRef.current = attachVoiceLevelMeter(stream, setIsSpeaking);
      wssVoicePlayerRef.current?.unlock();
      wssMicCleanupRef.current?.();
      wssMicCleanupRef.current = startWssMicCapture(stream, (pcmB64, sr) => {
        const outIce = outgoingCallRef.current?.peerConnection?.iceConnectionState;
        const p2pMediaLive = outIce === "connected" || outIce === "completed";
        if (!p2pMediaLive) {
          wssRelayRef.current?.publish({
            _from: clientIdRef.current,
            voiceFrame: { pcm: pcmB64, sr, senderId: clientIdRef.current },
          });
        }
      });
      setMicEnabled(true);

      const peer = peerRef.current;
      const openConn = connsRef.current.find((c) => c && c.open);
      const targetPeer = openConn?.peer || (openConn ? partnerPeerIdRef.current : null);

      broadcastRaw({
        voiceState: {
          micOn: true,
          peerId: peer?.id,
          senderId: clientIdRef.current,
        },
      });

      // Only place WebRTC media call when partner connection is actually open;
      // otherwise local mic stays armed and auto-dials inside wireConn on join.
      if (peer && !peer.destroyed && !peer.disconnected && targetPeer && openConn) {
        const call = peer.call(targetPeer, stream);
        wireMediaCall(call, "out");
      }
    } catch (err: any) {
      const name = err?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setVoiceError("Mic blocked — allow microphone access in browser settings.");
      } else if (name === "SecurityError") {
        setVoiceError("Mic requires HTTPS connection.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setVoiceError("No microphone found on this device.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setVoiceError("Mic busy in another app — close other calls and retry.");
      } else {
        setVoiceError("Could not start mic — tap to retry.");
      }
      stopVoiceSession(false);
    }
  }, [roomId, isHost, stopVoiceSession, broadcastRaw, attachVoiceLevelMeter, wireMediaCall]);

  return (
    <RoomContext.Provider
      value={{
        roomId,
        isHost,
        myName,
        setMyName,
        myRole,
        setMyRole,
        partnerName,
        partnerRole,
        connectionStatus,
        partnerCanControl,
        setPartnerCanControl,
        canControl: !roomId || isHost || partnerCanControl,
        messages,
        unreadCount,
        clearUnread,
        partnerTyping,
        floatingReactions,
        latestPlayback,
        sharedFeed,
        updateSharedFeed,
        catalogSnapshot,
        broadcastCatalog,
        isPageReload,
        createRoom,
        joinRoom,
        leaveRoom,
        sendChat,
        sendTyping,
        sendReaction,
        broadcastPlayback,
        broadcastNavigate,
        broadcastMascotPose,
        sendMascotAction,
        subscribePlayback,
        subscribePartnerMascot,
        subscribeMascotAction,
        micEnabled,
        partnerMicEnabled,
        isSpeaking,
        partnerSpeaking,
        voiceError,
        toggleMic,
        clientId: clientIdRef.current,
      }}
    >
      {children}
      {/* Persistent accessible audio element for live WebRTC voice chat across routes */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="sr-only" />
    </RoomContext.Provider>
  );
}
