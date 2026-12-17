
import { useCallback, useState } from "react";

export default function useMicrophone() {
  const [isMicrophoneOn, setIsMicrophoneOn] = useState(false);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);

  const startMicrophone = useCallback(async () => {
    try {
      setError(null);

      const audioStream =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });

      setStream(audioStream);
      setIsMicrophoneOn(true);

      return audioStream;
    } catch (err) {
      setError("Unable to access your microphone.");
      throw err;
    }
  }, []);

  const stopMicrophone = useCallback(() => {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
    setIsMicrophoneOn(false);
  }, [stream]);

  return {
    stream,
    isMicrophoneOn,
    error,
    startMicrophone,
    stopMicrophone,
  };
}
