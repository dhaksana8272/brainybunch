// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ClaimProvider } from "./context/ClaimContext";
import { isLoggedIn } from "./services/api";
import { useEmailToast } from "./hooks/useEmailToast";

// Pages
import LandingPage        from "./pages/LandingPage";
import LoginPage          from "./pages/LoginPage";
import SignupPage         from "./pages/SignupPage";
import ForgotPassword     from "./pages/ForgotPassword";
import Dashboard          from "./pages/Dashboard";
import DocumentUpload     from "./pages/DocumentUpload";
import OCREmail           from "./pages/OCREmail";
import GSTValidation      from "./pages/GSTValidation";
import CostIntelligence   from "./pages/CostIntelligence";
import TamperingDetection from "./pages/TamperingDetection";
import FraudScore         from "./pages/FraudScore";

// ── Protected route wrapper ───────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  return isLoggedIn() ? children : <Navigate to="/login" replace />;
}

// ── Layout that activates the global email-reply toast on ALL protected pages ─
// The hook polls GET /email/toast/{claim_id} every 15 s and pops a toast
// wherever the user currently is when hospital replies YES or NO.
function ProtectedLayout({ children }) {
  useEmailToast();           // ← single line wires up toasts globally
  return children;
}

function App() {
  return (
    <ClaimProvider>
      <BrowserRouter>
        <Routes>
          {/* ── Public ── */}
          <Route path="/"                element={<LandingPage />} />
          <Route path="/login"           element={<LoginPage />} />
          <Route path="/signup"          element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* ── Protected — all wrapped in ProtectedLayout for toast polling ── */}
          <Route path="/dashboard" element={
            <ProtectedRoute><ProtectedLayout><Dashboard /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/upload" element={
            <ProtectedRoute><ProtectedLayout><DocumentUpload /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/ocr-email" element={
            <ProtectedRoute><ProtectedLayout><OCREmail /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/gst-validation" element={
            <ProtectedRoute><ProtectedLayout><GSTValidation /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/cost-intelligence" element={
            <ProtectedRoute><ProtectedLayout><CostIntelligence /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/tampering" element={
            <ProtectedRoute><ProtectedLayout><TamperingDetection /></ProtectedLayout></ProtectedRoute>
          } />
          <Route path="/claim/fraud-score" element={
            <ProtectedRoute><ProtectedLayout><FraudScore /></ProtectedLayout></ProtectedRoute>
          } />

          {/* ── Fallback ── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ClaimProvider>
  );
}

export default App;