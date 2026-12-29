
import { useEffect, useState } from "react";
import { Button, Spin, message } from "antd";
import {
  ArrowRightOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import Header from "../../../components/common/Header/Header";
import Sidebar from "../../../components/common/Sidebar/Sidebar";

import InterviewStats from "../../../components/mockInterview/InterviewStats";
import InterviewCard from "../../../components/mockInterview/InterviewCard";
import InterviewHistory from "../../../components/mockInterview/InterviewHistory";

import { getDashboardData } from "../../../services/interviewService";

import styles from "./MockInterviewDashboard.module.css";

function MockInterviewDashboard() {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleStartInterview = (language = "python") => {
    navigate(`/live-interview?language=${language}`);
  };

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        const data = await getDashboardData("test-learner-001");

        if (isMounted) {
          setDashboardData(data);
        }
      } catch (error) {
        console.error("Dashboard loading error:", error);

        if (isMounted) {
          message.error("Unable to load dashboard information.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className={styles.layout}>
      <Sidebar />

      <div className={styles.mainArea}>
        <Header />

        <main className={styles.content}>
          <section className={styles.welcomeBanner}>
            <div className={styles.welcomeContent}>
              <span className={styles.welcomeLabel}>
                <ThunderboltOutlined /> AI MOCK INTERVIEW
              </span>

              <h1>Welcome back, Learner!</h1>

              <p>
                Practice your technical skills, improve your confidence
                and get interview-ready with Lumi.
              </p>

              <Button
                type="primary"
                size="large"
                onClick={() => handleStartInterview("python")}
              >
                Start Interview <ArrowRightOutlined />
              </Button>
            </div>

            <div className={styles.bannerDecoration}>
              <div className={styles.bannerCircle}>
                <ThunderboltOutlined />
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>Your Interview Overview</h2>
                <p>Monitor your practice and progress</p>
              </div>
            </div>

            {loading ? (
              <Spin />
            ) : (
              <InterviewStats data={dashboardData} />
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>Recommended Interviews</h2>
                <p>Choose a programming language to practise with Lumi</p>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "20px",
              }}
            >
              <InterviewCard
                language="Python"
                recommended
                onStart={() => handleStartInterview("python")}
              />

              <InterviewCard
                language="Java"
                onStart={() => handleStartInterview("java")}
              />
            </div>
          </section>

          <section className={styles.section}>
            {loading ? (
              <Spin />
            ) : (
              <InterviewHistory
                data={dashboardData?.recentInterviews || []}
              />
            )}
          </section>

          <footer className={styles.footer}>
            © 2026 TeachGrid. All rights reserved.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default MockInterviewDashboard;
