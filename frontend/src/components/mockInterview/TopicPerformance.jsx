
import { Progress } from "antd";

export default function TopicPerformance({ topics = [] }) {
  return (
    <div>
      <h3>Topic Performance</h3>

      {topics.map((item, index) => (
        <div key={`${item.topic}-${index}`} className="topic-score">
          <div className="topic-score-heading">
            <span>{item.topic}</span>
            <strong>{item.score}/100</strong>
          </div>

          <Progress
            percent={Math.max(0, Math.min(100, item.score))}
            showInfo={false}
          />
        </div>
      ))}
    </div>
  );
}
