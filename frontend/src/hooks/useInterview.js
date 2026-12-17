
import { useCallback, useState } from "react";
import {
  startInterview,
  getInterview,
  saveInterviewAnswer,
  endInterview,
} from "../services/interviewService";

export default function useInterview() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const start = useCallback(async (learnerId = null) => {
    try {
      setLoading(true);
      setError(null);

      const data = await startInterview(learnerId);
      setSession(data);

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSession = useCallback(async (sessionId) => {
    try {
      setLoading(true);
      const data = await getInterview(sessionId);
      setSession(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveAnswer = useCallback(
    async (sessionId, answerData) => {
      return await saveInterviewAnswer(sessionId, answerData);
    },
    []
  );

  const finish = useCallback(async (sessionId) => {
    try {
      setLoading(true);

      const data = await endInterview(sessionId);
      setSession(data.session);

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    session,
    loading,
    error,
    start,
    fetchSession,
    saveAnswer,
    finish,
  };
}
