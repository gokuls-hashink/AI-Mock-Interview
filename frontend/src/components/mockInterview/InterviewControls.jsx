
import { Button, Space } from "antd";
import {
  AudioOutlined,
  AudioMutedOutlined,
  VideoCameraOutlined,
  VideoCameraAddOutlined,
  PhoneOutlined,
} from "@ant-design/icons";

export default function InterviewControls({
  isMicrophoneOn,
  isCameraOn,
  onToggleMicrophone,
  onToggleCamera,
  onEndInterview,
}) {
  return (
    <Space size="middle">
      <Button
        shape="circle"
        icon={
          isMicrophoneOn ? (
            <AudioOutlined />
          ) : (
            <AudioMutedOutlined />
          )
        }
        onClick={onToggleMicrophone}
      />

      <Button
        shape="circle"
        icon={
          isCameraOn ? (
            <VideoCameraOutlined />
          ) : (
            <VideoCameraAddOutlined />
          )
        }
        onClick={onToggleCamera}
      />

      <Button
        danger
        type="primary"
        icon={<PhoneOutlined />}
        onClick={onEndInterview}
      >
        End Interview
      </Button>
    </Space>
  );
}
