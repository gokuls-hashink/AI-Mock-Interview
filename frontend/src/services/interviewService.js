
import axiosInstance from "../api/axiosInstance";

export const startInterview = async (
  learnerId = null,
  language = "python"
) => {
  const response = await axiosInstance.post("/interviews/start", {
    learnerId,
    language,
  });

  return response.data.data;
};

export const getInterview = async (sessionId) => {
  const response = await axiosInstance.get(
    `/interviews/${sessionId}`
  );

  return response.data.data;
};

export const saveInterviewAnswer = async (sessionId, answerData) => {
  const response = await axiosInstance.post(
    `/interviews/${sessionId}/answers`,
    answerData
  );

  return response.data.data;
};

export const endInterview = async (sessionId) => {
  const response = await axiosInstance.patch(
    `/interviews/${sessionId}/end`
  );

  return response.data.data;
};

export const getInterviewEvaluation = async (sessionId) => {
  const response = await axiosInstance.get(
    `/evaluations/${sessionId}`
  );

  return response.data.data;
};

export const createLiveToken = async () => {
  const response = await axiosInstance.post("/live/token");

  return response.data.data;
};

export const getDashboardData = async (
  learnerId = "test-learner-001"
) => {
  const response = await axiosInstance.get("/dashboard", {
    params: { learnerId },
  });

  return response.data.data;
};

/* =========================================
   INTERVIEW RECORDING APIs
========================================= */

// Upload interview video and audio
export const uploadInterviewRecording = async (
  sessionId,
  recordingBlob
) => {
  if (!sessionId) {
    throw new Error("Interview session ID is missing.");
  }

  if (!recordingBlob || recordingBlob.size === 0) {
    throw new Error("Recording is empty. Nothing to upload.");
  }

  const formData = new FormData();

  const mimeType = recordingBlob.type || "video/webm";
  const extension = mimeType.includes("mp4") ? "mp4" : "webm";

  formData.append(
    "recording",
    recordingBlob,
    `interview-${sessionId}.${extension}`
  );

  try {
    const response = await axiosInstance.post(
      `/interviews/${sessionId}/recording`,
      formData
    );

    console.log("Recording uploaded successfully:", response.data);

    return response.data.data;
  } catch (error) {
    console.error(
      "Recording upload failed:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// Retrieve recording metadata
export const getInterviewRecordingInfo = async (sessionId) => {
  if (!sessionId) {
    throw new Error("Interview session ID is missing.");
  }

  const response = await axiosInstance.get(
    `/interviews/${sessionId}/recording`
  );

  return response.data.data;
};

// Retrieve actual video Blob for Results page
export const getInterviewRecording = async (sessionId) => {
  if (!sessionId) {
    throw new Error("Interview session ID is missing.");
  }

  try {
    const response = await axiosInstance.get(
      `/interviews/${sessionId}/recording/download`,
      {
        responseType: "blob",
      }
    );

    const blob = response.data;

    if (!(blob instanceof Blob)) {
      throw new Error("Server did not return a video Blob.");
    }

    if (blob.size === 0) {
      throw new Error("The downloaded recording is empty.");
    }

    // Detect JSON error responses returned as Blobs
    if (blob.type.includes("application/json")) {
      const errorText = await blob.text();

      throw new Error(`Recording API error: ${errorText}`);
    }

    console.log("Recording downloaded successfully:", {
      sessionId,
      size: blob.size,
      type: blob.type,
    });

    return blob;
  } catch (error) {
    console.error(
      "Unable to retrieve interview recording:",
      error
    );

    throw error;
  }
};

// Download interview recording directly
export const downloadInterviewRecording = async (sessionId) => {
  if (!sessionId) {
    throw new Error("Interview session ID is missing.");
  }

  const blob = await getInterviewRecording(sessionId);

  const contentType = blob.type || "video/webm";
  const extension = contentType.includes("mp4") ? "mp4" : "webm";

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `interview-${sessionId}.${extension}`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
};
