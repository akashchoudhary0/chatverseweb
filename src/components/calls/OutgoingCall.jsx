"use client";

import {
  Phone,
  PhoneOff,
  Video,
} from "lucide-react";

export default function OutgoingCall({
  call,
  receiver,
  onCancel,
}) {
  if (!call) return null;

  const receiverName =
    receiver?.name || "Unknown User";

  const isVideoCall = call.callType === "video";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Outgoing call"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-gradient-to-b from-[#075e54] to-[#102e28] p-8 text-center text-white shadow-2xl">

        {/* Call Type */}

        <div className="flex items-center justify-center gap-2 text-sm text-green-100">

          {isVideoCall ? (
            <Video size={18} />
          ) : (
            <Phone size={18} />
          )}

          <span>
            Outgoing {isVideoCall ? "video" : "audio"} call
          </span>

        </div>

        {/* Receiver Avatar */}

        <div className="relative mx-auto mt-10 flex h-28 w-28 items-center justify-center">

          <div className="absolute inset-0 animate-ping rounded-full bg-green-400/20 motion-reduce:animate-none" />

          <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white/10">

            {receiver?.profilePicture ? (
              <img
                src={receiver.profilePicture}
                alt={receiverName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-5xl font-semibold">
                {receiverName.charAt(0).toUpperCase()}
              </span>
            )}

          </div>

        </div>

        {/* Receiver Information */}

        <h2 className="mt-6 text-2xl font-semibold">
          {receiverName}
        </h2>

        <p className="mt-2 animate-pulse text-sm text-green-100 motion-reduce:animate-none">
          Ringing...
        </p>

        {/* Cancel Call */}

        <div className="mt-12 flex flex-col items-center gap-3">

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel call"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 transition hover:bg-red-700 active:scale-95"
          >
            <PhoneOff size={27} />
          </button>

          <span className="text-sm text-gray-200">
            Cancel
          </span>

        </div>

        <p className="mt-10 text-xs text-white/40">
          ChatVerse
        </p>

      </div>
    </div>
  );
}