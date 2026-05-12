// PASTE THIS INTO src/services/api.js

const BASE_URL = "http://localhost:8000";

// ── Token & User Helpers ──────────────────────────────────────────────────────
export const saveToken   = (token) => localStorage.setItem("fs_token", token);
export const getToken    = ()      => localStorage.getItem("fs_token");
export const removeToken = ()      => localStorage.removeItem("fs_token");

export const saveUser    = (user)  => localStorage.setItem("fs_user", JSON.stringify(user));
export const getUser     = ()      => {
  try {
    const u = localStorage.getItem("fs_user");
    return u ? JSON.parse(u) : null;
  } catch { return null; }
};
export const removeUser  = ()      => localStorage.removeItem("fs_user");
export const isLoggedIn  = ()      => !!getToken();

export const logout = () => {
  removeToken();
  removeUser();
  window.location.href = "/";
};

// ── Auth Headers ──────────────────────────────────────────────────────────────
const authHeaders = () => ({
  "Content-Type": "application/json",
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
});


// ── LOGIN ─────────────────────────────────────────────────────────────────────
export const loginUser = async (email, password) => {
  try {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.detail || "Login failed." };

    saveToken(data.token);

    try {
      const meRes = await fetch(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      if (meRes.ok) {
        const meData = await meRes.json();
        saveUser(meData);
        return { success: true, user: meData };
      }
    } catch (_) {}

    if (data.user) { saveUser(data.user); return { success: true, user: data.user }; }
    return { success: false, error: "Login succeeded but could not load profile." };
  } catch {
    return { success: false, error: "Cannot connect to server. Is the backend running on port 8000?" };
  }
};


// ── REGISTER ──────────────────────────────────────────────────────────────────
export const registerUser = async (formData) => {
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name:       formData.name,
        email:      formData.email,
        password:   formData.password,
        company:    formData.company    || null,
        role:       formData.role       || null,
        department: formData.department || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.detail || "Registration failed." };

    saveToken(data.token);

    try {
      const meRes = await fetch(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      if (meRes.ok) {
        const meData = await meRes.json();
        saveUser(meData);
        return { success: true, user: meData };
      }
    } catch (_) {}

    if (data.user) { saveUser(data.user); return { success: true, user: data.user }; }
    return { success: false, error: "Registration succeeded but could not load profile." };
  } catch {
    return { success: false, error: "Cannot connect to server. Is the backend running on port 8000?" };
  }
};


// ── GET CURRENT USER PROFILE ──────────────────────────────────────────────────
export const getMe = async () => {
  try {
    const token = getToken();
    if (!token) return null;
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    saveUser(data);
    return data;
  } catch {
    return null;
  }
};


// ── GET MY CLAIMS ─────────────────────────────────────────────────────────────
export const getMyClaims = async () => {
  try {
    const token = getToken();
    if (!token) return { claims: [], total: 0 };
    const res = await fetch(`${BASE_URL}/claims/my-claims`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { claims: [], total: 0 };
    return await res.json();
  } catch {
    return { claims: [], total: 0 };
  }
};


// ── UPLOAD FILE ───────────────────────────────────────────────────────────────
export const uploadFile = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${BASE_URL}/upload/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.detail || "Upload failed" };
    return { success: true, ...data };
  } catch {
    return { success: false, error: "Upload failed — is backend running?" };
  }
};

// Legacy alias
export const uploadBill = uploadFile;


// ── RUN OCR ───────────────────────────────────────────────────────────────────
export const runOCR = async (claim_id) => {
  try {
    const res = await fetch(`${BASE_URL}/ocr/extract/${claim_id}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.detail || "OCR failed" };
    return { success: true, ...data };
  } catch {
    return { success: false, error: "OCR failed — is backend running?" };
  }
};


// ── SEND VERIFICATION EMAIL ───────────────────────────────────────────────────
export const sendVerificationEmail = async (claim_id, to_email) => {
  try {
    const res = await fetch(
      `${BASE_URL}/email/send/${claim_id}?to_email=${encodeURIComponent(to_email)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      }
    );
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.detail || "Email failed" };
    return { success: true, ...data };
  } catch {
    return { success: false, error: "Email failed — is backend running?" };
  }
};


// ── GST VALIDATE ──────────────────────────────────────────────────────────────
// GET /gst/validate/{claim_id}
// Backend reads claim.gst_number (already stored by OCR layer) and runs format check
// No body or extra params needed — just claim_id
export const validateGST = async (claim_id) => {
  try {
    const res = await fetch(`${BASE_URL}/gst/validate/${claim_id}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "GST validation failed");
    return data;
    // Returns: { claim_id, gst_number, hospital_name, format_valid, confidence, explanation, gst_result }
  } catch (err) {
    throw new Error(err.message || "GST validation failed");
  }
};


// ── GST VERIFY ────────────────────────────────────────────────────────────────
// POST /gst/verify/{claim_id}?hr_valid=true&hr_name_match=true
//
// CRITICAL: Backend uses Query(...) params NOT a JSON body:
//   hr_valid: bool = Query(...)
//   hr_name_match: bool = Query(...)
// So we send as URL query params, NOT JSON body.
// FastAPI reads "true"/"false" strings and converts to Python bool automatically.
export const verifyGST = async (claim_id, hr_valid, hr_name_match) => {
  try {
    const params = new URLSearchParams({
      hr_valid:      String(hr_valid),       // FastAPI Query bool: "true" → True
      hr_name_match: String(hr_name_match),  // FastAPI Query bool: "false" → False
    });

    const res = await fetch(
      `${BASE_URL}/gst/verify/${claim_id}?${params.toString()}`,
      {
        method:  "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        // No body — all params are in the URL
      }
    );

    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "GST verification failed");
    return data;
    // Returns: { claim_id, gst_score_added, explanation[], cumulative_fraud_score, risk_level, gst_result }
  } catch (err) {
    throw new Error(err.message || "GST verification failed");
  }
};


// ── COST INTELLIGENCE ─────────────────────────────────────────────────────────
// POST /cost/analyze/{claim_id}
// No body needed — backend reads claim from DB using claim_id, builds items
// from claim.hospital_name + claim.amount, runs ML model, accumulates fraud score
// Returns: cost_analysis[], anomaly_count, risk_score, cost_risk, fraud_score_added,
//          cumulative_fraud_score, risk_level, cost_result, summary, confidence_score,
//          flags[], explanation[], pattern_flag, items_analyzed[]
export const analyzeCost = async (claim_id) => {
  try {
    const res = await fetch(`${BASE_URL}/cost/analyze/${claim_id}`, {
      method:  "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
      // No body — backend reads from DB
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Cost analysis failed");
    return data;
  } catch (err) {
    throw new Error(err.message || "Cost analysis failed");
  }
};
// ── TAMPERING DETECTION ───────────────────────────────────────────────────────
export const runTamperingDetection = async (claim_id) => {
  try {
    const res = await fetch(`${BASE_URL}/verify/tampering/${claim_id}`, {
      method:  "POST",
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Tampering detection failed");
    return data;
  } catch (err) {
    throw new Error(err.message || "Tampering detection failed");
  }
};
 

// ── FRAUD SCORE (final layer) ─────────────────────────────────────────────────
export const getFraudScore = async (claimId) => {
  try {
    const res = await fetch(`${BASE_URL}/score/${claimId}`, {
      headers: authHeaders(),
    });
    return res.json();
  } catch {
    return null;
  }
};