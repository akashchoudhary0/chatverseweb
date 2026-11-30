"use client";

import { useState, useRef, useEffect } from "react";

// WebRTC network configuration
const RTC_CONFIG = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
    {
      urls: "stun:stun1.l.google.com:19302",
    },
  ],
};

export default function useWebRTC(socket, currentUserId) {
  // ==========================================
  // CALL STATES
  // ==========================================

  const [call, setCall] = useState(null);
  const [callStatus, setCallStatus] = useState("idle");
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callError, setCallError] = useState("");

  // ==========================================
  // REFERENCES
  // ==========================================

  const callRef = useRef(null);
  const statusRef = useRef("idle");

  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);

  const pendingCandidatesRef = useRef([]);
  const generationRef = useRef(0);

  // ==========================================
  // UPDATE CALL STATE
  // ==========================================

  const updateStatus = (status) => {
    statusRef.current = status;
    setCallStatus(status);
  };

  const updateCall = (data) => {
    callRef.current = data;
    setCall(data);
  };

  // ==========================================
  // CLEANUP CALL RESOURCES
  // ==========================================

  const cleanupCall = () => {
    generationRef.current++;

    if (peerConnectionRef.current) {
      const pc = peerConnectionRef.current;

      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;

      pc.close();

      peerConnectionRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current
        .getTracks()
        .forEach((track) => track.stop());
    }

    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingCandidatesRef.current = [];

    setLocalStream(null);
    setRemoteStream(null);

    setIsMuted(false);
    setIsCameraOff(false);

    updateCall(null);
    updateStatus("idle");
  };

  // ==========================================
  // GET CAMERA AND MICROPHONE
  // ==========================================

  const getLocalStream = async (callType) => {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera and microphone require HTTPS or localhost"
      );
    }

    const generation = generationRef.current;

    const stream =
      await navigator.mediaDevices.getUserMedia({
        audio: true,

        video:
          callType === "video"
            ? {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: "user",
              }
            : false,
      });

    // The call may have ended while permission was pending
    if (generation !== generationRef.current) {
      stream.getTracks().forEach((track) => track.stop());

      throw new Error("Call is no longer active");
    }

    localStreamRef.current = stream;

    setLocalStream(stream);

    return stream;
  };

  // ==========================================
  // CREATE PEER CONNECTION
  // ==========================================

  const createPeerConnection = (callId) => {
    if (peerConnectionRef.current) {
      return peerConnectionRef.current;
    }

    const pc = new RTCPeerConnection(RTC_CONFIG);

    peerConnectionRef.current = pc;

    const stream = new MediaStream();

    remoteStreamRef.current = stream;
    setRemoteStream(stream);

    // Send local ICE candidates
    pc.onicecandidate = (event) => {
      if (
        event.candidate &&
        socket.connected &&
        callRef.current?.callId === callId
      ) {
        socket.emit("call:ice-candidate", {
          callId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    // Receive remote audio/video tracks
    pc.ontrack = (event) => {
      const exists = stream
        .getTracks()
        .some((track) => track.id === event.track.id);

      if (!exists) {
        stream.addTrack(event.track);
      }
    };

    // Monitor connection state
    pc.onconnectionstatechange = () => {
      if (peerConnectionRef.current !== pc) return;

      console.log(
        "WebRTC connection:",
        pc.connectionState
      );

      if (pc.connectionState === "connected") {
    updateStatus("connected");

    if (
        socket.connected &&
        callRef.current?.callId === callId
    ) {
        socket.emit("call:connected", {
            callId,
        });
    }
}
      if (pc.connectionState === "failed") {
        setCallError("Media connection failed");

        socket.emit("call:end", { callId });

        cleanupCall();
      }
    };

    return pc;
  };

  // ==========================================
  // ADD LOCAL MEDIA TRACKS
  // ==========================================

  const addLocalTracks = (pc, stream) => {
    stream.getTracks().forEach((track) => {
      const exists = pc
        .getSenders()
        .some((sender) => sender.track?.id === track.id);

      if (!exists) {
        pc.addTrack(track, stream);
      }
    });
  };

  // ==========================================
  // PROCESS QUEUED ICE CANDIDATES
  // ==========================================

  const flushPendingCandidates = async (pc) => {
    const candidates = pendingCandidatesRef.current;

    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      if (peerConnectionRef.current !== pc) return;

      try {
        await pc.addIceCandidate(candidate);
      } catch (error) {
        console.error("ICE candidate error:", error);
      }
    }
  };

  // ==========================================
  // INITIATE CALL
  // ==========================================

  const startCall = (conversationId, callType) => {
    if (statusRef.current !== "idle") return;

    if (!socket?.connected) {
      setCallError("Socket is not connected");
      return;
    }

    setCallError("");

    updateStatus("initiating");

    socket.emit("call:initiate", {
      conversationId,
      callType,
    });
  };

  // ==========================================
  // ACCEPT CALL
  // ==========================================

  const acceptCall = () => {
    const currentCall = callRef.current;

    if (
      !currentCall ||
      statusRef.current !== "incoming" ||
      !socket?.connected
    ) {
      return;
    }

    updateStatus("connecting");

    socket.emit("call:accept", {
      callId: currentCall.callId,
    });
  };

  // ==========================================
  // REJECT CALL
  // ==========================================

  const rejectCall = () => {
    const currentCall = callRef.current;

    if (!currentCall) return;

    if (socket.connected) {
      socket.emit("call:reject", {
        callId: currentCall.callId,
      });
    }

    cleanupCall();
  };

  // ==========================================
  // END OR CANCEL CALL
  // ==========================================

  const endCall = () => {
    const currentCall = callRef.current;

    if (!currentCall) return;

    if (socket.connected) {
      if (statusRef.current === "outgoing") {
        socket.emit("call:cancel", {
          callId: currentCall.callId,
        });
      } else if (statusRef.current === "incoming") {
        socket.emit("call:reject", {
          callId: currentCall.callId,
        });
      } else {
        socket.emit("call:end", {
          callId: currentCall.callId,
        });
      }
    }

    cleanupCall();
  };

  // ==========================================
  // MICROPHONE CONTROL
  // ==========================================

  const toggleMute = () => {
    const track =
      localStreamRef.current?.getAudioTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setIsMuted(!track.enabled);
  };

  // ==========================================
  // CAMERA CONTROL
  // ==========================================

  const toggleCamera = () => {
    const track =
      localStreamRef.current?.getVideoTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setIsCameraOff(!track.enabled);
  };

  // ==========================================
  // SOCKET EVENT LISTENERS
  // ==========================================

  useEffect(() => {
    if (!socket || !currentUserId) return;

    const isCurrentCall = (callId) =>
      callRef.current?.callId === callId;

    const failCall = (error, callId) => {
      if (!isCurrentCall(callId)) return;

      console.error("WebRTC error:", error);

      setCallError(
        error.message || "Failed to establish call"
      );

      if (socket.connected) {
        socket.emit("call:end", { callId });
      }

      cleanupCall();
    };

    // Incoming call
    const handleIncoming = (data) => {
      if (statusRef.current !== "idle") return;

      setCallError("");

      updateCall(data);
      updateStatus("incoming");
    };

    // Outgoing call
    const handleOutgoing = (data) => {
      updateCall(data);
      updateStatus("outgoing");
    };

    // Call accepted
    const handleAccepted = async (data) => {
      if (!isCurrentCall(data.callId)) return;

      updateCall(data);
      updateStatus("connecting");

      // Only caller creates the initial SDP offer
      if (String(data.callerId) !== String(currentUserId)) {
        return;
      }

      try {
        const stream = await getLocalStream(data.callType);

        if (!isCurrentCall(data.callId)) return;

        const pc = createPeerConnection(data.callId);

        addLocalTracks(pc, stream);

        const offer = await pc.createOffer();

        await pc.setLocalDescription(offer);

        if (!isCurrentCall(data.callId)) return;

        socket.emit("call:offer", {
          callId: data.callId,
          offer: pc.localDescription.toJSON(),
        });
      } catch (error) {
        failCall(error, data.callId);
      }
    };

    // Receive SDP offer
    const handleOffer = async ({ callId, offer }) => {
      if (!isCurrentCall(callId)) return;

      try {
        const stream = await getLocalStream(
          callRef.current.callType
        );

        if (!isCurrentCall(callId)) return;

        const pc = createPeerConnection(callId);

        addLocalTracks(pc, stream);

        await pc.setRemoteDescription(offer);

        await flushPendingCandidates(pc);

        const answer = await pc.createAnswer();

        await pc.setLocalDescription(answer);

        if (!isCurrentCall(callId)) return;

        socket.emit("call:answer", {
          callId,
          answer: pc.localDescription.toJSON(),
        });
      } catch (error) {
        failCall(error, callId);
      }
    };

    // Receive SDP answer
    const handleAnswer = async ({ callId, answer }) => {
      if (!isCurrentCall(callId)) return;

      const pc = peerConnectionRef.current;

      if (!pc) return;

      try {
        await pc.setRemoteDescription(answer);

        await flushPendingCandidates(pc);
      } catch (error) {
        failCall(error, callId);
      }
    };

    // Receive ICE candidates
    const handleIceCandidate = async ({
      callId,
      candidate,
    }) => {
      if (!isCurrentCall(callId)) return;

      const pc = peerConnectionRef.current;

      // Wait until remote description is available
      if (!pc || !pc.remoteDescription) {
        if (pendingCandidatesRef.current.length < 500) {
          pendingCandidatesRef.current.push(candidate);
        }

        return;
      }

      try {
        await pc.addIceCandidate(candidate);
      } catch (error) {
        console.error("ICE candidate error:", error);
      }
    };

    // Terminal call events
    const handleFinished = (data) => {
      if (!isCurrentCall(data.callId)) return;

      cleanupCall();
    };

    const handleBusy = () => {
      if (statusRef.current !== "initiating") return;

      setCallError("User is busy");

      cleanupCall();
    };

    const handleUnavailable = () => {
      if (statusRef.current !== "initiating") return;

      setCallError("User is currently offline");

      cleanupCall();
    };

    const handleError = (data) => {
    const message =
        data?.message || "Call error";

    setCallError(message);

    if (statusRef.current === "initiating") {
        cleanupCall();
        return;
    }

    if (
        statusRef.current === "connecting" &&
        message === "Call is no longer available"
    ) {
        cleanupCall();
    }
};

    const handleDisconnect = () => {
      if (statusRef.current !== "idle") {
        setCallError("Connection to server lost");

        cleanupCall();
      }
    };

    // Register all listeners
    const listeners = {
      "call:incoming": handleIncoming,
      "call:outgoing": handleOutgoing,
      "call:accepted": handleAccepted,
      "call:offer": handleOffer,
      "call:answer": handleAnswer,
      "call:ice-candidate": handleIceCandidate,
      "call:rejected": handleFinished,
      "call:cancelled": handleFinished,
      "call:ended": handleFinished,
      "call:missed": handleFinished,
      "call:dismissed": handleFinished,
      "call:busy": handleBusy,
      "call:unavailable": handleUnavailable,
      "call:error": handleError,
      disconnect: handleDisconnect,
    };

    Object.entries(listeners).forEach(
      ([event, handler]) => {
        socket.on(event, handler);
      }
    );

    // Remove listeners when component unmounts
    return () => {
      Object.entries(listeners).forEach(
        ([event, handler]) => {
          socket.off(event, handler);
        }
      );

      const activeCall = callRef.current;

      if (activeCall && socket.connected) {
        const event =
          statusRef.current === "incoming"
            ? "call:reject"
            : statusRef.current === "outgoing"
              ? "call:cancel"
              : "call:end";

        socket.emit(event, {
          callId: activeCall.callId,
        });
      }

      cleanupCall();
    };
  }, [socket, currentUserId]);

  // ==========================================
  // EXPOSE HOOK FUNCTIONALITY
  // ==========================================

  return {
    call,
    callStatus,

    localStream,
    remoteStream,

    isMuted,
    isCameraOff,
    callError,

    startCall,
    acceptCall,
    rejectCall,
    endCall,

    toggleMute,
    toggleCamera,

    clearCallError: () => setCallError(""),
  };
}