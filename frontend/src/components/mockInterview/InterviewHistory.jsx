
import { Table, Tag, Button, Empty } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import styles from "./InterviewHistory.module.css";

function InterviewHistory({ data = [] }) {
  const navigate = useNavigate();

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDuration = (seconds) => {
    const totalSeconds = Number(seconds || 0);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const columns = [
    {
      title: "DATE",
      dataIndex: "date",
      key: "date",
      render: (date) => formatDate(date),
    },
    {
      title: "INTERVIEW",
      dataIndex: "interview",
      key: "interview",
    },
    {
      title: "DURATION",
      dataIndex: "durationSeconds",
      key: "duration",
      render: (duration) => formatDuration(duration),
    },
    {
      title: "SCORE",
      dataIndex: "score",
      key: "score",
      render: (score) =>
        score !== null && score !== undefined ? (
          <span className={styles.score}>{score}%</span>
        ) : (
          <span>-</span>
        ),
    },
    {
      title: "STATUS",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "completed" ? "success" : "default"}>
          {status}
        </Tag>
      ),
    },
    {
      title: "ACTION",
      key: "action",
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/results/${record.sessionId}`)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <section className={styles.historyCard}>
      <div className={styles.heading}>
        <div>
          <h3>Recent Interview History</h3>
          <p>Track your previous interview performance</p>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={data.map((item) => ({
          ...item,
          key: item.sessionId,
        }))}
        pagination={false}
        scroll={{ x: 650 }}
        locale={{
          emptyText: (
            <Empty description="No completed interviews yet" />
          ),
        }}
      />
    </section>
  );
}

export default InterviewHistory;
