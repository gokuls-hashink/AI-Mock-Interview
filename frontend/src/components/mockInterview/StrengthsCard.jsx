
import { Card } from "antd";

export default function StrengthsCard({ strengths = [] }) {
  return (
    <Card title="Your Strengths">
      {strengths.length ? (
        <ul>
          {strengths.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>No strengths available yet.</p>
      )}
    </Card>
  );
}
