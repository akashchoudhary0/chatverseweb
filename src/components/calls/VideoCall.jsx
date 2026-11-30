"use client";

import { useEffect, useRef, useState } from "react";

import {
  Phone,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";

import CallControls from "./CallControls";

export default function VideoCall({
  call,
  callStatus,
  participant,
  localStream,
  remoteStream,
  isMuted,
  isCameraOff,
  onToggleMute,
  onToggleCamera,
  onEndCall,
}) {
  // ==========================================
  // MEDIA REFERENCES
  // ==========================================

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [duration, setDuration] = useState(0);
  const [playbackBlocked, setPlaybackBlocked] =
    useState(false);

  const isVideoCall = call?.callType === "video";

  const participantName =
    participant?.name || "Unknown User";

  // ==========================================
  // LOCAL VIDEO STREAM
  // ==========================================

  useEffect(() => {
    const element = localVideoRef.current;

    if (!element) return;

    element.srcObject = localStream || null;

    return () => {
      element.srcObject = null;
    };
  }, [localStream, isVideoCall]);

  // ==========================================
  // REMOTE MEDIA STREAM
  // ==========================================

  useEffect(() => {
    const element = isVideoCall
      ? remoteVideoRef.current
      : remoteAudioRef.current;

    if (!element) return;

    let disposed = false;

    element.srcObject = remoteStream || null;

    const playMedia = async () => {
      if (!remoteStream?.getTracks().length) return;

      try {
        await element.play();

        if (!disposed) {
          setPlaybackBlocked(false);
        }
      } catch (error) {
        if (!disposed) {
          setPlaybackBlocked(true);
        }
      }
    };

    remoteStream?.addEventListener(
      "addtrack",
      playMedia
    );

    playMedia();

    return () => {
      disposed = true;

      remoteStream?.removeEventListener(
        "addtrack",
        playMedia
      );

      element.srcObject = null;
    };
  }, [remoteStream, isVideoCall]);

  // ==========================================
  // MANUAL MEDIA PLAYBACK
  // ==========================================

  const resumePlayback = async () => {
    const element = isVideoCall
      ? remoteVideoRef.current
      : remoteAudioRef.current;

    try {
      await element?.play();
      setPlaybackBlocked(false);
    } catch (error) {
      console.error("Playback error:", error);
    }
  };

  // ==========================================
  // CALL DURATION
  // ==========================================

  useEffect(() => {
    if (callStatus !== "connected") return;

    const startedAt = Date.now();

    const timer = setInterval(() => {
      setDuration(
        Math.floor((Date.now() - startedAt) / 1000)
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [callStatus, call?.callId]);

  // ==========================================
  // FORMAT CALL DURATION
  // ==========================================

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor(
      (seconds % 3600) / 60
    );

    const remainingSeconds = seconds % 60;

    const formattedMinutes = String(minutes)
      .padStart(2, "0");

    const formattedSeconds = String(remainingSeconds)
      .padStart(2, "0");

    if (hours > 0) {
      return `${String(hours).padStart(2, "0")}:${formattedMinutes}:${formattedSeconds}`;
    }

    return `${formattedMinutes}:${formattedSeconds}`;
  };

  if (!call) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVideoCall ? "Video call" : "Audio call"}
      className="fixed inset-0 z-[100] flex h-dvh w-full flex-col overflow-hidden bg-[#102e28] text-white"
    >

      {/* ======================================
          VIDEO CALL BACKGROUND
      ====================================== */}

      {isVideoCall && (
        <div className="absolute inset-0 bg-black">

          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-contain"
          />

        </div>
      )}

      {/* ======================================
          CALL HEADER
      ====================================== */}

      <div className="relative z-10 bg-gradient-to-b from-black/70 to-transparent px-5 py-6 text-center">

        <div className="flex items-center justify-center gap-2 text-sm text-gray-300">

          {isVideoCall ? (
            <Video size={17} />
          ) : (
            <Phone size={17} />
          )}

          <span>
            ChatVerse {isVideoCall ? "Video" : "Audio"} Call
          </span>

        </div>

        <h2 className="mt-2 text-xl font-semibold">
          {participantName}
        </h2>

        <p className="mt-1 text-sm text-green-300">

          {callStatus === "connected"
            ? formatDuration(duration)
            : "Connecting..."}

        </p>

      </div>

      {/* ======================================
          AUDIO CALL INTERFACE
      ====================================== */}

      {!isVideoCall && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center">

          <audio
            ref={remoteAudioRef}
            autoPlay
          />

          <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white/10 shadow-xl">

            {participant?.profilePicture ? (
              <img
                src={participant.profilePicture}
                alt={participantName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-6xl font-semibold">
                {participantName.charAt(0).toUpperCase()}
              </span>
            )}

          </div>

          <h2 className="mt-6 text-3xl font-semibold">
            {participantName}
          </h2>

          <p className="mt-3 text-sm text-green-200">
            {callStatus === "connected"
              ? "Audio call connected"
              : "Establishing connection..."}
          </p>

        </div>
      )}

      {/* ======================================
          LOCAL VIDEO PREVIEW
      ====================================== */}

      {isVideoCall && (
        <div className="absolute right-4 top-32 z-20 h-40 w-28 overflow-hidden rounded-2xl border-2 border-white/30 bg-gray-900 shadow-2xl md:right-6 md:h-56 md:w-40">

          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full -scale-x-100 object-cover ${
              isCameraOff ? "invisible" : ""
            }`}
          />

          {isCameraOff && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-900">

              <VideoOff size={28} />

              <span className="text-xs text-gray-300">
                Camera off
              </span>

            </div>
          )}

          <span className="absolute bottom-2 left-2 rounded bg-black/50 px-2 py-1 text-xs">
            You
          </span>

        </div>
      )}

      {/* ======================================
          CONNECTING INDICATOR
      ====================================== */}

      {isVideoCall && callStatus === "connecting" && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4">

          <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-green-400" />

          <p className="text-sm text-gray-200">
            Establishing video connection...
          </p>

        </div>
      )}

      {/* ======================================
          CALL CONTROLS
      ====================================== */}

      <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-4 bg-gradient-to-t from-black/70 to-transparent px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">

        {playbackBlocked && (
          <button
            type="button"
            onClick={resumePlayback}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-900"
          >
            <Volume2 size={18} />
            Enable call audio
          </button>
        )}

        <CallControls
          callType={call.callType}
          localStream={localStream}
          isMuted={isMuted}
          isCameraOff={isCameraOff}
          onToggleMute={onToggleMute}
          onToggleCamera={onToggleCamera}
          onEndCall={onEndCall}
        />

      </div>

    </div>
  );
}