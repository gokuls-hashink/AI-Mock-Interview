
import { useCallback, useRef, useState } from "react";
import { GoogleGenAI, Modality } from "@google/genai";
import { createLiveToken } from "../services/interviewService";

const MODEL = "gemini-3.8-live";

const LEARNER_SPEECH_THRESHOLD = 0.015;
const LEARNER_SPEECH_HOLD_MS = 350;

const getSystemInstruction = (language = "python") => {
  const selectedLanguage =
    language.toLowerCase() === "java" ? "Java" : "Python";

  const topics =
    selectedLanguage === "Java"
      ? `
- Java fundamentals and features
- JVM, JDK and JRE
- Primitive and reference data types
- Classes and objects
- Constructors and methods
- Four pillars of OOP
- Inheritance and polymorphism
- Encapsulation and abstraction
- Interfaces and abstract classes
- Method overloading and overriding
- String, StringBuilder and StringBuffer
- Collections Framework
- Exception handling
- static and final keywords
- Garbage collection
- Basic multithreading concepts
`
      : `
- Python fundamentals and features
- Variables and data types
- Lists, tuples, sets and dictionaries
- Mutable and immutable objects
- Functions and arguments
- Object-oriented programming
- Classes and objects
- Inheritance and polymorphism
- Exception handling
- Modules and packages
- List comprehensions
- Iterators and generators
`;

  return `
You are Lumi, a professional ${selectedLanguage} technical interviewer.

INTERVIEW RULES — FOLLOW THESE STRICTLY:

1. Conduct a five-minute spoken ${selectedLanguage} technical interview.
2. Ask exactly ONE question at a time.
3. Wait for the learner's answer before asking another question.
4. Never answer your own question.
5. Never reveal the correct answer.
6. Never combine a new question with feedback or another question.
7. Give at most ONE short, neutral acknowledgement.
8. Then ask ONE relevant follow-up question or move to the next topic.
9. Do not ask multiple-choice questions or coding exercises.
10. Ask conceptual and reasoning questions only.
11. Cover the following ${selectedLanguage} topics:
${topics}
12. Adapt follow-up questions to the learner's actual answer.
13. Keep every question concise and conversational.
14. Do not repeat questions.
15. Do not ask the next question until the learner finishes answering.
16. At the end, politely conclude the interview.
17. Do not ask questions about a different programming language.

IMPORTANT:
Your spoken response must contain only the current question
or a short acknowledgement followed by ONE question.
Never provide a model answer.
`;
};

function floatToPCM16(input) {
  const pcm = new Int16Array(input.length);

  for (let i = 0; i < input.length; i++) {
    const sample = Math.max(-1, Math.min(1, input[i]));
    pcm[i] = sample < 0 ? sample * 32768 : sample * 32767;
  }

  return pcm;
}

function resampleAudio(input, inputRate, outputRate) {
  if (inputRate === outputRate) return input;

  const ratio = inputRate / outputRate;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const fraction = position - index;

    const first = input[index] || 0;
    const second = input[index + 1] || first;

    output[i] = first + (second - first) * fraction;
  }

  return output;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + 0x8000)
    );
  }

  return btoa(binary);
}

function base64ToPCM(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Int16Array(
    bytes.buffer,
    bytes.byteOffset,
    Math.floor(bytes.byteLength / 2)
  );
}

export default function useLumiLive() {
  const [status, setStatus] = useState("disconnected");

  const [question, setQuestion] = useState(
    "Waiting for Lumi to start..."
  );

  const [conversation, setConversation] = useState([]);

  const [learnerTranscript, setLearnerTranscript] = useState("");
  const [lumiTranscript, setLumiTranscript] = useState("");

  const [isMicrophoneOn, setIsMicrophoneOn] = useState(true);

  // NEW: Independent speaking states for both participants.
  const [isLumiSpeaking, setIsLumiSpeaking] = useState(false);
  const [isLearnerSpeaking, setIsLearnerSpeaking] = useState(false);

  const [error, setError] = useState("");

  const sessionRef = useRef(null);

  const audioContextRef = useRef(null);
  const microphoneRef = useRef(null);
  const processorRef = useRef(null);
  const sourceRef = useRef(null);

  const nextPlayTimeRef = useRef(0);

  const connectedRef = useRef(false);
  const connectingRef = useRef(false);

  const microphoneEnabledRef = useRef(true);

  const connectionIdRef = useRef(0);

  const conversationRef = useRef([]);
  const conversationIdRef = useRef(0);

  const answerConversationIdRef = useRef(null);
  const submittedAnswerIdsRef = useRef(new Set());

  const learnerBufferRef = useRef("");
  const lumiBufferRef = useRef("");
  const latestQuestionRef = useRef("");

  const answerCallbackRef = useRef(null);
  const questionCallbackRef = useRef(null);

  // NEW: Track active Lumi audio playback.
  const activeLumiSourcesRef = useRef(new Set());

  // NEW: Learner speech detection timeout.
  const learnerSpeakingTimeoutRef = useRef(null);

  // NEW: Track current speaking states without relying on React renders.
  const lumiSpeakingRef = useRef(false);
  const learnerSpeakingRef = useRef(false);

  const setLumiSpeaking = useCallback((speaking) => {
    if (lumiSpeakingRef.current === speaking) return;

    lumiSpeakingRef.current = speaking;
    setIsLumiSpeaking(speaking);
  }, []);

  const setLearnerSpeaking = useCallback((speaking) => {
    if (learnerSpeakingRef.current === speaking) return;

    learnerSpeakingRef.current = speaking;
    setIsLearnerSpeaking(speaking);
  }, []);

  // Detect learner speaking using actual microphone audio levels.
  const detectLearnerSpeech = useCallback(
    (audioData) => {
      if (!microphoneEnabledRef.current) {
        setLearnerSpeaking(false);
        return;
      }

      let sumSquares = 0;

      for (let i = 0; i < audioData.length; i++) {
        sumSquares += audioData[i] * audioData[i];
      }

      const rms = Math.sqrt(
        sumSquares / Math.max(audioData.length, 1)
      );

      if (rms >= LEARNER_SPEECH_THRESHOLD) {
        setLearnerSpeaking(true);

        if (learnerSpeakingTimeoutRef.current) {
          clearTimeout(learnerSpeakingTimeoutRef.current);
        }

        learnerSpeakingTimeoutRef.current = setTimeout(() => {
          setLearnerSpeaking(false);
          learnerSpeakingTimeoutRef.current = null;
        }, LEARNER_SPEECH_HOLD_MS);
      }
    },
    [setLearnerSpeaking]
  );

  const clearLearnerSpeechDetection = useCallback(() => {
    if (learnerSpeakingTimeoutRef.current) {
      clearTimeout(learnerSpeakingTimeoutRef.current);
      learnerSpeakingTimeoutRef.current = null;
    }

    setLearnerSpeaking(false);
  }, [setLearnerSpeaking]);

  const publishConversation = useCallback((items) => {
    conversationRef.current = items;
    setConversation(items);
  }, []);

  const findUnansweredConversation = useCallback(() => {
    const item = conversationRef.current.find(
      (entry) =>
        entry.question?.trim() &&
        entry.questionFinished &&
        !entry.answer?.trim() &&
        !submittedAnswerIdsRef.current.has(entry.id)
    );

    return item?.id || null;
  }, []);

  // Finalize and save one learner answer.
  const finalizeLearnerAnswer = useCallback(() => {
    const answer = learnerBufferRef.current.trim();

    if (!answer) return false;

    const currentId =
      answerConversationIdRef.current ||
      findUnansweredConversation();

    if (!currentId) {
      console.warn(
        "Learner transcription received without an unanswered question:",
        answer
      );

      return false;
    }

    const completed = conversationRef.current.find(
      (item) => item.id === currentId
    );

    const completedQuestion = completed?.question?.trim() || "";

    if (!completedQuestion) {
      console.warn("Cannot save answer without its question.");
      return false;
    }

    if (submittedAnswerIdsRef.current.has(currentId)) {
      learnerBufferRef.current = "";
      answerConversationIdRef.current = null;
      setLearnerTranscript("");
      return false;
    }

    const next = conversationRef.current.map((item) =>
      item.id === currentId
        ? {
            ...item,
            answer,
            answerFinished: true,
          }
        : item
    );

    publishConversation(next);

    submittedAnswerIdsRef.current.add(currentId);

    learnerBufferRef.current = "";
    answerConversationIdRef.current = null;

    setLearnerTranscript("");

    answerCallbackRef.current?.({
      question: completedQuestion,
      answer,
      conversationId: currentId,
    });

    console.log("Saved learner question:", completedQuestion);
    console.log("Saved learner answer:", answer);

    return true;
  }, [findUnansweredConversation, publishConversation]);

  // Store Lumi's question separately.
  const updateLumiQuestion = useCallback(
    (text, finished = false) => {
      if (!text?.trim()) return;

      let next = [...conversationRef.current];

      let current = next.length
        ? next[next.length - 1]
        : null;

      let currentId;

      if (!current || current.questionFinished) {
        currentId = `question-${++conversationIdRef.current}`;

        next.push({
          id: currentId,
          question: "",
          answer: "",
          questionFinished: false,
          answerFinished: false,
        });
      } else {
        currentId = current.id;
      }

      next = next.map((item) =>
        item.id === currentId
          ? {
              ...item,
              question: text,
              questionFinished: finished || item.questionFinished,
            }
          : item
      );

      publishConversation(next);

      if (finished) {
        const completed = next.find(
          (item) => item.id === currentId
        );

        const completedQuestion =
          completed?.question?.trim() || "";

        if (completedQuestion) {
          latestQuestionRef.current = completedQuestion;
          setQuestion(completedQuestion);

          questionCallbackRef.current?.(completedQuestion);

          console.log("Lumi question completed:", completedQuestion);
        }
      }
    },
    [publishConversation]
  );

  // Fallback for an answer that has not received an explicit finish event.
  const flushPendingAnswer = useCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));

    finalizeLearnerAnswer();
  }, [finalizeLearnerAnswer]);

  // Stop all currently scheduled Lumi audio.
  const stopLumiPlayback = useCallback(() => {
    activeLumiSourcesRef.current.forEach((source) => {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch (err) {
        // A source may already have stopped.
      }
    });

    activeLumiSourcesRef.current.clear();

    nextPlayTimeRef.current = 0;

    setLumiSpeaking(false);
  }, [setLumiSpeaking]);

  const stopAudio = useCallback(() => {
    stopLumiPlayback();

    clearLearnerSpeechDetection();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;

      try {
        processorRef.current.disconnect();
      } catch (err) {
        console.warn("Processor cleanup:", err);
      }

      processorRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch (err) {
        console.warn("Source cleanup:", err);
      }

      sourceRef.current = null;
    }

    if (microphoneRef.current) {
      microphoneRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      microphoneRef.current = null;
    }

    const context = audioContextRef.current;
    audioContextRef.current = null;

    if (context && context.state !== "closed") {
      context.close().catch((err) => {
        console.warn("AudioContext cleanup:", err);
      });
    }

    nextPlayTimeRef.current = 0;
  }, [
    stopLumiPlayback,
    clearLearnerSpeechDetection,
  ]);

  // Play Lumi's generated audio and track actual playback.
  const playAudio = useCallback(
    (base64Audio) => {
      const context = audioContextRef.current;

      if (!context || context.state === "closed") return;

      try {
        const pcm = base64ToPCM(base64Audio);

        if (!pcm.length) return;

        const buffer = context.createBuffer(
          1,
          pcm.length,
          24000
        );

        const channel = buffer.getChannelData(0);

        for (let i = 0; i < pcm.length; i++) {
          channel[i] = pcm[i] / 32768;
        }

        const source = context.createBufferSource();

        source.buffer = buffer;
        source.connect(context.destination);

        const startTime = Math.max(
          context.currentTime,
          nextPlayTimeRef.current
        );

        activeLumiSourcesRef.current.add(source);

        // Lumi becomes the active speaker when audio is scheduled.
        setLumiSpeaking(true);

        source.onended = () => {
          activeLumiSourcesRef.current.delete(source);

          try {
            source.disconnect();
          } catch (err) {
            // Source may already be disconnected.
          }

          // Only remove Lumi's highlight when all queued audio ends.
          if (activeLumiSourcesRef.current.size === 0) {
            setLumiSpeaking(false);
          }
        };

        source.start(startTime);

        nextPlayTimeRef.current = startTime + buffer.duration;
      } catch (err) {
        console.error("Audio playback error:", err);
      }
    },
    [setLumiSpeaking]
  );

  const connect = useCallback(
    async ({ language = "python", onAnswer, onQuestion } = {}) => {
      if (connectingRef.current || connectedRef.current) {
        console.warn("Lumi is already connecting or connected.");
        return false;
      }

      const selectedLanguage =
        language?.toLowerCase() === "java" ? "java" : "python";

      const languageName =
        selectedLanguage === "java" ? "Java" : "Python";

      const systemInstruction =
        getSystemInstruction(selectedLanguage);

      const connectionId = ++connectionIdRef.current;

      connectingRef.current = true;

      try {
        setError("");
        setStatus("connecting");

        answerCallbackRef.current = onAnswer || null;
        questionCallbackRef.current = onQuestion || null;

        learnerBufferRef.current = "";
        lumiBufferRef.current = "";
        latestQuestionRef.current = "";

        answerConversationIdRef.current = null;
        conversationIdRef.current = 0;

        submittedAnswerIdsRef.current = new Set();

        microphoneEnabledRef.current = true;
        setIsMicrophoneOn(true);

        stopLumiPlayback();
        clearLearnerSpeechDetection();

        publishConversation([]);

        setLearnerTranscript("");
        setLumiTranscript("");
        setQuestion("Waiting for Lumi to start...");

        // Request microphone access.
        const stream =
          await navigator.mediaDevices.getUserMedia({
            audio: {
              channelCount: 1,
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });

        if (connectionId !== connectionIdRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return false;
        }

        microphoneRef.current = stream;

        // Obtain temporary Gemini token.
        const tokenData = await createLiveToken();

        if (connectionId !== connectionIdRef.current) {
          stopAudio();
          return false;
        }

        const token = tokenData?.token;

        if (!token) {
          throw new Error(
            "The backend did not return a Gemini token."
          );
        }

        const ai = new GoogleGenAI({
          apiKey: token,
          httpOptions: {
            apiVersion: "v1alpha",
          },
        });

        const audioContext = new AudioContext();

        audioContextRef.current = audioContext;

        await audioContext.resume();

        if (
          connectionId !== connectionIdRef.current ||
          audioContext.state === "closed"
        ) {
          throw new Error(
            "Audio initialization was interrupted."
          );
        }

        const session = await ai.live.connect({
          model: MODEL,

          config: {
            responseModalities: [Modality.AUDIO],

            systemInstruction,

            inputAudioTranscription: {
              languageCodes: ["en-IN"],
              mode: "VERBATIM",
            },

            outputAudioTranscription: {
              languageCodes: ["en-IN"],
              mode: "VERBATIM",
            },
          },

          callbacks: {
            onopen: () => {
              if (connectionId !== connectionIdRef.current) return;

              connectedRef.current = true;

              setStatus("connected");

              console.log(
                "Lumi connected for",
                languageName
              );
            },

            onmessage: (message) => {
              if (connectionId !== connectionIdRef.current) return;

              const content = message.serverContent;

              if (!content) return;

              if (
                content.inputTranscription ||
                content.outputTranscription ||
                content.turnComplete
              ) {
                console.log("Gemini transcription event:", {
                  input: content.inputTranscription,
                  output: content.outputTranscription,
                  turnComplete: content.turnComplete,
                });
              }

              // =====================================
              // LEARNER TRANSCRIPTION
              // =====================================

              const input = content.inputTranscription;
              const inputText = input?.text || "";

              if (inputText) {
                learnerBufferRef.current += inputText;

                setLearnerTranscript(
                  learnerBufferRef.current
                );

                if (!answerConversationIdRef.current) {
                  answerConversationIdRef.current =
                    findUnansweredConversation();
                }
              }

              // Explicit transcription completion.
              if (
                input?.finished &&
                learnerBufferRef.current.trim()
              ) {
                finalizeLearnerAnswer();
              }

              // =====================================
              // LUMI TRANSCRIPTION
              // =====================================

              const output = content.outputTranscription;
              const outputText = output?.text || "";

              if (outputText) {
                if (learnerBufferRef.current.trim()) {
                  console.log(
                    "Finalizing learner answer before Lumi responds."
                  );

                  finalizeLearnerAnswer();
                }

                lumiBufferRef.current += outputText;

                setLumiTranscript(lumiBufferRef.current);
              }

              // Finish Lumi's spoken response.
              if (output?.finished || content.turnComplete) {
                const spokenText =
                  lumiBufferRef.current.trim();

                if (spokenText) {
                  updateLumiQuestion(spokenText, true);
                }

                lumiBufferRef.current = "";
                setLumiTranscript("");
              } else if (outputText) {
                updateLumiQuestion(
                  lumiBufferRef.current,
                  false
                );
              }

              // =====================================
              // GENERATED AUDIO PLAYBACK
              // =====================================

              const parts = content.modelTurn?.parts || [];

              for (const part of parts) {
                if (part.inlineData?.data) {
                  playAudio(part.inlineData.data);
                }
              }

              // Handle interruption.
              if (content.interrupted) {
                stopLumiPlayback();
              }
            },

            onerror: (event) => {
              if (connectionId !== connectionIdRef.current) return;

              console.error("Gemini Live error:", event);

              setError(
                event.message ||
                  "Lumi connection error. Please reconnect."
              );

              connectedRef.current = false;
              connectingRef.current = false;

              setStatus("error");

              stopLumiPlayback();
            },

            onclose: (event) => {
              if (connectionId !== connectionIdRef.current) return;

              console.log(
                "Lumi connection closed:",
                event?.reason || ""
              );

              connectedRef.current = false;
              connectingRef.current = false;

              setStatus("disconnected");

              stopLumiPlayback();
              clearLearnerSpeechDetection();
            },
          },
        });

        if (connectionId !== connectionIdRef.current) {
          session.close();
          return false;
        }

        sessionRef.current = session;

        const microphoneSource =
          audioContext.createMediaStreamSource(stream);

        const processor =
          audioContext.createScriptProcessor(4096, 1, 1);

        processor.onaudioprocess = (event) => {
          if (
            connectionId !== connectionIdRef.current ||
            !connectedRef.current ||
            !sessionRef.current
          ) {
            return;
          }

          const context = audioContextRef.current;

          if (!context || context.state !== "running") return;

          const input =
            event.inputBuffer.getChannelData(0);

          // Detect the learner's real voice activity.
          if (microphoneEnabledRef.current) {
            detectLearnerSpeech(input);
          } else {
            clearLearnerSpeechDetection();
            return;
          }

          // Convert microphone audio to Gemini's expected format.
          const resampled = resampleAudio(
            input,
            context.sampleRate,
            16000
          );

          const pcm = floatToPCM16(resampled);

          const base64 = arrayBufferToBase64(pcm.buffer);

          try {
            sessionRef.current.sendRealtimeInput({
              audio: {
                data: base64,
                mimeType: "audio/pcm;rate=16000",
              },
            });
          } catch (err) {
            console.error(
              "Microphone streaming error:",
              err
            );
          }
        };

        microphoneSource.connect(processor);
        processor.connect(audioContext.destination);

        sourceRef.current = microphoneSource;
        processorRef.current = processor;

        // Start the interview in the selected language.
        session.sendRealtimeInput({
          text: `
Start the ${languageName} technical interview now.
Introduce yourself briefly as Lumi.
Ask only the first ${languageName} fundamentals question.
Do not explain the answer.
Then stop speaking and wait for the learner.
`,
        });

        connectedRef.current = true;
        connectingRef.current = false;

        setStatus("connected");

        console.log(
          "Lumi microphone and audio are ready."
        );

        return true;
      } catch (err) {
        console.error("Unable to connect Lumi:", err);

        if (connectionId === connectionIdRef.current) {
          setError(
            err.message || "Unable to connect to Lumi."
          );

          setStatus("error");

          connectedRef.current = false;
          connectingRef.current = false;

          if (sessionRef.current) {
            try {
              sessionRef.current.close();
            } catch (closeError) {
              console.warn(
                "Session cleanup:",
                closeError
              );
            }

            sessionRef.current = null;
          }

          stopAudio();
        }

        return false;
      }
    },
    [
      findUnansweredConversation,
      finalizeLearnerAnswer,
      playAudio,
      publishConversation,
      stopAudio,
      stopLumiPlayback,
      clearLearnerSpeechDetection,
      detectLearnerSpeech,
      updateLumiQuestion,
    ]
  );

  // Toggle microphone without changing the camera or interview.
  const toggleMicrophone = useCallback(() => {
    microphoneEnabledRef.current =
      !microphoneEnabledRef.current;

    const enabled = microphoneEnabledRef.current;

    setIsMicrophoneOn(enabled);

    if (!enabled) {
      clearLearnerSpeechDetection();
    }

    console.log(
      "Learner microphone:",
      enabled ? "ON" : "OFF"
    );

    return enabled;
  }, [clearLearnerSpeechDetection]);

  // Return the current microphone stream for session recording.
  const getMicrophoneStream = useCallback(() => {
    return microphoneRef.current;
  }, []);

  const disconnect = useCallback(() => {
    connectionIdRef.current += 1;

    connectedRef.current = false;
    connectingRef.current = false;

    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (err) {
        console.warn("Gemini session cleanup:", err);
      }

      sessionRef.current = null;
    }

    stopAudio();

    setStatus("disconnected");

    console.log("Lumi disconnected.");
  }, [stopAudio]);

  return {
    connect,
    disconnect,

    flushPendingAnswer,

    toggleMicrophone,

    isMicrophoneOn,

    // NEW: Active speaker states used by LiveInterview.jsx.
    isLumiSpeaking,
    isLearnerSpeaking,

    getMicrophoneStream,

    status,
    question,
    conversation,

    learnerTranscript,
    lumiTranscript,

    error,
  };
}
