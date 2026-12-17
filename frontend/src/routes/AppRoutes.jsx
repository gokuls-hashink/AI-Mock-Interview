
import { Navigate, Route, Routes } from "react-router-dom";

import MockInterviewDashboard from "../pages/MockInterview/Dashboard/MockInterviewDashboard";
import LiveInterview from "../pages/MockInterview/LiveInterview/LiveInterview";
import InterviewResults from "../pages/MockInterview/Results/InterviewResults";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route
        path="/dashboard"
        element={<MockInterviewDashboard />}
      />

      <Route
        path="/live-interview"
        element={<LiveInterview />}
      />

      <Route
        path="/results/:sessionId"
        element={<InterviewResults />}
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
