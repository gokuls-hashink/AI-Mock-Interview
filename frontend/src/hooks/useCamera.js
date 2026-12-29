
import { useCallback, useEffect, useRef, useState } from "react";

export default function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [error, setError] = useState("");

  const startCamera = useCallback(async () => {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not supported by this browser.");
      }

      if (streamRef.current) {
        setIsCameraOn(true);
        return streamRef.current;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraOn(true);

      return stream;
    } catch (err) {
      console.error("Camera access error:", err);

      setError(
        err.message ||
          "Unable to access your camera. Check your browser permissions."
      );

      setIsCameraOn(false);
      return null;
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;

    if (!isCameraOn || !video || !stream) {
      return;
    }

    video.srcObject = stream;

    video.play().catch((err) => {
      console.error("Camera preview playback error:", err);
      setError("The camera is active, but its preview could not be displayed.");
    });
  }, [isCameraOn]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setIsCameraOn(false);
    setError("");
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const toggleCamera = useCallback(() => {
    if (isCameraOn) {
      stopCamera();
    } else {
      startCamera();
    }
  }, [isCameraOn, startCamera, stopCamera]);

  return {
    videoRef,
    streamRef,
    isCameraOn,
    error,
    startCamera,
    stopCamera,
    toggleCamera,
  };
}
