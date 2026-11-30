"use client";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
} from "lucide-react";

export default function CallControls({
  callType,
  isMuted,
  isCameraOff,
  localStream,
  onToggleMute,
  onToggleCamera,
  onEndCall,
}) {
  const isVideoCall = callType === "video";

  return (
    <div className="flex items-center justify-center gap-5 rounded-3xl bg-black/40 px-6 py-5 backdrop-blur-md">

      {/* Microphone Control */}

      <div className="flex flex-col items-center gap-2">

        <button
          type="button"
          onClick={onToggleMute}
          disabled={!localStream}
          aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={isMuted}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40 ${
            isMuted
              ? "bg-white text-gray-900"
              : "bg-white/20 text-white hover:bg-white/30"
          }`}
        >
          {isMuted ? (
            <MicOff size={24} />
          ) : (
            <Mic size={24} />
          )}
        </button>

        <span className="text-xs text-gray-200">
          {isMuted ? "Unmute" : "Mute"}
        </span>

      </div>

      {/* Camera Control */}

      {isVideoCall && (
        <div className="flex flex-col items-center gap-2">

          <button
            type="button"
            onClick={onToggleCamera}
            disabled={!localStream}
            aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
            aria-pressed={isCameraOff}
            className={`flex h-14 w-14 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40 ${
              isCameraOff
                ? "bg-white text-gray-900"
                : "bg-white/20 text-white hover:bg-white/30"
            }`}
          >
            {isCameraOff ? (
              <VideoOff size={24} />
            ) : (
              <Video size={24} />
            )}
          </button>

          <span className="text-xs text-gray-200">
            {isCameraOff ? "Camera on" : "Camera off"}
          </span>

        </div>
      )}

      {/* End Call */}

      <div className="flex flex-col items-center gap-2">

        <button
          type="button"
          onClick={onEndCall}
          aria-label="End call"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 active:scale-95"
        >
          <PhoneOff size={24} />
        </button>

        <span className="text-xs text-gray-200">
          End call
        </span>

      </div>

    </div>
  );
}