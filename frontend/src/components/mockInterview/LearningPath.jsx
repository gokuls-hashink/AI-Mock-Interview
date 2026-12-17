
import { Card } from "antd";

export default function LearningPath({
  recommendations = [],
}) {
  return (
    <Card title="Recommended Learning Path">
      {recommendations.length ? (
        <ol>
          {recommendations.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      ) : (
        <p>No recommendations available yet.</p>
      )}
    </Card>
  );
}
