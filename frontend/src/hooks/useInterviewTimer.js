
import { useEffect, useRef, useState } from "react";

export default function useInterviewTimer(
  initialSeconds = 300,
  onComplete
) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!isRunning || seconds <= 0) return;

    const timer = setInterval(() => {
      setSeconds((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, seconds]);

  useEffect(() => {
    if (seconds === 0 && !completedRef.current) {
      completedRef.current = true;
      setIsRunning(false);
      onComplete?.();
    }
  }, [seconds, onComplete]);

  const start = () => setIsRunning(true);
  const pause = () => setIsRunning(false);

  const reset = () => {
    completedRef.current = false;
    setSeconds(initialSeconds);
    setIsRunning(false);
  };

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(
    2,
    "0"
  )}:${String(seconds % 60).padStart(2, "0")}`;

  return {
    seconds,
    formattedTime,
    isRunning,
    start,
    pause,
    reset,
  };
}
