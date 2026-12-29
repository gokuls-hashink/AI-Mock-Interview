
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AudioOutlined,
  AudioMutedOutlined,
  VideoCameraOutlined,
  VideoCameraAddOutlined,
  PhoneOutlined,
  ClockCircleOutlined,
  RobotOutlined,
  UserOutlined,
  PlayCircleFilled,
  SafetyCertificateOutlined,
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
  uploadInterviewRecording,
} from "../../../services/interviewService";

import styles from "./LiveInterview.module.css";

export default function LiveInterview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedLanguage = (
    searchParams.get("language") || "python"
  ).toLowerCase();

  const language = ["python", "java"].includes(requestedLanguage)
    ? requestedLanguage
    : "python";

  const languageName =
    language.charAt(0).toUpperCase() + language.slice(1);

  const [sessionId, setSessionId] = useState(null);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [answerCount, setAnswerCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micPreference, setMicPreference] = useState(true);

  // Independent captions for Lumi and the learner.
  const [lumiCaptionText, setLumiCaptionText] = useState(
    "Hello! I'm Lumi. Welcome to your technical interview."
  );

  const [learnerCaptionText, setLearnerCaptionText] = useState(
    "Your spoken response will appear here."
  );

  const sessionIdRef = useRef(null);
  const endingRef = useRef(false);
  const startingRef = useRef(false);
  const timerStartedRef = useRef(false);

  const savedAnswerCountRef = useRef(0);
  const pendingAnswerSavesRef = useRef([]);

  const finishInterviewRef = useRef(null);

  // Recording references.
  const mediaRecorderRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingBlobRef = useRef(null);
  const recordingStartedRef = useRef(false);
  const recordingStartingRef = useRef(false);
  const recordingMimeTypeRef = useRef("video/webm");
  const recordingStopPromiseRef = useRef(null);

  const {
    connect,
    disconnect,
    flushPendingAnswer,
    toggleMicrophone,
    isMicrophoneOn,
    isLumiSpeaking,
    isLearnerSpeaking,
    getMicrophoneStream,
    status,
    conversation,
    error,
  } = useLumiLive();

  const {
    videoRef,
    streamRef,
    isCameraOn,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  // Automatically open the learner camera preview.
  useEffect(() => {
    startCamera().catch((err) => {
      console.warn("Camera preview is not available:", err);
    });
  }, [startCamera]);

  // Find the latest actual question in the conversation.
  const latestLumiQuestion =
    Array.isArray(conversation)
      ? [...conversation]
          .reverse()
          .find(
            (item) =>
              typeof item?.question === "string" &&
              item.question.trim()
          )?.question
      : "";

  // Keep Lumi's caption synchronized with the conversation.
  useEffect(() => {
    if (latestLumiQuestion?.trim()) {
      setLumiCaptionText(latestLumiQuestion.trim());
    }
  }, [latestLumiQuestion]);

  // Keep the learner's caption synchronized with saved conversation data.
  const latestLearnerAnswer =
    Array.isArray(conversation)
      ? [...conversation]
          .reverse()
          .find(
            (item) =>
              typeof item?.answer === "string" &&
              item.answer.trim()
          )?.answer
      : "";

  useEffect(() => {
    if (latestLearnerAnswer?.trim()) {
      setLearnerCaptionText(latestLearnerAnswer.trim());
    }
  }, [latestLearnerAnswer]);

  // Display the independent participant captions.
  const lumiCaption =
    lumiCaptionText ||
    "Lumi's question will appear here.";

  const learnerCaption =
    learnerCaptionText ||
    "Your spoken response will appear here.";

  // Start recording when camera and microphone streams are ready.
  const startRecording = useCallback(async () => {
    if (
      recordingStartedRef.current ||
      recordingStartingRef.current ||
      endingRef.current
    ) {
      return;
    }

    if (!sessionIdRef.current) {
      console.warn("Cannot record without an interview session.");
      return;
    }

    if (!isCameraOn) {
      console.log("Recording skipped because the camera is off.");
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      message.error("Video recording is not supported by this browser.");
      return;
    }

    recordingStartingRef.current = true;

    try {
      let activeCameraStream = null;
      let activeMicrophoneStream = null;

      for (let attempt = 0; attempt < 20; attempt += 1) {
        activeCameraStream = streamRef.current;
        activeMicrophoneStream = getMicrophoneStream?.();

        const hasVideo = activeCameraStream
          ?.getVideoTracks()
          .some((track) => track.readyState === "live");

        const hasAudio = activeMicrophoneStream
          ?.getAudioTracks()
          .some((track) => track.readyState === "live");

        if (hasVideo && hasAudio) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      if (endingRef.current) return;

      if (!activeCameraStream || !activeMicrophoneStream) {
        throw new Error(
          "Camera or microphone stream is unavailable. Please check permissions."
        );
      }

      const videoTracks = activeCameraStream
        .getVideoTracks()
        .filter((track) => track.readyState === "live");

      const audioTracks = activeMicrophoneStream
        .getAudioTracks()
        .filter((track) => track.readyState === "live");

      if (!videoTracks.length) {
        throw new Error("No active camera video track was found.");
      }

      if (!audioTracks.length) {
        throw new Error("No active microphone audio track was found.");
      }

      const recordingStream = new MediaStream([
        ...videoTracks,
        ...audioTracks,
      ]);

      const supportedTypes = [
        "video/webm;codecs=vp8,opus",
        "video/webm;codecs=vp9,opus",
        "video/webm",
        "video/mp4",
      ];

      const selectedType = supportedTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      if (!selectedType) {
        throw new Error(
          "Your browser does not support WebM or MP4 recording."
        );
      }

      const recorder = new MediaRecorder(recordingStream, {
        mimeType: selectedType,
      });

      recordingChunksRef.current = [];
      recordingBlobRef.current = null;

      recordingMimeTypeRef.current = selectedType
        .split(";")[0]
        .trim()
        .toLowerCase();

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error("MediaRecorder error:", event.error);
        message.error("An error occurred while recording.");
      };

      recorder.onstop = () => {
        const mimeType =
          recorder.mimeType?.split(";")[0].trim().toLowerCase() ||
          recordingMimeTypeRef.current;

        const blob = new Blob(recordingChunksRef.current, {
          type: mimeType,
        });

        recordingBlobRef.current = blob.size > 0 ? blob : null;
        recordingChunksRef.current = [];

        recordingStartedRef.current = false;
        setIsRecording(false);

        console.log("Final recording created:", {
          size: blob.size,
          type: blob.type,
        });

        if (!blob.size) {
          console.error("Recording Blob is empty.");
        }
      };

      recorder.start(1000);

      mediaRecorderRef.current = recorder;
      recordingStartedRef.current = true;

      setIsRecording(true);

      console.log("MediaRecorder started:", {
        sessionId: sessionIdRef.current,
        mimeType: recorder.mimeType,
      });
    } catch (err) {
      console.error("Unable to start recording:", err);

      message.error(
        err.message || "Unable to start interview recording."
      );
    } finally {
      recordingStartingRef.current = false;
    }
  }, [streamRef, getMicrophoneStream, isCameraOn]);

  // Automatically start recording after both streams are ready.
  useEffect(() => {
    if (
      status === "connected" &&
      isCameraOn &&
      sessionIdRef.current &&
      !endingRef.current
    ) {
      startRecording();
    }
  }, [status, isCameraOn, sessionId, startRecording]);

  // Stop recording and wait for final recording data.
  const stopRecording = useCallback(async () => {
    if (recordingStopPromiseRef.current) {
      return recordingStopPromiseRef.current;
    }

    const recorder = mediaRecorderRef.current;

    if (!recorder || recorder.state === "inactive") {
      return recordingBlobRef.current;
    }

    const stopPromise = new Promise((resolve, reject) => {
      const handleStop = () => {
        resolve(recordingBlobRef.current);
      };

      const handleError = (event) => {
        reject(
          event.error || new Error("Recording could not be finalized.")
        );
      };

      recorder.addEventListener("stop", handleStop, { once: true });
      recorder.addEventListener("error", handleError, { once: true });

      try {
        recorder.stop();
      } catch (err) {
        reject(err);
      }
    });

    recordingStopPromiseRef.current = stopPromise;

    try {
      return await stopPromise;
    } finally {
      recordingStopPromiseRef.current = null;
    }
  }, []);

  // Upload recording.
  const uploadRecording = useCallback(
    async (id) => {
      try {
        const blob = await stopRecording();

        if (!blob || blob.size === 0) {
          throw new Error("The recording is empty.");
        }

        const actualMimeType = blob.type
          ?.split(";")[0]
          .trim()
          .toLowerCase();

        const allowedTypes = ["video/webm", "video/mp4"];

        if (!allowedTypes.includes(actualMimeType)) {
          throw new Error(
            `Invalid recording MIME type: ${blob.type || "empty"}`
          );
        }

        message.loading({
          content: "Uploading interview recording...",
          key: "recordingUpload",
          duration: 0,
        });

        await uploadInterviewRecording(id, blob);

        message.success({
          content: "Interview recording uploaded successfully.",
          key: "recordingUpload",
        });

        return true;
      } catch (err) {
        console.error("Recording upload failed:", err);

        message.error({
          content:
            err.response?.data?.message ||
            err.message ||
            "Unable to upload interview recording.",
          key: "recordingUpload",
        });

        return false;
      }
    },
    [stopRecording]
  );

  const handleTimerComplete = useCallback(() => {
    finishInterviewRef.current?.();
  }, []);

  const {
    formattedTime,
    start: startTimer,
    pause: pauseTimer,
  } = useInterviewTimer(300, handleTimerComplete);

  // Finish interview.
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
      pauseTimer();

      await flushPendingAnswer();

      await Promise.allSettled(
        pendingAnswerSavesRef.current
      );

      if (recordingStartedRef.current) {
        const uploaded = await uploadRecording(id);

        if (!uploaded) {
          message.warning(
            "The interview will finish, but its recording was not saved."
          );
        }
      } else if (recordingBlobRef.current) {
        const uploaded = await uploadInterviewRecording(
          id,
          recordingBlobRef.current
        )
          .then(() => true)
          .catch((err) => {
            console.error("Recording upload failed:", err);
            return false;
          });

        if (!uploaded) {
          message.warning("The interview recording could not be saved.");
        }
      } else {
        message.info(
          "No video recording is available because the camera was not enabled."
        );
      }

      await disconnect();

      const interview = await getInterview(id);
      const savedAnswers = interview?.answers || [];

      if (!savedAnswers.length) {
        message.warning(
          "No answers were saved for this interview."
        );

        await stopCamera();
        navigate("/dashboard");
        return;
      }

      const result = await endInterview(id);
      const evaluation = result?.evaluation;

      if (!evaluation) {
        throw new Error(
          "The interview ended, but an evaluation was not returned."
        );
      }

      await stopCamera();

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

  finishInterviewRef.current = finishInterview;

  // Start interview.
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

      if (!id) {
        const session = await startInterview(
          "test-learner-001",
          language
        );

        id = session?.id;

        if (!id) {
          throw new Error("Backend did not return a session ID.");
        }

        sessionIdRef.current = id;
        setSessionId(id);
      }

      // Reset captions and answer count for a new connection.
      setLumiCaptionText(
        "Hello! I'm Lumi. Welcome to your technical interview."
      );

      setLearnerCaptionText(
        "Your spoken response will appear here."
      );

      const connected = await connect({
        language,

        // Lumi's spoken question should update the Lumi caption.
        onQuestion: (newQuestion) => {
          const questionText =
            typeof newQuestion === "string"
              ? newQuestion
              : newQuestion?.question ||
                newQuestion?.text ||
                newQuestion?.transcript ||
                "";

          if (questionText.trim()) {
            setLumiCaptionText(questionText.trim());
            console.log("Lumi asked:", questionText.trim());
          }
        },

        // Learner's recognized response updates the learner caption.
        onAnswer: ({
          question,
          answer,
          conversationId,
        }) => {
          if (
            !sessionIdRef.current ||
            !question?.trim() ||
            !answer?.trim()
          ) {
            console.warn("Skipping incomplete answer.");
            return;
          }

          setLumiCaptionText(question.trim());
          setLearnerCaptionText(answer.trim());

          const questionNumber =
            Number(conversationId?.split("-").pop()) || 1;

          const savePromise = saveInterviewAnswer(
            sessionIdRef.current,
            {
              question,
              answer,
              questionNumber,
              topic: languageName,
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

          savePromise
            .finally(() => {
              pendingAnswerSavesRef.current =
                pendingAnswerSavesRef.current.filter(
                  (item) => item !== savePromise
                );
            })
            .catch(() => {});
        },
      });

      if (!connected) {
        message.error(
          "Lumi could not connect. Check your microphone permission and try again."
        );
        return;
      }

      if (!micPreference) {
        await toggleMicrophone();
      }

      if (!timerStartedRef.current) {
        startTimer();
        timerStartedRef.current = true;
      }

      console.log("Interview connected:", {
        cameraEnabled: isCameraOn,
        cameraStreamAvailable: Boolean(streamRef.current),
        microphoneStreamAvailable: Boolean(getMicrophoneStream?.()),
      });

      message.success(
        `${languageName} interview started. Lumi is ready.`
      );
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

  // Microphone control before and during interview.
  const handleToggleMicrophone = async () => {
    if (endingRef.current) return;

    if (status === "connected") {
      try {
        await toggleMicrophone();
      } catch (err) {
        console.error("Microphone toggle failed:", err);
        message.error("Unable to change microphone settings.");
      }

      return;
    }

    setMicPreference((previous) => !previous);
  };

  // Camera control.
  const handleToggleCamera = async () => {
    if (endingRef.current) return;

    try {
      if (isCameraOn) {
        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          await stopRecording();
        }

        await stopCamera();
      } else {
        await startCamera();
      }
    } catch (err) {
      console.error("Camera toggle failed:", err);
      message.error("Unable to change camera settings.");
    }
  };

  // Header dashboard navigation.
  const handleBack = () => {
    if (sessionIdRef.current) {
      message.warning(
        "Please use End Interview to finish and save your session."
      );
      return;
    }

    navigate("/dashboard");
  };

  // Cleanup.
  const cleanupRef = useRef(null);

  cleanupRef.current = {
    pause: pauseTimer,
    disconnect,
    stopCamera,
  };

  useEffect(() => {
    return () => {
      cleanupRef.current?.pause();

      const recorder = mediaRecorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }

      cleanupRef.current?.disconnect();
      cleanupRef.current?.stopCamera();
    };
  }, []);

  const canStart =
    !starting &&
    !ending &&
    status !== "connected" &&
    status !== "connecting";

  const microphoneActive =
    status === "connected" ? isMicrophoneOn : micPreference;

  const statusLabel =
    status === "connected"
      ? "Live"
      : status === "connecting"
        ? "Connecting"
        : status === "error"
          ? "Connection Error"
          : "Ready to join";

  return (
    <div className={styles.page}>
      <Header
        onBack={handleBack}
        backDisabled={starting || ending}
      />

      <main className={styles.content}>
        {/* TOP BAR */}
        <div className={styles.topBar}>
          <div className={styles.interviewTitle}>
            <div className={styles.languageIcon}>
              <RobotOutlined />
            </div>

            <div>
              <strong>{languageName} Technical Interview</strong>
              <span>TeachGrid AI Interview</span>
            </div>
          </div>

          <div className={styles.sessionInfo}>
            <div className={styles.timer}>
              <ClockCircleOutlined />
              <strong>{formattedTime}</strong>
            </div>

            <div className={styles.liveBadge}>
              <span />
              {statusLabel}
            </div>
          </div>
        </div>

        {/* VIDEO STAGE */}
        <section className={styles.videoStage}>
          {/* LUMI PARTICIPANT */}
          <div className={styles.participantSection}>
            <div
              className={`${styles.videoTile} ${styles.lumiTile} ${
                isLumiSpeaking ? styles.activeSpeaker : ""
              }`}
            >
              <div className={styles.participantName}>
                <span className={styles.nameTagIcon}>
                  <RobotOutlined />
                </span>

                <strong>Lumi</strong>
                <span>AI Interviewer</span>
              </div>

              {status === "connecting" && (
                <div className={styles.connectingOverlay}>
                  <Spin />
                  <span>Connecting to Lumi...</span>
                </div>
              )}

              <div className={styles.lumiContent}>
                <div className={styles.lumiAvatar}>
                  <span>L</span>
                </div>

                {isLumiSpeaking && (
                  <div className={styles.speakingIndicator}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((bar) => (
                      <span key={bar} />
                    ))}
                    <small>Speaking</small>
                  </div>
                )}

                <p>
                  {status === "connected"
                    ? "Lumi is ready to speak with you"
                    : "Your AI interviewer"}
                </p>
              </div>
            </div>

            {/* LUMI CAPTION */}
            <div className={styles.captionBar}>
              <span className={styles.captionSpeaker}>
                <RobotOutlined />
                Lumi
              </span>

              <p aria-live="polite">{lumiCaption}</p>
            </div>
          </div>

          {/* LEARNER PARTICIPANT */}
          <div className={styles.participantSection}>
            <div
              className={`${styles.videoTile} ${styles.learnerTile} ${
                isLearnerSpeaking ? styles.activeSpeaker : ""
              }`}
            >
              {isCameraOn ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className={styles.learnerVideo}
                />
              ) : (
                <div className={styles.cameraOff}>
                  <div className={styles.cameraOffIcon}>
                    <UserOutlined />
                  </div>

                  <strong>Your camera is off</strong>

                  <span>
                    Turn on your camera to join the video interview.
                  </span>

                  <Button
                    type="primary"
                    icon={<VideoCameraOutlined />}
                    onClick={handleToggleCamera}
                    disabled={ending}
                  >
                    Turn camera on
                  </Button>
                </div>
              )}

              <div
                className={`${styles.participantName} ${styles.learnerName}`}
              >
                <span className={styles.nameTagIcon}>
                  <UserOutlined />
                </span>

                <strong>You</strong>
              </div>

              {isLearnerSpeaking && (
                <div
                  className={`${styles.speakingIndicator} ${styles.learnerSpeakingIndicator}`}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((bar) => (
                    <span key={bar} />
                  ))}
                  <small>Speaking</small>
                </div>
              )}

              {isRecording && (
                <div className={styles.recordingBadge}>
                  <span />
                  REC
                </div>
              )}
            </div>

            {/* LEARNER CAPTION */}
            <div className={styles.captionBar}>
              <span className={styles.captionSpeaker}>
                <UserOutlined />
                You
              </span>

              <p aria-live="polite">{learnerCaption}</p>
            </div>
          </div>
        </section>

        {/* ERRORS */}
        {cameraError && (
          <p className={styles.errorMessage} role="alert">
            {cameraError}
          </p>
        )}

        {error && (
          <p className={styles.errorMessage} role="alert">
            {error}
          </p>
        )}

        {/* BOTTOM CONTROL BAR */}
        <footer className={styles.callBar}>
          <div className={styles.securityInfo}>
            <SafetyCertificateOutlined />

            <div>
              <strong>Secure Interview</strong>
              <span>Your session is protected</span>
            </div>
          </div>

          <div className={styles.callControls}>
            <button
              type="button"
              className={`${styles.controlButton} ${
                microphoneActive ? "" : styles.controlMuted
              }`}
              onClick={handleToggleMicrophone}
              disabled={ending}
              title={
                microphoneActive
                  ? "Mute microphone"
                  : "Unmute microphone"
              }
              aria-label={
                microphoneActive
                  ? "Mute microphone"
                  : "Unmute microphone"
              }
            >
              {microphoneActive ? (
                <AudioOutlined />
              ) : (
                <AudioMutedOutlined />
              )}
            </button>

            <button
              type="button"
              className={`${styles.controlButton} ${
                !isCameraOn ? styles.controlMuted : ""
              }`}
              onClick={handleToggleCamera}
              disabled={ending}
              title={
                isCameraOn ? "Turn camera off" : "Turn camera on"
              }
              aria-label={
                isCameraOn ? "Turn camera off" : "Turn camera on"
              }
            >
              {isCameraOn ? (
                <VideoCameraOutlined />
              ) : (
                <VideoCameraAddOutlined />
              )}
            </button>

            {status === "connected" && (
              <button
                type="button"
                className={`${styles.controlButton} ${styles.endCallButton}`}
                onClick={finishInterview}
                disabled={ending}
                title="End interview"
                aria-label="End interview"
              >
                <PhoneOutlined />
              </button>
            )}
          </div>

          <div className={styles.startArea}>
            {starting ? (
              <Button type="primary" loading disabled>
                Connecting...
              </Button>
            ) : status === "connected" ? (
              <div className={styles.interviewActive}>
                <span className={styles.activeDot} />
                Interview in progress
              </div>
            ) : (
              <Button
                type="primary"
                size="large"
                icon={<PlayCircleFilled />}
                loading={starting}
                disabled={!canStart}
                onClick={handleStartInterview}
                className={styles.startButton}
              >
                {sessionId ? "Reconnect to Lumi" : "Start Interview"}
              </Button>
            )}

            {ending && (
              <span className={styles.endingText}>
                Finishing interview...
              </span>
            )}
          </div>
        </footer>

        {/* SESSION INFORMATION */}
        {sessionId && (
          <div className={styles.sessionFooter}>
            <span>
              Answers saved: <strong>{answerCount}</strong>
            </span>

            {isRecording && (
              <span className={styles.recordingText}>
                <span />
                Interview recording active
              </span>
            )}
          </div>
        )}

        {starting && (
          <div className={styles.loadingMessage}>
            <Spin size="small" />
            <span>Preparing your interview with Lumi...</span>
          </div>
        )}
      </main>
    </div>
  );
}
