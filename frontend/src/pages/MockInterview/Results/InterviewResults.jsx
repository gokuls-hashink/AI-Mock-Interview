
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
  DownloadOutlined,
  VideoCameraOutlined,
  DownOutlined,
  UpOutlined,
} from "@ant-design/icons";

import Header from "../../../components/common/Header/Header";
import Sidebar from "../../../components/common/Sidebar/Sidebar";

import {
  getInterview,
  getInterviewEvaluation,
  getInterviewRecording,
} from "../../../services/interviewService";

import styles from "./InterviewResults.module.css";

function toArray(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item || "").trim())
      .filter(Boolean);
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
      topic: item.topic || "General",
      score: Number(item.score) || 0,
      feedback: item.feedback || "",
    }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).map(([topic, score]) => ({
      topic,
      score:
        Number(typeof score === "object" ? score.score : score) || 0,
      feedback:
        typeof score === "object" ? score.feedback || "" : "",
    }));
  }

  return [];
}

function unwrapEvaluation(response) {
  if (!response) return null;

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

  // Recording state
  const [recordingLoading, setRecordingLoading] = useState(true);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [recordingAvailable, setRecordingAvailable] = useState(false);

  // Transcript expansion state
  const [showFullTranscript, setShowFullTranscript] = useState(false);

  // Load interview evaluation and transcript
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
        if (active) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      active = false;
    };
  }, [sessionId]);

  // Load recording only if one was saved for this session.
  useEffect(() => {
    let active = true;
    let objectUrl = "";

    async function loadRecording() {
      setRecordingLoading(true);
      setRecordingAvailable(false);
      setRecordingUrl("");

      try {
        console.log("Checking recording for session:", sessionId);

        const recordingBlob = await getInterviewRecording(sessionId);

        if (!(recordingBlob instanceof Blob)) {
          throw new Error("The server did not return a video file.");
        }

        if (recordingBlob.size === 0) {
          throw new Error("The recording file is empty.");
        }

        const videoBlob = recordingBlob.type
          ? recordingBlob
          : new Blob([recordingBlob], {
              type: "video/webm",
            });

        objectUrl = URL.createObjectURL(videoBlob);

        if (active) {
          setRecordingUrl(objectUrl);
          setRecordingAvailable(true);

          console.log("Recording loaded successfully:", {
            sessionId,
            size: videoBlob.size,
            type: videoBlob.type,
          });
        } else {
          URL.revokeObjectURL(objectUrl);
          objectUrl = "";
        }
      } catch (err) {
        // A 404 is expected when no recording was saved.
        if (err.response?.status === 404) {
          console.info(
            "No recording is available for this interview session."
          );
        } else {
          console.error("Unable to load interview recording:", err);
        }

        if (active) {
          setRecordingAvailable(false);
          setRecordingUrl("");
        }
      } finally {
        if (active) {
          setRecordingLoading(false);
        }
      }
    }

    if (sessionId) {
      loadRecording();
    } else {
      setRecordingLoading(false);
    }

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [sessionId]);

  const handleRetake = () => {
    navigate("/live-interview");
  };

  const handleDashboard = () => {
    navigate("/dashboard");
  };

  const handleDownloadRecording = () => {
    if (!recordingUrl) {
      message.error("Recording is not available.");
      return;
    }

    const link = document.createElement("a");
    link.href = recordingUrl;
    link.download = `interview-${sessionId}.webm`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleTranscriptToggle = () => {
    setShowFullTranscript((previous) => !previous);
  };

  if (loading) {
    return (
      <div className={styles.layout}>
        <Sidebar />

        <div className={styles.mainArea}>
          <Header />

          <main className={styles.content}>
            <div className={styles.loadingState}>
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

            <div className={styles.errorCard}>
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

          <div className={styles.resultsLayout}>
            {/* LEFT PANEL: Evaluation */}
            <div className={styles.evaluationPanel}>
              {/* Evaluation Summary */}
              <section className={styles.summaryBanner}>
                <div className={styles.summaryContent}>
                  <span className={styles.eyebrow}>
                    INTERVIEW EVALUATION SUMMARY
                  </span>

                  <h1>
                    {evaluation.interviewType ||
                      "Technical Interview Results"}
                  </h1>

                  <p className={styles.summaryDescription}>
                    This evaluation was generated from the answers
                    saved during this interview session.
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

              {/* Overall Feedback */}
              {evaluation.feedback && (
                <section className={styles.feedbackSummary}>
                  <h2>Overall Feedback</h2>
                  <p>{evaluation.feedback}</p>
                </section>
              )}

              {/* Topic-wise Performance */}
              <section className={styles.topicCard}>
                <div className={styles.cardHeading}>
                  <div>
                    <h2>Topic-wise Performance</h2>
                    <p>
                      Scores are based on the topics covered in this
                      session.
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
                      <div
                        className={styles.topicItem}
                        key={`${item.topic}-${index}`}
                      >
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
                              item.score < 70
                                ? styles.warningBar
                                : ""
                            }`}
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(100, item.score)
                              )}%`,
                            }}
                          />
                        </div>

                        {item.feedback && (
                          <p className={styles.topicFeedback}>
                            {item.feedback}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Strengths and Improvements */}
              <div className={styles.feedbackColumn}>
                <section className={styles.feedbackCard}>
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
                          <CheckOutlined
                            className={styles.checkIcon}
                          />
                          <span>{item}</span>
                        </li>
                      ))
                    ) : (
                      <li>
                        No specific strengths were identified.
                      </li>
                    )}
                  </ul>
                </section>

                <section className={styles.feedbackCard}>
                  <div className={styles.feedbackHeading}>
                    <span className={styles.improvementIcon}>
                      <ExclamationCircleOutlined />
                    </span>

                    <h2>Areas Requiring Improvement</h2>
                  </div>

                  <ul className={styles.feedbackList}>
                    {improvements.length ? (
                      improvements.map((item, index) => (
                        <li key={`${item}-${index}`}>
                          <span className={styles.warningArrow}>
                            ›
                          </span>
                          <span>{item}</span>
                        </li>
                      ))
                    ) : (
                      <li>
                        No specific improvement areas were returned.
                      </li>
                    )}
                  </ul>
                </section>
              </div>

              {/* Recommended Learning Path */}
              <section className={styles.learningCard}>
                <div className={styles.learningHeading}>
                  <div className={styles.learningTitle}>
                    <span className={styles.learningIcon}>
                      <BookOutlined />
                    </span>

                    <div>
                      <h2>Recommended Learning Path</h2>
                      <p>
                        Recommendations generated from this
                        interview's answers.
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
                        <span
                          className={styles.recommendationIcon}
                        >
                          {index % 2 === 0 ? (
                            <ReadOutlined />
                          ) : (
                            <BookOutlined />
                          )}
                        </span>

                        <span>{item}</span>
                      </div>
                    ))
                  ) : (
                    <p>No learning recommendations were returned.</p>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT PANEL: Recording and Transcript */}
            <aside className={styles.sessionPanel}>
              {/* Recorded Session */}
              <section className={styles.sessionCard}>
                <div className={styles.sessionCardHeading}>
                  <div>
                    <h2>
                      <VideoCameraOutlined />
                      Recorded Session
                    </h2>

                    <p>Review your interview recording.</p>
                  </div>

                  {recordingAvailable && (
                    <Button
                      type="text"
                      icon={<DownloadOutlined />}
                      onClick={handleDownloadRecording}
                    >
                      Download
                    </Button>
                  )}
                </div>

                {recordingLoading ? (
                  <div className={styles.recordingPlaceholder}>
                    <Spin />
                    <p>Loading recording...</p>
                  </div>
                ) : recordingAvailable ? (
                  <video
                    key={recordingUrl}
                    controls
                    preload="metadata"
                    src={recordingUrl}
                    className={styles.recordingVideo}
                    onError={() => {
                      message.error(
                        "The recording could not be played. Check the video response."
                      );
                    }}
                  >
                    Your browser does not support video playback.
                  </video>
                ) : (
                  <div className={styles.recordingPlaceholder}>
                    <VideoCameraOutlined />

                    <p>No interview recording is available.</p>

                    <span>
                      The learner may have completed the interview
                      without turning on the camera.
                    </span>
                  </div>
                )}
              </section>

              {/* Interview Transcript */}
              <section className={styles.transcriptCard}>
                <div className={styles.transcriptHeading}>
                  <div>
                    <h2>Interview Transcript</h2>

                    <p>
                      {answers.length} question-answer pairs
                    </p>
                  </div>
                </div>

                {answers.length === 0 ? (
                  <p className={styles.emptyTranscript}>
                    No saved transcript is available.
                  </p>
                ) : (
                  <>
                    <div
                      className={
                        showFullTranscript
                          ? styles.transcriptListExpanded
                          : styles.transcriptList
                      }
                    >
                      {(showFullTranscript
                        ? answers
                        : answers.slice(0, 3)
                      ).map((item, index) => (
                        <div
                          key={
                            item.id ||
                            `${item.questionNumber}-${index}`
                          }
                          className={styles.transcriptEntry}
                        >
                          <strong className={styles.questionLabel}>
                            Lumi – Question{" "}
                            {item.questionNumber || index + 1}
                          </strong>

                          <p>
                            {item.question || "No question available."}
                          </p>

                          <strong className={styles.answerLabel}>
                            Your Answer
                          </strong>

                          <p>
                            {item.answer || "No answer recorded."}
                          </p>
                        </div>
                      ))}
                    </div>

                    {answers.length > 3 && (
                      <Button
                        type="text"
                        block
                        className={styles.transcriptToggle}
                        onClick={handleTranscriptToggle}
                      >
                        {showFullTranscript ? (
                          <>
                            Show Less <UpOutlined />
                          </>
                        ) : (
                          <>
                            View Full Transcript <DownOutlined />
                          </>
                        )}
                      </Button>
                    )}
                  </>
                )}
              </section>
            </aside>
          </div>

          <footer className={styles.footer}>
            © 2026 TeachGrid. All rights reserved.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default InterviewResults;
