
import {
  VideoCameraOutlined,
  TrophyOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";

import styles from "./InterviewStats.module.css";

function InterviewStats({ data }) {
  const stats = [
    {
      title: "Total Interviews",
      value: data?.totalInterviews ?? 0,
      description: "Interviews completed",
      icon: <VideoCameraOutlined />,
      color: "blue",
    },
    {
      title: "Average Score",
      value: `${data?.averageScore ?? 0}%`,
      description: "Across all interviews",
      icon: <TrophyOutlined />,
      color: "green",
    },
    {
      title: "Practice Time",
      value: data?.practiceTime ?? "0m",
      description: "Total practice duration",
      icon: <ClockCircleOutlined />,
      color: "orange",
    },
  ];

  return (
    <div className={styles.statsGrid}>
      {stats.map((stat) => (
        <div className={styles.statCard} key={stat.title}>
          <div>
            <p className={styles.statTitle}>{stat.title}</p>
            <h2 className={styles.statValue}>{stat.value}</h2>
            <p className={styles.statDescription}>
              {stat.description}
            </p>
          </div>

          <div className={`${styles.statIcon} ${styles[stat.color]}`}>
            {stat.icon}
          </div>
        </div>
      ))}
    </div>
  );
}

export default InterviewStats;
