
import {
  CodeOutlined,
  ClockCircleOutlined,
  QuestionCircleOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons";

import { Button, Tag } from "antd";
import styles from "./InterviewCard.module.css";

function InterviewCard({
  language = "Python",
  onStart,
  recommended = false,
}) {
  const isPython = language.toLowerCase() === "python";

  const title = `${language} Technical Interview`;

  const description = isPython
    ? "Test your Python programming knowledge with Lumi, your AI technical interviewer. Practice important concepts and improve your technical interview skills."
    : "Test your Java programming knowledge with Lumi, your AI technical interviewer. Practice core Java concepts, OOP and improve your technical interview skills.";

  return (
    <section className={styles.card}>
      <div className={styles.topSection}>
        <div className={styles.pythonIcon}>
          <CodeOutlined />
        </div>

        {recommended && <Tag color="blue">Recommended</Tag>}
      </div>

      <h3 className={styles.title}>{title}</h3>

      <p className={styles.description}>{description}</p>

      <div className={styles.details}>
        <span>
          <ClockCircleOutlined /> 5 Minutes
        </span>

        <span>
          <QuestionCircleOutlined /> Dynamic Questions
        </span>
      </div>

      <div className={styles.footer}>
        <span className={styles.level}>
          Beginner to Intermediate
        </span>

        <Button type="primary" onClick={onStart}>
          Start Interview <ArrowRightOutlined />
        </Button>
      </div>
    </section>
  );
}

export default InterviewCard;
