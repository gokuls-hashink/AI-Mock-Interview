
import { Navigate, Route, Routes } from "react-router-dom";

import MockInterviewDashboard from "../pages/MockInterview/Dashboard/MockInterviewDashboard";
import LiveInterview from "../pages/MockInterview/LiveInterview/LiveInterview";
import InterviewResults from "../pages/MockInterview/Results/InterviewResults";
import InterviewConfiguration from "../pages/MockInterview/admin/InterviewConfiguration/InterviewConfiguration";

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

      {/* Admin Interview Configuration */}
      <Route
        path="/admin/interview-configuration"
        element={<InterviewConfiguration />}
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
