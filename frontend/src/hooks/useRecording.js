
import { useRef, useState } from "react";

export default function useRecording() {
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState(null);

  const startRecording = (stream) => {
    if (!stream) {
      throw new Error("A media stream is required to start recording.");
    }

    chunksRef.current = [];

    const recorder = new MediaRecorder(stream);

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || "video/webm",
      });

      const url = URL.createObjectURL(blob);
      setRecordingUrl(url);
    };

    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }

    setIsRecording(false);
  };

  const downloadRecording = () => {
    if (!recordingUrl) return;

    const link = document.createElement("a");
    link.href = recordingUrl;
    link.download = "mock-interview-recording.webm";
    link.click();
  };

  return {
    isRecording,
    recordingUrl,
    startRecording,
    stopRecording,
    downloadRecording,
  };
}
