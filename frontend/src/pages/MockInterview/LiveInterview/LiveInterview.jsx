
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftOutlined,
  AudioOutlined,
  AudioMutedOutlined,
  VideoCameraOutlined,
  PhoneOutlined,
  ClockCircleOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, message, Spin } from "antd";

import Header from "../../../components/common/Header/Header";
import useLumiLive from "../../../hooks/useLumiLive";
import useCamera from "../../../hooks/useCamera";
import useInterviewTimer from "../../../hooks/useInterviewTimer";

import {
  startInterview,
  getInterview,
  saveInterviewAnswer,
  endInterview,
} from "../../../services/interviewService";

import styles from "./LiveInterview.module.css";

export default function LiveInterview() {
  const navigate = useNavigate();

  const [sessionId, setSessionId] = useState(null);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [answerCount, setAnswerCount] = useState(0);

  const sessionIdRef = useRef(null);
  const endingRef = useRef(false);
  const startingRef = useRef(false);
  const timerStartedRef = useRef(false);

  const savedAnswerCountRef = useRef(0);
  const pendingAnswerSavesRef = useRef([]);

  const chatEndRef = useRef(null);
  const finishInterviewRef = useRef(null);

  const {
    connect,
    disconnect,
    flushPendingAnswer,
    toggleMicrophone,
    isMicrophoneOn,
    status,
    conversation,
    error,
  } = useLumiLive();

  const {
    videoRef,
    isCameraOn,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [conversation]);

  const handleTimerComplete = useCallback(() => {
    finishInterviewRef.current?.();
  }, []);

  const {
    formattedTime,
    start: startTimer,
    pause: pauseTimer,
  } = useInterviewTimer(300, handleTimerComplete);

  const finishInterview = async () => {
    if (endingRef.current) return;

    const id = sessionIdRef.current;

    if (!id) {
      message.error("No active interview session found.");
      return;
    }

    endingRef.current = true;
    setEnding(true);

    try {
      // Stop the timer first.
      pauseTimer();

      // Flush the final speech transcription before disconnecting.
      await flushPendingAnswer();

      // Wait for every answer-save request to finish.
      await Promise.allSettled(pendingAnswerSavesRef.current);

      // Disconnect only after pending answers have been submitted.
      disconnect();

      // Retrieve the actual saved answers from PostgreSQL.
      const interview = await getInterview(id);
      const savedAnswers = interview?.answers || [];

      console.log("Answers retrieved for this session:", savedAnswers);

      if (!savedAnswers.length) {
        message.warning(
          "No answers were saved for this interview. No evaluation can be generated."
        );

        await stopCamera();
        navigate("/dashboard");
        return;
      }

      // Generate and persist this session's evaluation.
      const result = await endInterview(id);
      const evaluation = result?.evaluation;

      console.log("Evaluation generated for this session:", evaluation);

      if (!evaluation) {
        throw new Error(
          "The interview ended, but an evaluation was not returned."
        );
      }

      await stopCamera();

      // Each session has a unique results URL.
      navigate(`/results/${id}`, {
        state: {
          evaluation,
          answers: savedAnswers,
        },
      });
    } catch (err) {
      console.error("Error ending interview:", err);

      message.error(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete the interview."
      );
    } finally {
      endingRef.current = false;
      setEnding(false);
    }
  };

  // Keep the timer callback connected to the latest finish function.
  finishInterviewRef.current = finishInterview;

  const handleStartInterview = async () => {
    if (
      startingRef.current ||
      endingRef.current ||
      status === "connected" ||
      status === "connecting"
    ) {
      return;
    }

    startingRef.current = true;
    setStarting(true);

    try {
      let id = sessionIdRef.current;

      // A new backend session is created for every new interview.
      if (!id) {
        const session = await startInterview("test-learner-001");

        id = session?.id;

        if (!id) {
          throw new Error("Backend did not return a session ID.");
        }

        sessionIdRef.current = id;
        setSessionId(id);
      }

      const connected = await connect({
        onQuestion: (newQuestion) => {
          console.log("Lumi asked:", newQuestion);
        },

        onAnswer: ({ question, answer, conversationId }) => {
          if (
            !sessionIdRef.current ||
            !question?.trim() ||
            !answer?.trim()
          ) {
            console.warn("Skipping incomplete answer.");
            return;
          }

          // The hook assigns IDs such as question-1, question-2, etc.
          const questionNumber =
            Number(conversationId?.split("-").pop()) || 1;

          const savePromise = saveInterviewAnswer(
            sessionIdRef.current,
            {
              question,
              answer,
              questionNumber,
              topic: "Python",
            }
          )
            .then((savedAnswer) => {
              savedAnswerCountRef.current += 1;
              setAnswerCount(savedAnswerCountRef.current);

              console.log(
                "Answer saved successfully:",
                savedAnswer
              );

              return savedAnswer;
            })
            .catch((err) => {
              console.error("Answer saving failed:", err);

              message.error(
                `Unable to save answer ${questionNumber}.`
              );

              throw err;
            });

          pendingAnswerSavesRef.current.push(savePromise);

          savePromise.finally(() => {
            pendingAnswerSavesRef.current =
              pendingAnswerSavesRef.current.filter(
                (item) => item !== savePromise
              );
          }).catch(() => {});
        },
      });

      if (!connected) {
        message.error(
          "Lumi could not connect. Check your microphone permission and try again."
        );
        return;
      }

      if (!timerStartedRef.current) {
        startTimer();
        timerStartedRef.current = true;
      }

      message.success("Lumi is ready. Your interview has started.");
    } catch (err) {
      console.error("Unable to start interview:", err);

      message.error(
        err.response?.data?.message ||
          err.message ||
          "Unable to start the interview."
      );
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  const handleToggleCamera = async () => {
    if (isCameraOn) {
      stopCamera();
    } else {
      await startCamera();
    }
  };

  const handleBack = () => {
    if (sessionIdRef.current) {
      message.warning(
        "Please use End Interview to finish and save your session."
      );
      return;
    }

    navigate("/dashboard");
  };

  const cleanupRef = useRef(null);

  cleanupRef.current = {
    pause: pauseTimer,
    disconnect,
    stopCamera,
  };

  useEffect(() => {
    return () => {
      cleanupRef.current?.pause();
      cleanupRef.current?.disconnect();
      cleanupRef.current?.stopCamera();
    };
  }, []);

  const canStart =
    !starting &&
    !ending &&
    status !== "connected" &&
    status !== "connecting";

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.content}>
        <div className={styles.topBar}>
          <button
            className={styles.backButton}
            onClick={handleBack}
            disabled={starting || ending}
          >
            <ArrowLeftOutlined />
            Back to Dashboard
          </button>

          <div className={styles.timer}>
            <ClockCircleOutlined />
            <span>{formattedTime}</span>
            <span className={styles.timerLabel}>
              Time Remaining
            </span>
          </div>
        </div>

        <div className={styles.heading}>
          <h1>Live Interview</h1>
          <p>Your Python Technical Interview with Lumi</p>
        </div>

        <div className={styles.interviewLayout}>
          <section className={styles.lumiPanel}>
            <div className={styles.lumiHeader}>
              <div className={styles.lumiIcon}>
                <RobotOutlined />
              </div>

              <div>
                <h2>Lumi</h2>
                <span>AI Interviewer</span>
              </div>

              <span className={styles.liveStatus}>
                ● {status === "connected" ? "Live" : status}
              </span>
            </div>

            <div className={styles.lumiMain}>
              <div className={styles.waveCircle}>
                <div className={styles.waveIcon}>
                  <AudioOutlined />
                </div>
              </div>

              <h2>
                {status === "connected"
                  ? "Lumi is interviewing you"
                  : "Hello! I'm Lumi."}
              </h2>

              <p>
                {status === "connected"
                  ? "Speak naturally. Your conversation will appear below."
                  : "Start your five-minute Python technical interview when you are ready."}
              </p>

              <div
                style={{
                  width: "100%",
                  maxHeight: 390,
                  minHeight: 220,
                  overflowY: "auto",
                  padding: 14,
                  marginTop: 18,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                {conversation.length === 0 && (
                  <div
                    style={{
                      textAlign: "center",
                      color: "#64748b",
                      margin: "auto",
                      padding: 20,
                    }}
                  >
                    Your conversation with Lumi will appear here.
                  </div>
                )}

                {conversation.map((item, index) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          flexShrink: 0,
                          borderRadius: "50%",
                          background: "#e0e7ff",
                          color: "#315bea",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <RobotOutlined />
                      </div>

                      <div
                        style={{
                          maxWidth: "88%",
                          padding: "12px 14px",
                          borderRadius: 12,
                          background: "#fff",
                          border: "1px solid #e2e8f0",
                          color: "#1e293b",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#315bea",
                            marginBottom: 6,
                          }}
                        >
                          Lumi – Question {index + 1}
                        </div>

                        <div
                          style={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item.question ||
                            "Lumi is preparing a question..."}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          maxWidth: "88%",
                          padding: "12px 14px",
                          borderRadius: 12,
                          background: "#e0eaff",
                          border: "1px solid #c7d7ff",
                          color: "#1e293b",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#475569",
                            marginBottom: 6,
                          }}
                        >
                          Your Answer
                        </div>

                        <div
                          style={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item.answer || "Waiting for your answer..."}
                        </div>
                      </div>

                      <div
                        style={{
                          width: 30,
                          height: 30,
                          flexShrink: 0,
                          borderRadius: "50%",
                          background: "#dbeafe",
                          color: "#1d4ed8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <UserOutlined />
                      </div>
                    </div>
                  </div>
                ))}

                <div ref={chatEndRef} />
              </div>

              {error && (
                <p role="alert" style={{ color: "#dc2626" }}>
                  {error}
                </p>
              )}
            </div>

            <div className={styles.lumiFooter}>
              <span className={styles.listeningDot} />
              {status === "connected"
                ? "Listening to your response"
                : status === "connecting"
                  ? "Connecting to Lumi..."
                  : status === "error"
                    ? "Connection error"
                    : "Waiting to start"}
            </div>
          </section>

          <section className={styles.cameraPanel}>
            <div className={styles.cameraHeader}>
              <h3>Your Camera</h3>
              <span>Local Preview</span>
            </div>

            <div className={styles.cameraPreview}>
              {isCameraOn ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform: "scaleX(-1)",
                  }}
                />
              ) : (
                <>
                  <VideoCameraOutlined />
                  <p>Camera is turned off</p>
                  <span>Your video stays on your device.</span>
                </>
              )}
            </div>

            {cameraError && (
              <p role="alert" style={{ color: "#dc2626", fontSize: 13 }}>
                {cameraError}
              </p>
            )}

            <div className={styles.controls}>
              {status !== "connected" ? (
                <Button
                  type="primary"
                  loading={starting}
                  disabled={!canStart}
                  onClick={handleStartInterview}
                >
                  {sessionId ? "Reconnect to Lumi" : "Start Interview"}
                </Button>
              ) : (
                <Button
                  shape="circle"
                  size="large"
                  icon={
                    isMicrophoneOn
                      ? <AudioOutlined />
                      : <AudioMutedOutlined />
                  }
                  onClick={toggleMicrophone}
                  title={
                    isMicrophoneOn
                      ? "Mute microphone"
                      : "Unmute microphone"
                  }
                />
              )}

              <Button
                shape="circle"
                size="large"
                icon={<VideoCameraOutlined />}
                onClick={handleToggleCamera}
                title={isCameraOn ? "Turn camera off" : "Turn camera on"}
              />

              {sessionId && (
                <Button
                  danger
                  type="primary"
                  icon={<PhoneOutlined />}
                  loading={ending}
                  disabled={ending}
                  onClick={finishInterview}
                >
                  End Interview
                </Button>
              )}
            </div>

            {starting && (
              <div style={{ marginTop: 16 }}>
                <Spin />
                <span style={{ marginLeft: 8 }}>
                  Connecting to Lumi...
                </span>
              </div>
            )}

            {sessionId && (
              <p style={{ marginTop: 12 }}>
                Successfully saved answers: {answerCount}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
