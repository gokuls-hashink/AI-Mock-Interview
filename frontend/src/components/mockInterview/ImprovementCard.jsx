
import { Card } from "antd";

export default function ImprovementCard({ improvements = [] }) {
  return (
    <Card title="Areas to Improve">
      {improvements.length ? (
        <ul>
          {improvements.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>No improvement areas available yet.</p>
      )}
    </Card>
  );
}
