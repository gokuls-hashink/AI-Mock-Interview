
import axiosInstance from "../api/axiosInstance";

export const startInterview = async (learnerId = null) => {
  const response = await axiosInstance.post("/interviews/start", {
    learnerId,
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
export const getDashboardData = async (learnerId = "test-learner-001") => {
  const response = await axiosInstance.get("/dashboard", {
    params: { learnerId },
  });

  return response.data.data;
};