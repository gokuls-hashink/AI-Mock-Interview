
import { useEffect } from "react";

export default function CameraPanel({
  videoRef,
  isCameraOn,
  error,
}) {
  useEffect(() => {
    if (videoRef?.current && isCameraOn) {
      videoRef.current.play().catch(() => {});
    }
  }, [videoRef, isCameraOn]);

  return (
    <div className="camera-panel">
      {isCameraOn ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="camera-video"
        />
      ) : (
        <div className="camera-placeholder">
          <span>Camera is turned off</span>
        </div>
      )}

      {error && <p role="alert">{error}</p>}
    </div>
  );
}
