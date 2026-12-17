
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Spin, message } from "antd";
import {
  ArrowLeftOutlined,
  AudioOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ExclamationCircleOutlined,
  BookOutlined,
  ReadOutlined,
} from "@ant-design/icons";

import Header from "../../../components/common/Header/Header";
import Sidebar from "../../../components/common/Sidebar/Sidebar";

import {
  getInterview,
  getInterviewEvaluation,
} from "../../../services/interviewService";

import styles from "./InterviewResults.module.css";

function toArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|•/)
      .map((item) => item.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
  }

  return [];
}

function normalizeTopics(value) {
  if (Array.isArray(value)) {
    return value.map((item) => ({
      topic: item.topic || "Python",
      score: Number(item.score) || 0,
      feedback: item.feedback || "",
    }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).map(([topic, score]) => ({
      topic,
      score: Number(
        typeof score === "object" ? score.score : score
      ) || 0,
      feedback:
        typeof score === "object" ? score.feedback || "" : "",
    }));
  }

  return [];
}

function unwrapEvaluation(response) {
  if (!response) return null;

  // Supports an API response that wraps the evaluation.
  if (response.evaluation) return response.evaluation;
  if (response.data?.evaluation) return response.data.evaluation;

  return response;
}

function InterviewResults() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId } = useParams();

  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState(
    unwrapEvaluation(location.state?.evaluation)
  );
  const [answers, setAnswers] = useState(
    location.state?.answers || []
  );
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadResults() {
      if (!sessionId) {
        setError("The interview session ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [interviewResponse, evaluationResponse] =
          await Promise.all([
            getInterview(sessionId),
            getInterviewEvaluation(sessionId),
          ]);

        if (!active) return;

        const interview =
          interviewResponse?.interview || interviewResponse;

        const fetchedAnswers = interview?.answers || [];

        const fetchedEvaluation =
          unwrapEvaluation(evaluationResponse);

        setAnswers(fetchedAnswers);

        if (fetchedEvaluation) {
          setEvaluation(fetchedEvaluation);
        } else {
          setError(
            "No evaluation has been saved for this interview session."
          );
        }
      } catch (err) {
        if (!active) return;

        console.error("Unable to load interview results:", err);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load this interview's results."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResults();

    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleRetake = () => {
    navigate("/live-interview");
  };

  const handleDashboard = () => {
    navigate("/dashboard");
  };

  if (loading) {
    return (
      <div className={styles.layout}>
        <Sidebar />
        <div className={styles.mainArea}>
          <Header />
          <main className={styles.content}>
            <div style={{ padding: 60, textAlign: "center" }}>
              <Spin size="large" />
              <p>Loading your interview evaluation...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (error || !evaluation) {
    return (
      <div className={styles.layout}>
        <Sidebar />
        <div className={styles.mainArea}>
          <Header />
          <main className={styles.content}>
            <button
              className={styles.backLink}
              onClick={handleDashboard}
              type="button"
            >
              <ArrowLeftOutlined />
              Back to Mock Interview
            </button>

            <div
              style={{
                padding: 28,
                marginTop: 20,
                border: "1px solid #fecaca",
                borderRadius: 12,
                background: "#fff",
              }}
            >
              <h2>Evaluation unavailable</h2>
              <p>{error || "No evaluation was found."}</p>
              <Button type="primary" onClick={handleDashboard}>
                Back to Dashboard
              </Button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const overallScore = Math.max(
    0,
    Math.min(100, Number(evaluation.overallScore) || 0)
  );

  const topicScores = normalizeTopics(evaluation.topicScores);
  const strengths = toArray(evaluation.strengths);
  const improvements = toArray(evaluation.improvements);
  const recommendations = toArray(evaluation.recommendations);

  const scoreLabel =
    overallScore >= 90
      ? "Excellent"
      : overallScore >= 75
        ? "Good understanding"
        : overallScore >= 60
          ? "Developing understanding"
          : overallScore >= 40
            ? "Needs improvement"
            : "More practice required";

  return (
    <div className={styles.layout}>
      <Sidebar />

      <div className={styles.mainArea}>
        <Header />

        <main className={styles.content}>
          <button
            className={styles.backLink}
            onClick={handleDashboard}
            type="button"
          >
            <ArrowLeftOutlined />
            Back to Mock Interview
          </button>

          <section className={styles.summaryBanner}>
            <div className={styles.summaryContent}>
              <span className={styles.eyebrow}>
                INTERVIEW EVALUATION SUMMARY
              </span>

              <h1>Python Technical Interview Results</h1>

              <p className={styles.summaryDescription}>
                This evaluation was generated from the answers saved
                during this interview session.
              </p>

              <p>
                <strong>Session ID:</strong> {sessionId}
              </p>

              <div className={styles.summaryActions}>
                <Button
                  type="primary"
                  icon={<AudioOutlined />}
                  onClick={handleRetake}
                >
                  Retake Interview
                </Button>

                <Button onClick={handleDashboard}>
                  Back to Dashboard
                </Button>
              </div>
            </div>

            <div className={styles.overallScoreCard}>
              <span>Overall technical score</span>

              <div className={styles.scoreValue}>
                {overallScore} <small>/ 100</small>
              </div>

              <span className={styles.scoreStatus}>
                {scoreLabel}
              </span>
            </div>
          </section>

          {evaluation.feedback && (
            <section
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 20,
                marginTop: 20,
              }}
            >
              <h2 style={{ fontSize: 19, marginBottom: 12 }}>
  Overall feedback
</h2>
              <p style={{ lineHeight: 1.7, marginBottom: 0 }}>
                {evaluation.feedback}
              </p>
            </section>
          )}

          <section className={styles.resultsGrid}>
            <div className={styles.topicCard}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>Topic-wise performance</h2>
                  <p>
                    Scores are based on the topics covered in this session.
                  </p>
                </div>

                <span className={styles.topicCount}>
                  {topicScores.length} Topics
                </span>
              </div>

              <div className={styles.topicList}>
                {topicScores.length === 0 ? (
                  <p>No topic-wise scores were returned.</p>
                ) : (
                  topicScores.map((item, index) => (
                    <div className={styles.topicItem} key={`${item.topic}-${index}`}>
                      <div className={styles.topicInfo}>
                        <span>{item.topic}</span>

                        <strong
                          className={
                            item.score < 70
                              ? styles.lowScore
                              : styles.normalScore
                          }
                        >
                          {item.score}/100
                        </strong>
                      </div>

                      <div className={styles.progressTrack}>
                        <div
                          className={`${styles.progressBar} ${
                            item.score < 70 ? styles.warningBar : ""
                          }`}
                          style={{
                            width: `${item.score}%`,
                          }}
                        />
                      </div>

                      {item.feedback && (
                        <p style={{ marginTop: 6, color: "#64748b" }}>
                          {item.feedback}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className={styles.feedbackColumn}>
              <div className={styles.feedbackCard}>
                <div className={styles.feedbackHeading}>
                  <span className={styles.strengthIcon}>
                    <CheckCircleOutlined />
                  </span>
                  <h2>Strengths</h2>
                </div>

                <ul className={styles.feedbackList}>
                  {strengths.length ? (
                    strengths.map((item, index) => (
                      <li key={`${item}-${index}`}>
                        <CheckOutlined className={styles.checkIcon} />
                        <span>{item}</span>
                      </li>
                    ))
                  ) : (
                    <li>No specific strengths were identified.</li>
                  )}
                </ul>
              </div>

              <div className={styles.feedbackCard}>
                <div className={styles.feedbackHeading}>
                  <span className={styles.improvementIcon}>
                    <ExclamationCircleOutlined />
                  </span>
                  <h2>Areas requiring improvement</h2>
                </div>

                <ul className={styles.feedbackList}>
                  {improvements.length ? (
                    improvements.map((item, index) => (
                      <li key={`${item}-${index}`}>
                        <span className={styles.warningArrow}>›</span>
                        <span>{item}</span>
                      </li>
                    ))
                  ) : (
                    <li>No specific improvement areas were returned.</li>
                  )}
                </ul>
              </div>
            </div>
          </section>

          <section className={styles.learningCard}>
            <div className={styles.learningHeading}>
              <div className={styles.learningTitle}>
                <span className={styles.learningIcon}>
                  <BookOutlined />
                </span>

                <div>
                  <h2>Recommended learning path</h2>
                  <p>
                    Recommendations generated from this interview's answers.
                  </p>
                </div>
              </div>

              <span className={styles.practiceLabel}>
                <AudioOutlined />
                Practice Focused Topics
              </span>
            </div>

            <div className={styles.recommendationGrid}>
              {recommendations.length ? (
                recommendations.map((item, index) => (
                  <div
                    className={styles.recommendationItem}
                    key={`${item}-${index}`}
                  >
                    <span className={styles.recommendationIcon}>
                      {index % 2 === 0 ? <ReadOutlined /> : <BookOutlined />}
                    </span>
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <p>No learning recommendations were returned.</p>
              )}
            </div>
          </section>

          {/* Actual transcript for this session */}
          <section
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              marginTop: 20,
            }}
          >
            <h2 style={{ fontSize: 20, marginBottom: 10 }}>
  Interview transcript
</h2>
            <p style={{ color: "#64748b" }}>
              Questions and answers saved for this interview session.
            </p>

            {answers.length === 0 ? (
              <p>No saved transcript is available.</p>
            ) : (
              answers.map((item, index) => (
                <div
                  key={item.id || `${item.questionNumber}-${index}`}
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    padding: "16px 0",
                  }}
                >
                  <strong style={{ color: "#315bea" }}>
                    Lumi – Question {item.questionNumber || index + 1}
                  </strong>

                  <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {item.question}
                  </p>

                  <strong>Your Answer</strong>

                  <p
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                      marginBottom: 0,
                    }}
                  >
                    {item.answer}
                  </p>
                </div>
              ))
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

export default InterviewResults;
