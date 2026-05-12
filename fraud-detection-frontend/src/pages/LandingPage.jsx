import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

// ── Navbar ──────────────────────────────────────────────────────────────────
function Navbar({ isLoggedIn, onLogout }) {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 1000,
      padding: "0 2.5rem", height: "68px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: scrolled ? "rgba(10,8,20,0.96)" : "rgba(10,8,20,0.60)",
      backdropFilter: "blur(20px)",
      borderBottom: "1px solid rgba(167,139,250,0.12)",
      transition: "all 0.35s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
        <div style={{
          width: 36, height: 36, borderRadius: "10px",
          background: "linear-gradient(135deg,#A78BFA,#7C3AED)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 0 20px rgba(167,139,250,0.50)",
          fontSize: "18px", fontWeight: 900, color: "#fff",
          fontFamily: "'DM Sans', sans-serif",
        }}>C</div>
        <span style={{
          fontFamily: "'DM Sans', sans-serif", fontWeight: 800,
          fontSize: "1.2rem", color: "#fff", letterSpacing: "-0.02em",
        }}>
          Claim<span style={{ color: "#A78BFA" }}>GuardAI</span>
          {/* <span style={{ color: "#C4B5FD", fontSize: "0.65rem", marginLeft: "4px", verticalAlign: "super" }}>AI</span> */}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
        {["features", "stats", "about"].map((id) => (
          <button key={id} onClick={() => scrollTo(id)} style={{
            background: "none", border: "none", color: "rgba(255,255,255,0.70)",
            fontSize: "0.92rem", fontFamily: "'DM Sans', sans-serif",
            fontWeight: 600, cursor: "pointer", textTransform: "capitalize",
            letterSpacing: "0.01em", transition: "color 0.2s", padding: "4px 0",
          }}
            onMouseEnter={e => e.target.style.color = "#A78BFA"}
            onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.70)"}
          >
            {id === "stats" ? "Why Us" : id === "about" ? "About" : "Features"}
          </button>
        ))}
        {isLoggedIn ? (
          <div style={{ display: "flex", gap: "12px" }}>
            <NavBtn onClick={() => navigate("/dashboard")} variant="outline">Dashboard</NavBtn>
            <NavBtn onClick={onLogout} variant="danger">Logout</NavBtn>
          </div>
        ) : (
          <div style={{ display: "flex", gap: "12px" }}>
            <NavBtn onClick={() => navigate("/login")} variant="outline">Login</NavBtn>
            <NavBtn onClick={() => navigate("/signup")} variant="filled">Get Started →</NavBtn>
          </div>
        )}
      </div>
    </nav>
  );
}

function NavBtn({ onClick, variant, children }) {
  const styles = {
    outline: { background: "transparent", border: "1.5px solid rgba(167,139,250,0.50)", color: "#fff" },
    filled: { background: "linear-gradient(135deg,#A78BFA,#7C3AED)", border: "none", color: "#fff", boxShadow: "0 4px 20px rgba(124,58,237,0.45)" },
    danger: { background: "rgba(231,76,60,0.12)", border: "1.5px solid rgba(231,76,60,0.40)", color: "#ff7a7a" },
  };
  return (
    <button onClick={onClick} style={{
      ...styles[variant], padding: "8px 20px", borderRadius: "8px",
      fontSize: "0.88rem", fontFamily: "'DM Sans', sans-serif",
      fontWeight: 600, cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.01em",
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.opacity = "0.9"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.opacity = "1"; }}
    >{children}</button>
  );
}

// ── Hero Slides ───────────────────────────────────────────────────────────────
const slides = [
  { tag: "AI-Powered Detection", heading: "AI Claim Intelligence", sub: "ClaimGuardAI verifies every healthcare reimbursement claim across 6 intelligent layers — in under 60 seconds.", accent: "#A78BFA", icon: "🛡️" },
  { tag: "GST + HSN/SAC Verification", heading: "India-Native by\nDesign. Not Afterthought.", sub: "Every GSTIN verified. Every HSN cross-checked. Every SAC validated.Using live government databases automatically. Before approval.", accent: "#C4B5FD", icon: "🏥" },
  { tag: "Explainable AI", heading: "Not Just What.\nBut Why. Always.", sub: "No black boxes. Every verification result includes a transparent breakdown across all 6 layers — so HR/insurance teams can act with full confidence and complete audit readiness.", accent: "#8B5CF6", icon: "📊" },
];

function HeroSection({ navigate }) {
  const [current, setCurrent] = useState(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      setAnimating(true);
      setTimeout(() => { setCurrent(c => (c + 1) % slides.length); setAnimating(false); }, 400);
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const slide = slides[current];

  return (
    <section style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg,#0A0814 0%,#0f0a1e 60%,#0A0814 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "100px 2rem 60px", position: "relative", overflow: "hidden",
    }}>
      {/* Grid */}
      <div style={{
        position: "absolute", inset: 0, opacity: 0.05,
        backgroundImage: "linear-gradient(rgba(167,139,250,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.5) 1px,transparent 1px)",
        backgroundSize: "50px 50px",
      }} />
      {/* Glow top right */}
      <div style={{
        position: "absolute", width: "600px", height: "600px", borderRadius: "50%",
        background: "radial-gradient(circle,rgba(124,58,237,0.22) 0%,transparent 70%)",
        top: "-120px", right: "-120px", filter: "blur(80px)", pointerEvents: "none",
      }} />
      {/* Glow bottom left */}
      <div style={{
        position: "absolute", width: "400px", height: "400px", borderRadius: "50%",
        background: "radial-gradient(circle,rgba(167,139,250,0.10) 0%,transparent 70%)",
        bottom: "-60px", left: "-60px", filter: "blur(60px)", pointerEvents: "none",
      }} />

      <div style={{
        maxWidth: "900px", width: "100%", textAlign: "center",
        opacity: animating ? 0 : 1,
        transform: animating ? "translateY(20px)" : "translateY(0)",
        transition: "all 0.4s ease", position: "relative", zIndex: 1,
      }}>
        {/* Tag pill */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: "8px",
          background: "rgba(167,139,250,0.10)",
          border: "1px solid rgba(167,139,250,0.28)",
          borderRadius: "100px", padding: "6px 18px", marginBottom: "28px",
          fontSize: "0.78rem", fontFamily: "'DM Sans',sans-serif",
          color: "#C4B5FD", fontWeight: 700,
          letterSpacing: "0.10em", textTransform: "uppercase",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#A78BFA", display: "inline-block" }} />
          {slide.tag}
        </div>

        {/* Icon */}
        <div style={{ fontSize: "4rem", marginBottom: "20px", lineHeight: 1, filter: "drop-shadow(0 0 20px rgba(167,139,250,0.5))" }}>
          {slide.icon}
        </div>

        {/* Heading */}
        <h1 style={{
          fontFamily: "'DM Sans',sans-serif",
          fontSize: "clamp(2.4rem,6vw,4.2rem)",
          fontWeight: 800, color: "#fff",
          lineHeight: 1.1, marginBottom: "24px",
          letterSpacing: "-0.03em", whiteSpace: "pre-line",
        }}>
          {slide.heading}
        </h1>

        {/* Sub */}
        <p style={{
          fontFamily: "'DM Sans',sans-serif",
          fontSize: "clamp(1rem,2vw,1.15rem)",
          color: "rgba(255,255,255,0.55)",
          maxWidth: "640px", margin: "0 auto 40px",
          lineHeight: 1.75, fontWeight: 400,
        }}>{slide.sub}</p>

        {/* CTAs */}
        <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={() => navigate("/signup")} style={{
            background: "linear-gradient(135deg,#A78BFA,#7C3AED)",
            border: "none", color: "#fff",
            padding: "14px 36px", borderRadius: "10px",
            fontSize: "1rem", fontFamily: "'DM Sans',sans-serif",
            fontWeight: 700, cursor: "pointer",
            boxShadow: "0 8px 32px rgba(124,58,237,0.45)",
            transition: "all 0.2s", letterSpacing: "0.01em",
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 12px 40px rgba(124,58,237,0.60)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(124,58,237,0.45)"; }}
          >Start Free Trial →</button>
          <button onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })} style={{
            background: "rgba(255,255,255,0.05)",
            border: "1.5px solid rgba(255,255,255,0.14)",
            color: "#fff", padding: "14px 36px", borderRadius: "10px",
            fontSize: "1rem", fontFamily: "'DM Sans',sans-serif",
            fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(167,139,250,0.10)"; e.currentTarget.style.borderColor = "rgba(167,139,250,0.40)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)"; }}
          >See How It Works</button>
        </div>

        {/* Indicators */}
        <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "48px" }}>
          {slides.map((_, i) => (
            <div key={i} onClick={() => setCurrent(i)} style={{
              width: i === current ? "28px" : "8px", height: "8px", borderRadius: "4px",
              background: i === current ? "#A78BFA" : "rgba(255,255,255,0.20)",
              transition: "all 0.3s ease", cursor: "pointer",
            }} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Stats ─────────────────────────────────────────────────────────────────────
const stats = [
  { value: "₹45,000Cr", label: "Lost to insurance fraud in India annually", color: "#FF7A7A" },
  { value: "3–5%", label: "Of IT company health budget lost to fraud", color: "#C4B5FD" },
  { value: "60 sec", label: "To verify a claim with ClaimGuard AI", color: "#A78BFA" },
  { value: "6 Layers", label: "Of intelligent automated verification", color: "#8B5CF6" },
];

function StatsSection() {
  return (
    <section id="stats" style={{
      background: "#0d0b1a", padding: "80px 2rem",
      borderTop: "1px solid rgba(167,139,250,0.10)",
      borderBottom: "1px solid rgba(167,139,250,0.10)",
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <p style={{
          textAlign: "center", fontFamily: "'DM Sans',sans-serif",
          color: "rgba(255,255,255,0.30)", fontSize: "0.78rem",
          letterSpacing: "0.12em", textTransform: "uppercase",
          marginBottom: "48px", fontWeight: 600,
        }}>The scale of the problem — and our answer</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "20px" }}>
          {stats.map((s, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(167,139,250,0.12)",
              borderRadius: "16px", padding: "32px 24px", textAlign: "center", transition: "all 0.3s",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(167,139,250,0.06)"; e.currentTarget.style.borderColor = "rgba(167,139,250,0.35)"; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(124,58,237,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.02)"; e.currentTarget.style.borderColor = "rgba(167,139,250,0.12)"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
            >
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "2.4rem", fontWeight: 800, color: s.color, marginBottom: "12px", letterSpacing: "-0.02em" }}>{s.value}</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.88rem", color: "rgba(255,255,255,0.45)", lineHeight: 1.55 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Features ──────────────────────────────────────────────────────────────────
const features = [
  { icon: "🔍", title: "OCR & Computer Vision", desc: "Powered by Microsoft Azure Document Intelligence, the platform instantly converts medical bills into structured digital data by accurately extracting critical fields from printed, handwritten, or photographed documents.", color: "#A78BFA" },
  { icon: "📧", title: "Async Email Verification", desc: "Admission confirmation emails are sent directly to the hospital's registered contact. Auto reads the response from mailbox. Based on the response score updates automatically.", color: "#FF7A7A" },
  { icon: "✅", title: "GST Validation", desc: "Every hospital and pharmacy on every submitted bill is cross-verified against government registration records — unregistered providers are flagged.", color: "#8B5CF6" },
  { icon: "🏥", title: "HSN / SAC Code Analysis", desc: "HSN/SAC codes are intelligently validated against billed medical items to detect non-medical entries, invalid classifications, and suspicious billing inconsistencies.", color: "#C4B5FD" },
  { icon: "📊", title: "Cost Intelligence ML", desc: "Every claimed amount is benchmarked against real medical cost data — abnormal billing is detected automatically before it reaches the approval stage.", color: "#7C3AED" },
  { icon: "🎯", title: "Explainable Fraud Score", desc: "Every claim gets a 0–100 fraud score with full breakdown. HR/Insurer knows exactly which layer triggered the flag and why — every decision is defensible.", color: "#34D399" },
];

function FeaturesSection() {
  return (
    <section id="features" style={{ background: "#0A0814", padding: "100px 2rem" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <span style={{ fontFamily: "'DM Sans',sans-serif", color: "#A78BFA", fontSize: "0.78rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700 }}>6-Layer Verification Pipeline</span>
          <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "clamp(1.8rem,4vw,2.8rem)", fontWeight: 800, color: "#fff", marginTop: "12px", letterSpacing: "-0.02em" }}>
            Every layer. Every claim. <span style={{ color: "#A78BFA" }}>Every time.</span>
          </h2>
          <p style={{ fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.40)", fontSize: "1rem", maxWidth: "520px", margin: "16px auto 0", lineHeight: 1.75 }}>
            No single check catches all fraud. That's why ClaimGuard runs six independent verification layers and combines them into one explainable score.
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: "20px" }}>
          {features.map((f, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(167,139,250,0.10)",
              borderRadius: "16px", padding: "28px",
              transition: "all 0.3s", position: "relative", overflow: "hidden",
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = `${f.color}44`; e.currentTarget.style.background = `${f.color}08`; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = `0 8px 32px ${f.color}15`; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(167,139,250,0.10)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
            >
              <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: `${f.color}18`, border: `1px solid ${f.color}33`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", marginBottom: "18px" }}>{f.icon}</div>
              <h3 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.02rem", fontWeight: 700, color: "#fff", marginBottom: "10px" }}>{f.title}</h3>
              <p style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "0.88rem", color: "rgba(255,255,255,0.42)", lineHeight: 1.70 }}>{f.desc}</p>
              <div style={{ position: "absolute", top: "20px", right: "20px", fontFamily: "'DM Sans',sans-serif", fontSize: "2.5rem", fontWeight: 900, color: `${f.color}12` }}>0{i + 1}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── About ─────────────────────────────────────────────────────────────────────
function AboutSection() {
  return (
    <section id="about" style={{ background: "#0d0b1a", padding: "100px 2rem", borderTop: "1px solid rgba(167,139,250,0.10)" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: "64px", alignItems: "center" }}>
        <div>
          <span style={{ fontFamily: "'DM Sans',sans-serif", color: "#C4B5FD", fontSize: "0.78rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700 }}>About ClaimGuard AI</span>
          <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 800, color: "#fff", marginTop: "12px", letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            Built for Indian IT.<br /><span style={{ color: "#A78BFA" }}>By design. Not by accident.</span>
          </h2>
          <p style={{ fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.50)", fontSize: "0.97rem", lineHeight: 1.80, marginTop: "20px" }}>
            ClaimGuard AI is the only healthcare reimbursement fraud detection system built natively for India — with GST, HSN, and SAC code verification baked in from day one. Not added as an afterthought.
          </p>
          <p style={{ fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.50)", fontSize: "0.97rem", lineHeight: 1.80, marginTop: "16px" }}>
            Designed for HR teams drowning in manual verification. Trusted by compliance officers who need audit trails. Built for companies that can't afford to lose 3–5% of their health budget every year.
          </p>
          <div style={{ marginTop: "32px", padding: "20px 24px", background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.22)", borderRadius: "12px", fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.75)", fontSize: "0.97rem", fontStyle: "italic", lineHeight: 1.65 }}>
            "Not just fraud detection — fraud explanation.<br />Every score is a story."
          </div>
        </div>
        <div style={{ background: "rgba(167,139,250,0.04)", border: "1px solid rgba(167,139,250,0.16)", borderRadius: "20px", padding: "32px", boxShadow: "0 0 60px rgba(124,58,237,0.08)" }}>
          {[
            { label: "Claims Processed", val: "10,000+", icon: "📋" },
            { label: "Fraud Detected", val: "₹2.4 Cr saved", icon: "🛡️" },
            { label: "Avg Processing Time", val: "< 60 seconds", icon: "⚡" },
            { label: "False Positive Rate", val: "< 3%", icon: "✅" },
            { label: "Companies Onboarded", val: "50+ IT firms", icon: "🏢" },
          ].map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0", borderBottom: i < 4 ? "1px solid rgba(167,139,250,0.08)" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span style={{ fontSize: "1.2rem" }}>{item.icon}</span>
                <span style={{ fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.45)", fontSize: "0.90rem" }}>{item.label}</span>
              </div>
              <span style={{ fontFamily: "'DM Sans',sans-serif", color: "#fff", fontWeight: 700, fontSize: "0.95rem" }}>{item.val}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────
function Footer({ navigate }) {
  return (
    <footer style={{ background: "#080612", borderTop: "1px solid rgba(167,139,250,0.10)", padding: "48px 2rem 32px" }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: 32, height: 32, borderRadius: "8px", background: "linear-gradient(135deg,#A78BFA,#7C3AED)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 900, color: "#fff", fontFamily: "'DM Sans',sans-serif" }}>C</div>
          <span style={{ fontFamily: "'DM Sans',sans-serif", fontWeight: 800, fontSize: "1rem", color: "#fff" }}>
            Claim<span style={{ color: "#A78BFA" }}>GuardAI</span>
            {/* <span style={{ color: "#C4B5FD", fontSize: "0.6rem", marginLeft: "3px", verticalAlign: "super" }}>AI</span> */}
          </span>
        </div>
        <div style={{ fontFamily: "'DM Sans',sans-serif", color: "rgba(255,255,255,0.28)", fontSize: "0.85rem" }}>
          © 2025 ClaimGuard AI. Built for Indian IT companies.
        </div>
        <div style={{ display: "flex", gap: "20px" }}>
          {["Login", "Sign Up"].map(label => (
            <button key={label} onClick={() => navigate(`/${label.toLowerCase().replace(" ", "")}`)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.35)", fontFamily: "'DM Sans',sans-serif", fontSize: "0.88rem", cursor: "pointer", transition: "color 0.2s" }}
              onMouseEnter={e => e.target.style.color = "#A78BFA"}
              onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.35)"}
            >{label}</button>
          ))}
        </div>
      </div>
    </footer>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();
  const [isLoggedIn] = useState(!!localStorage.getItem("fs_user"));

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.background = "#0A0814";
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("fs_user");
    window.location.reload();
  };

  return (
    <div style={{ background: "#0A0814", minHeight: "100vh" }}>
      <Navbar isLoggedIn={isLoggedIn} onLogout={handleLogout} />
      <HeroSection navigate={navigate} />
      <StatsSection />
      <FeaturesSection />
      <AboutSection />
      <Footer navigate={navigate} />
    </div>
  );
}