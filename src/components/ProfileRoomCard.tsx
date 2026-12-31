"use client";

import React, { useEffect, useState } from "react";
import {
  Heart,
  Plus,
  Users,
  Shuffle,
  Copy,
  Check,
  Crown,
  LogOut,
  Share2,
  ArrowLeft,
} from "lucide-react";
import { useWatchRoom } from "../context/RoomContext";
import { useAuth } from "../context/AuthContext";

const CUTE_WORDS = ["POOKIE", "HONEY", "SUGAR", "MOCHI", "BERRY", "ANGEL", "CUPID", "STAR"];

function generateRoomCode(): string {
  const word = CUTE_WORDS[Math.floor(Math.random() * CUTE_WORDS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${word}-${num}`;
}

export function RoomSettingsPanel({
  compact = false,
  onLeave,
}: {
  compact?: boolean;
  onLeave?: () => void;
}) {
  const {
    roomId,
    isHost,
    myName,
    setMyName,
    myRole,
    setMyRole,
    partnerName,
    connectionStatus,
    partnerCanControl,
    setPartnerCanControl,
    leaveRoom,
  } = useWatchRoom();

  const [nickname, setNickname] = useState(myName);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNickname(myName);
  }, [myName]);

  if (!roomId) return null;

  const copyInvite = async () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/?join=${encodeURIComponent(roomId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className={compact ? "space-y-1" : ""}>
      {/* Room Header (full card header when shown on Profile; compact invite bar inside modal tab) */}
      {!compact ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1b0a12]/10">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#1b0a12] tracking-wide">
                {roomId}
              </span>
              {isHost && <Crown className="w-3.5 h-3.5 text-[#ff4d7c]" />}
              <button
                type="button"
                onClick={copyInvite}
                className="px-2 py-0.5 rounded-md bg-[#f5eef1] hover:bg-[#eadce1] text-[11px] font-medium text-[#1b0a12]/70 inline-flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3 h-3" />
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <p className="text-xs text-[#1b0a12]/60 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  partnerName ? "bg-[#22c55e]" : "bg-[#ff4d7c] animate-pulse"
                }`}
              />
              <span className="truncate">
                {partnerName
                  ? `Synced with ${partnerName}`
                  : connectionStatus || "Waiting for partner..."}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyInvite}
              className="h-9 px-4 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Share link"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                leaveRoom();
                onLeave?.();
              }}
              className="h-9 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-[#1b0a12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-[#ff4d7c]" />
              <span>{isHost ? "End room" : "Leave"}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pb-3 border-b border-[#1b0a12]/8 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#1b0a12]">Invite partner</p>
            <p className="font-mono text-[11px] font-bold text-[#ff4d7c]">{roomId}</p>
          </div>
          <button
            type="button"
            onClick={copyInvite}
            className="h-9 px-3.5 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Share link"}</span>
          </button>
        </div>
      )}

      {/* Clean Hairline-Separated Room Settings */}
      <div className="divide-y divide-[#1b0a12]/8">
        <div className="py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#1b0a12]">Playback control</p>
            <p className="text-[11px] text-[#1b0a12]/55">
              {partnerCanControl ? "Both can control" : "Only host controls"}
            </p>
          </div>
          {isHost ? (
            <div className="inline-flex p-0.5 rounded-lg bg-[#f5eef1] shrink-0">
              <button
                type="button"
                onClick={() => setPartnerCanControl(true)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  partnerCanControl
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "text-[#1b0a12]/60 hover:text-[#1b0a12]"
                }`}
              >
                Both
              </button>
              <button
                type="button"
                onClick={() => setPartnerCanControl(false)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  !partnerCanControl
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "text-[#1b0a12]/60 hover:text-[#1b0a12]"
                }`}
              >
                Host only
              </button>
            </div>
          ) : (
            <span className="text-xs font-semibold text-[#1b0a12]/70 shrink-0">
              {partnerCanControl ? "Both" : "Host only"}
            </span>
          )}
        </div>

        <div className="py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#1b0a12]">Your display name</p>
            <p className="text-[11px] text-[#1b0a12]/55">Shown in couple chat</p>
          </div>
          <input
            type="text"
            maxLength={24}
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              setMyName(e.target.value || "Pookie");
            }}
            className="w-36 sm:w-44 h-9 px-3 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 text-xs font-semibold text-[#1b0a12] focus:outline-none transition-colors shrink-0"
          />
        </div>

        {isHost && (
          <div className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1b0a12]">Your mascot</p>
              <p className="text-[11px] text-[#1b0a12]/55">
                {myRole === "poriki"
                  ? "Bat (partner is Butterfly)"
                  : "Butterfly (partner is Bat)"}
              </p>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#f5eef1] shrink-0">
              <button
                type="button"
                onClick={() => setMyRole("pookie")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  myRole === "pookie"
                    ? "bg-[#ff4d7c] text-[#fffafc]"
                    : "text-[#1b0a12]/60 hover:text-[#1b0a12]"
                }`}
              >
                Butterfly
              </button>
              <button
                type="button"
                onClick={() => setMyRole("poriki")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  myRole === "poriki"
                    ? "bg-[#1b0a12] text-[#fffafc]"
                    : "text-[#1b0a12]/60 hover:text-[#1b0a12]"
                }`}
              >
                Bat
              </button>
            </div>
          </div>
        )}

        {compact && (
          <div className="pt-3 flex items-center justify-between gap-2">
            <span className="text-xs text-[#1b0a12]/60 flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  partnerName ? "bg-[#22c55e]" : "bg-[#ff4d7c] animate-pulse"
                }`}
              />
              <span>{partnerName ? "Synced live" : "Waiting for partner"}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                leaveRoom();
                onLeave?.();
              }}
              className="h-9 px-3.5 rounded-xl bg-[#f5eef1] hover:bg-[#1b0a12] hover:text-[#fffafc] text-[#1b0a12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-[#ff4d7c]" />
              <span>{isHost ? "End room" : "Leave room"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function WatchTogetherIdlePanel({
  variant = "card",
  bowBadge,
  onCreated,
  onJoined,
}: {
  variant?: "card" | "modal";
  bowBadge?: React.ReactNode;
  onCreated?: () => void;
  onJoined?: () => void;
}) {
  const { user, requireAuth } = useAuth();
  const { myName, myRole, createRoom, joinRoom } = useWatchRoom();

  const [mode, setMode] = useState<"idle" | "create" | "join">("idle");
  const [nickname, setNickname] = useState("");
  const [createCode, setCreateCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setCreateCode(generateRoomCode());
    setNickname(myName);
  }, [myName]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = createCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (cleanCode.length < 3) {
      setErrorMsg("Room code must be at least 3 characters.");
      return;
    }
    requireAuth("Sign in to start a Couple Room", (authedUser) => {
      createRoom(
        cleanCode,
        nickname.trim() || authedUser.name || (myRole === "poriki" ? "Poriki" : "Pookie")
      );
      setMode("idle");
      setErrorMsg("");
      onCreated?.();
    });
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = joinCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (cleanCode.length < 3) {
      setErrorMsg("Enter a valid room code.");
      return;
    }
    requireAuth("Sign in to join a Couple Room", (authedUser) => {
      joinRoom(cleanCode, nickname.trim() || authedUser.name || "Partner");
      setMode("idle");
      setErrorMsg("");
      onJoined?.();
    });
  };

  const isModal = variant === "modal";

  return (
    <div className="space-y-4">
      <div
        className={
          isModal
            ? "flex flex-col items-center text-center space-y-1.5 pt-1"
            : "flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        }
      >
        {isModal && bowBadge && (
          <div className="w-12 h-9 flex items-center justify-center mb-0.5">
            {bowBadge}
          </div>
        )}

        <div className="space-y-1">
          <h3
            className={
              isModal
                ? "text-xl font-bold text-[#1b0a12] tracking-tight"
                : "text-lg font-bold text-[#1b0a12]"
            }
          >
            Watch Together
          </h3>
          <p className="text-xs text-[#1b0a12]/60 leading-relaxed">
            {user
              ? "Start a room or enter your partner's code to watch and talk live."
              : "Sign in to create or join private Couple Rooms."}
          </p>
        </div>

        {!isModal && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                requireAuth("Sign in to create a Couple Room", () => {
                  setMode(mode === "create" ? "idle" : "create");
                });
              }}
              className="h-10 px-5 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#ff4d7c]" strokeWidth={2.5} />
              <span>Create room</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                requireAuth("Sign in to join a Couple Room", () => {
                  setMode(mode === "join" ? "idle" : "join");
                });
              }}
              className="h-10 px-5 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-[#1b0a12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#ff4d7c]" />
              <span>Join room</span>
            </button>
          </div>
        )}
      </div>

      {isModal && mode === "idle" && (
        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setErrorMsg("");
              requireAuth("Sign in to create a Couple Room", () => {
                setMode("create");
              });
            }}
            className="h-11 px-5 rounded-xl bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#ff4d7c]" strokeWidth={2.5} />
            <span>Create room</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMsg("");
              requireAuth("Sign in to join a Couple Room", () => {
                setMode("join");
              });
            }}
            className="h-11 px-5 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-[#1b0a12] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Users className="w-4 h-4 text-[#ff4d7c]" />
            <span>Join room</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#fff1f4] border border-[#ff4d7c]/35 text-xs font-medium text-[#be123c]">
          {errorMsg}
        </div>
      )}

      {mode === "create" && (
        <form
          onSubmit={handleCreate}
          className={
            isModal ? "space-y-3 pt-2 border-t border-[#1b0a12]/10" : "pt-4 border-t border-[#1b0a12]/10"
          }
        >
          <div className={isModal ? "space-y-2.5" : "grid grid-cols-1 sm:grid-cols-3 gap-2.5"}>
            <input
              type="text"
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Your name"
              className="w-full h-10 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 text-xs font-semibold text-[#1b0a12] focus:outline-none transition-colors"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={18}
                value={createCode}
                onChange={(e) => {
                  setCreateCode(e.target.value.toUpperCase());
                  setErrorMsg("");
                }}
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 font-mono text-xs font-bold uppercase text-[#1b0a12] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setCreateCode(generateRoomCode())}
                className="h-10 w-10 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] flex items-center justify-center transition-colors shrink-0"
                title="Random code"
              >
                <Shuffle className="w-4 h-4 text-[#ff4d7c]" />
              </button>
            </div>
            <div className={isModal ? "flex gap-2 pt-1" : "flex"}>
              {isModal && (
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="h-10 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] inline-flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="submit"
                className="flex-1 h-10 px-5 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>Start room</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {mode === "join" && (
        <form
          onSubmit={handleJoin}
          className={
            isModal ? "space-y-3 pt-2 border-t border-[#1b0a12]/10" : "pt-4 border-t border-[#1b0a12]/10"
          }
        >
          <div className={isModal ? "space-y-2.5" : "grid grid-cols-1 sm:grid-cols-3 gap-2.5"}>
            <input
              type="text"
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Your name"
              className="w-full h-10 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 text-xs font-semibold text-[#1b0a12] focus:outline-none transition-colors"
            />
            <input
              type="text"
              maxLength={18}
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase());
                setErrorMsg("");
              }}
              placeholder="Partner's room code"
              autoFocus={isModal}
              className="w-full h-10 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 font-mono text-xs font-bold uppercase text-[#1b0a12] focus:outline-none transition-colors"
            />
            <div className={isModal ? "flex gap-2 pt-1" : "flex"}>
              {isModal && (
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="h-10 px-4 rounded-xl bg-[#f5eef1] hover:bg-[#eadce1] text-xs font-semibold text-[#1b0a12] inline-flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="submit"
                className="flex-1 h-10 px-5 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Join room</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export function ProfileRoomCard() {
  const { roomId } = useWatchRoom();

  return (
    <div className="rounded-3xl bg-[#fffafc] border border-[#1b0a12]/10 shadow-[0_12px_36px_rgba(27,10,18,0.05)] p-5 sm:p-7">
      {roomId ? <RoomSettingsPanel /> : <WatchTogetherIdlePanel variant="card" />}
    </div>
  );
}
