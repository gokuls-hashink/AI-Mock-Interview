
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

      // Do not request a second stream if the camera is already active.
      if (streamRef.current) {
        setIsCameraOn(true);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraOn(true);
    } catch (err) {
      console.error("Camera access error:", err);

      setError(
        err.message ||
          "Unable to access your camera. Check your browser permissions."
      );

      setIsCameraOn(false);
    }
  }, []);

  // Attach the stream after React has rendered the video element.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;

    if (!isCameraOn || !video || !stream) {
      return;
    }

    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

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

  // Release the camera when the component unmounts.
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
    isCameraOn,
    error,
    startCamera,
    stopCamera,
    toggleCamera,
  };
}
