
import { Button, Space } from "antd";

export default function RecordingControls({
  isRecording,
  onStart,
  onStop,
  onDownload,
}) {
  return (
    <Space>
      {!isRecording ? (
        <Button onClick={onStart}>Start Recording</Button>
      ) : (
        <Button danger onClick={onStop}>
          Stop Recording
        </Button>
      )}

      <Button onClick={onDownload}>Download Recording</Button>
    </Space>
  );
}
