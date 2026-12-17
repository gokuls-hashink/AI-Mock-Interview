
import { Progress } from "antd";

export default function OverallScore({ score = 0 }) {
  return (
    <div className="overall-score">
      <h3>Overall Performance</h3>
      <Progress
        type="circle"
        percent={Math.round(score)}
        format={(percent) => `${percent}/100`}
        size={150}
      />
    </div>
  );
}
