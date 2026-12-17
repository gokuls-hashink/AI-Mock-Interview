
import { Typography } from "antd";

const { Text } = Typography;

export default function InterviewTimer({ time = "05:00" }) {
  return (
    <div className="interview-timer">
      <Text type="secondary">Time remaining</Text>
      <h2>{time}</h2>
    </div>
  );
}
