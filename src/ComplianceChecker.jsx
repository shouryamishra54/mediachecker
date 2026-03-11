import { useState, useRef } from "react";

// ── Synthetic regulatory data ───────────────────────────────────────────────
const REGULATORY_FRAMEWORKS = {
  FCC: {
    name: "FCC Broadcast Standards",
    rules: [
      "No obscene, indecent, or profane content during safe-harbor hours (6 AM – 10 PM)",
      "Political advertising must include sponsorship identification",
      "Children's programming must limit commercial content to 10.5 min/hr (weekends) and 12 min/hr (weekdays)",
      "Emergency Alert System (EAS) tones must not be simulated",
      "Closed-captioning required for all primetime broadcasts",
      "Station identification required at top of each hour",
    ],
  },
  GDPR: {
    name: "GDPR / Data Privacy",
    rules: [
      "No collection of personal data without explicit consent disclosure on-screen",
      "Children under 16 require verifiable parental consent for data collection",
      "Data retention policies must be clearly stated in content involving data solicitation",
      "Right-to-erasure must be communicated in data-collection segments",
      "Privacy policy URL must be displayed when soliciting user data",
    ],
  },
  ASA: {
    name: "ASA Advertising Standards",
    rules: [
      "Advertising must be clearly distinguishable from editorial content",
      "Health claims require substantiation and must not be misleading",
      "Comparative advertising must be factual and verifiable",
      "Testimonials must be genuine and reflect typical results",
      "Alcohol advertising must not target under-18 audiences",
      "No fear or distress tactics targeting vulnerable audiences",
    ],
  },
  COPPA: {
    name: "COPPA (Children's Privacy)",
    rules: [
      "No behavioral advertising directed at children under 13",
      "Personal information collection from children requires parental notice and consent",
      "Content directed at children must include parental guidance notices",
      "No push notifications or engagement hooks designed to manipulate children",
    ],
  },
};

const COMPANY_POLICIES = {
  "Brand Safety": [
    "Content must not appear adjacent to hate speech, violence, or extremist material",
    "Brand tone must remain professional; avoid polarizing political statements",
    "All talent/influencer partnerships must disclose paid relationships (#ad, #sponsored)",
    "No competitor brand names or logos visible without explicit clearance",
  ],
  "Content Standards": [
    "Violence must be rated and age-gated appropriately",
    "Sexual content restricted to platforms/time-slots with verified adult audiences",
    "Music and stock footage require cleared licensing (PRO documentation on file)",
    "On-screen text must meet WCAG 2.1 AA contrast ratio (4.5:1 minimum)",
    "Subtitles/captions must sync within ±0.5 seconds of spoken dialogue",
  ],
  "Diversity & Inclusion": [
    "Content must avoid stereotypes based on race, gender, religion, or disability",
    "Inclusive representation guidelines apply to all casting decisions",
    "Language accessibility: non-English content requires certified translation review",
  ],
  "Legal & Clearances": [
    "All news segments must cite primary sources on-screen",
    "Expert/medical advice segments must include professional credentials on-screen",
    "Disclaimers required for dramatized re-enactments",
    "Copyright clearance required for all third-party clips exceeding 3 seconds",
  ],
};

const SAMPLE_CONTENT = [
  {
    id: "c001",
    title: "Morning Show – Health Segment",
    type: "Broadcast",
    duration: "4:32",
    summary:
      "A lifestyle segment featuring a wellness influencer promoting a dietary supplement called 'VitaMax Pro'. The influencer claims the product 'cures chronic fatigue and boosts immunity by 300%'. No credentials are shown. The segment lacks a sponsorship disclosure. Background music plays throughout. The influencer references data collected via a QR code linked to a sign-up form but no privacy policy is displayed. The segment airs at 8 AM on a family channel.",
  },
  {
    id: "c002",
    title: "Children's Saturday Programming – Episode 12",
    type: "Children's TV",
    duration: "22:00",
    summary:
      "An animated educational series episode. The episode contains 15 minutes of commercial content including 3 toy advertisements and 2 fast-food promotions. One ad uses cartoon characters to make the product appear as part of the show. A segment encourages children to 'sign up online' to win prizes, asking for their name, email, and age. No parental consent notice is shown. An emergency alert tone sound effect is used during a dramatic scene.",
  },
  {
    id: "c003",
    title: "Evening News – Political Ad Block",
    type: "News Broadcast",
    duration: "1:00",
    summary:
      "A 60-second political advertisement for a local mayoral candidate running during the 6 PM news. The ad makes comparative claims about the opposing candidate's voting record. No sponsorship identification tagline ('Paid for by...') is included. The ad uses fear-based messaging about crime statistics without citing sources. A news chyron from a competitor network is briefly visible in B-roll footage.",
  },
  {
    id: "c004",
    title: "Late Night Comedy Special",
    type: "Entertainment",
    duration: "58:00",
    summary:
      "A stand-up comedy special airing at 9 PM. The performance includes strong profanity throughout (approximately 40 instances of explicit language) and one extended segment that includes sexual humor. The comedian makes several jokes relying on racial and gender stereotypes about specific ethnic groups. Background music includes recognizable copyrighted songs played for 8–12 seconds each without visible licensing credits. A disclaimer appears only at the very end.",
  },
  {
    id: "c005",
    title: "Digital Ad – Fintech App Launch",
    type: "Digital/Social",
    duration: "0:30",
    summary:
      "A 30-second pre-roll ad for a new fintech savings app. The ad shows testimonials from 'real users' claiming returns of '25% monthly guaranteed'. Small print is present but appears for only 1.5 seconds and fails WCAG contrast ratios. The ad targets users aged 16–22 on social platforms and includes a gamified referral scheme. No risk disclosure or regulatory financial disclaimer is shown. The ad references a competitor app by name without fact-checking the comparison claims.",
  },
];

// ── Build the analysis prompt ────────────────────────────────────────────────
function buildPrompt(content, frameworks, policies) {
  const fwText = frameworks
    .map((f) => {
      const fw = REGULATORY_FRAMEWORKS[f];
      return `### ${fw.name}\n${fw.rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;
    })
    .join("\n\n");

  const polText = Object.entries(policies)
    .map(
      ([cat, rules]) =>
        `### Company Policy – ${cat}\n${rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}`
    )
    .join("\n\n");

  return `You are a senior media compliance officer with 20 years of experience in broadcast regulation, advertising standards, and data privacy law.

Analyze the following media content against the regulatory frameworks and company policies below. Return ONLY a valid JSON object — no markdown, no prose outside the JSON.

=== REGULATORY FRAMEWORKS ===
${fwText}

=== COMPANY POLICIES ===
${polText}

=== CONTENT TO ANALYZE ===
Title: ${content.title}
Type: ${content.type}
Duration: ${content.duration}
Summary: ${content.summary}

Return this exact JSON structure:
{
  "overallScore": <integer 0-100>,
  "riskLevel": "<CRITICAL|HIGH|MEDIUM|LOW|PASS>",
  "executiveSummary": "<2-3 sentence summary>",
  "issues": [
    {
      "id": "<short unique id>",
      "severity": "<CRITICAL|HIGH|MEDIUM|LOW>",
      "category": "<regulatory framework or policy category name>",
      "rule": "<the specific rule violated>",
      "finding": "<what was found in the content>",
      "impact": "<legal/reputational/financial impact explanation>",
      "recommendation": "<specific actionable fix>",
      "effortToFix": "<Low|Medium|High>",
      "deadline": "<Immediate|Before Air|Within 30 Days|Advisory>"
    }
  ],
  "compliantAreas": ["<area that passed>"],
  "topPriority": "<single most important fix to make first>"
}`;
}

// ── Severity config ──────────────────────────────────────────────────────────
const SEV = {
  CRITICAL: { bg: "bg-red-950", border: "border-red-500", text: "text-red-400", dot: "#ef4444" },
  HIGH: { bg: "bg-orange-950", border: "border-orange-500", text: "text-orange-400", dot: "#f97316" },
  MEDIUM: { bg: "bg-yellow-950", border: "border-yellow-500", text: "text-yellow-400", dot: "#eab308" },
  LOW: { bg: "bg-blue-950", border: "border-blue-500", text: "text-blue-400", dot: "#3b82f6" },
};

const RISK_CONFIG = {
  CRITICAL: { color: "text-red-400", bg: "bg-red-900/40", border: "border-red-500" },
  HIGH: { color: "text-orange-400", bg: "bg-orange-900/40", border: "border-orange-500" },
  MEDIUM: { color: "text-yellow-400", bg: "bg-yellow-900/40", border: "border-yellow-500" },
  LOW: { color: "text-blue-400", bg: "bg-blue-900/40", border: "border-blue-500" },
  PASS: { color: "text-emerald-400", bg: "bg-emerald-900/40", border: "border-emerald-500" },
};

// ── Score Ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const r = 44;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#eab308" : score >= 40 ? "#f97316" : "#ef4444";
  return (
    <svg width="120" height="120" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
      <circle
        cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        style={{ transition: "stroke-dasharray 1s ease" }}
      />
      <text x="60" y="55" textAnchor="middle" fill={color} fontSize="22" fontWeight="bold" fontFamily="monospace">{score}</text>
      <text x="60" y="72" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">/100</text>
    </svg>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function ComplianceChecker() {
  const [step, setStep] = useState("configure"); // configure | analyzing | results
  const [selectedContent, setSelectedContent] = useState(null);
  const [customContent, setCustomContent] = useState({ title: "", type: "", duration: "", summary: "" });
  const [useCustom, setUseCustom] = useState(false);
  const [selectedFrameworks, setSelectedFrameworks] = useState(["FCC", "ASA"]);
  const [selectedPolicies, setSelectedPolicies] = useState(["Brand Safety", "Content Standards"]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [expandedIssue, setExpandedIssue] = useState(null);
  const [activeTab, setActiveTab] = useState("issues");
  const abortRef = useRef(null);

  const toggleItem = (arr, setArr, item) =>
    setArr(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);

  const runAnalysis = async () => {
    const content = useCustom ? customContent : selectedContent;
    if (!content || !selectedFrameworks.length || !selectedPolicies.length) return;

    const filteredPolicies = {};
    selectedPolicies.forEach((p) => { filteredPolicies[p] = COMPANY_POLICIES[p]; });

    setStep("analyzing");
    setReport(null);
    setError(null);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: buildPrompt(content, selectedFrameworks, filteredPolicies) }],
        }),
      });
      const data = await res.json();
      const raw = data.content?.map((b) => b.text || "").join("").replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(raw);
      setReport({ ...parsed, contentTitle: content.title, contentType: content.type });
      setStep("results");
    } catch (e) {
      setError("Analysis failed: " + e.message);
      setStep("configure");
    }
  };

  // ── CONFIGURE SCREEN ──────────────────────────────────────────────────────
  if (step === "configure") {
    return (
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#020817", minHeight: "100vh", color: "#e2e8f0" }}>
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

        {/* Header */}
        <div style={{ borderBottom: "1px solid #1e293b", padding: "20px 32px", display: "flex", alignItems: "center", gap: "14px", background: "rgba(2,8,23,0.95)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>⚖</div>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, letterSpacing: "0.02em", color: "#f8fafc" }}>COMPLIANCE<span style={{ color: "#3b82f6" }}>AI</span></div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.15em" }}>MEDIA CONTENT COMPLIANCE SYSTEM v2.0</div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            {["FCC", "GDPR", "ASA", "COPPA"].map(f => (
              <span key={f} style={{ fontSize: 9, padding: "2px 8px", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, color: "#64748b", letterSpacing: "0.1em" }}>{f}</span>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 24px" }}>
          {/* Hero */}
          <div style={{ marginBottom: 40, padding: "32px", background: "linear-gradient(135deg,#0f172a,#1e1b4b)", border: "1px solid #312e81", borderRadius: 16, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, background: "radial-gradient(circle,rgba(99,102,241,0.15),transparent)", borderRadius: "50%" }} />
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 32, fontWeight: 800, marginBottom: 8, color: "#f8fafc" }}>AI-Powered Media Compliance</div>
            <div style={{ fontSize: 13, color: "#94a3b8", maxWidth: 640, lineHeight: 1.7 }}>
              Upload or select media content and let AI analyze it against regulatory frameworks (FCC, GDPR, ASA, COPPA) and company policy — generating a detailed compliance report with actionable remediation steps.
            </div>
            <div style={{ marginTop: 20, display: "flex", gap: 20, flexWrap: "wrap" }}>
              {[["⚡", "Instant Analysis", "AI-powered in seconds"], ["📋", "Full Reports", "Issue-by-issue breakdowns"], ["🔧", "Fix Guidance", "Specific remediation steps"], ["📊", "Risk Scoring", "0–100 compliance score"]].map(([icon, title, sub]) => (
                <div key={title} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 20 }}>{icon}</span>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#c7d2fe" }}>{title}</div>
                    <div style={{ fontSize: 10, color: "#64748b" }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            {/* Left column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Content selection */}
              <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: 24 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#3b82f6", marginBottom: 16 }}>▸ STEP 1 — SELECT CONTENT</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                  <button onClick={() => setUseCustom(false)} style={{ flex: 1, padding: "8px", background: !useCustom ? "#1e3a5f" : "#1e293b", border: `1px solid ${!useCustom ? "#3b82f6" : "#334155"}`, borderRadius: 8, color: !useCustom ? "#93c5fd" : "#64748b", fontSize: 11, cursor: "pointer", letterSpacing: "0.1em" }}>SAMPLE CONTENT</button>
                  <button onClick={() => setUseCustom(true)} style={{ flex: 1, padding: "8px", background: useCustom ? "#1e3a5f" : "#1e293b", border: `1px solid ${useCustom ? "#3b82f6" : "#334155"}`, borderRadius: 8, color: useCustom ? "#93c5fd" : "#64748b", fontSize: 11, cursor: "pointer", letterSpacing: "0.1em" }}>CUSTOM INPUT</button>
                </div>

                {!useCustom ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {SAMPLE_CONTENT.map((c) => (
                      <div key={c.id} onClick={() => setSelectedContent(c)} style={{ padding: "12px 14px", background: selectedContent?.id === c.id ? "#1e3a5f" : "#1e293b", border: `1px solid ${selectedContent?.id === c.id ? "#3b82f6" : "#334155"}`, borderRadius: 8, cursor: "pointer", transition: "all 0.15s" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: selectedContent?.id === c.id ? "#93c5fd" : "#e2e8f0" }}>{c.title}</span>
                          <span style={{ fontSize: 10, color: "#475569", background: "#0f172a", padding: "2px 6px", borderRadius: 4 }}>{c.type}</span>
                        </div>
                        <div style={{ fontSize: 10, color: "#475569" }}>{c.duration} · {c.summary.slice(0, 80)}…</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {[["title", "Content Title"], ["type", "Content Type (e.g. Broadcast, Digital)"], ["duration", "Duration (e.g. 3:45)"]].map(([field, placeholder]) => (
                      <input key={field} placeholder={placeholder} value={customContent[field]} onChange={e => setCustomContent({ ...customContent, [field]: e.target.value })}
                        style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 11, outline: "none", fontFamily: "inherit" }} />
                    ))}
                    <textarea placeholder="Content summary — describe scenes, dialogue themes, disclosures present/absent, sponsorships, audience, platform..."
                      value={customContent.summary} onChange={e => setCustomContent({ ...customContent, summary: e.target.value })} rows={5}
                      style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 11, outline: "none", fontFamily: "inherit", resize: "vertical" }} />
                  </div>
                )}
              </div>
            </div>

            {/* Right column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Frameworks */}
              <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: 24 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#8b5cf6", marginBottom: 16 }}>▸ STEP 2 — REGULATORY FRAMEWORKS</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {Object.entries(REGULATORY_FRAMEWORKS).map(([key, fw]) => (
                    <div key={key} onClick={() => toggleItem(selectedFrameworks, setSelectedFrameworks, key)}
                      style={{ padding: "12px 14px", background: selectedFrameworks.includes(key) ? "#2e1065" : "#1e293b", border: `1px solid ${selectedFrameworks.includes(key) ? "#8b5cf6" : "#334155"}`, borderRadius: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: selectedFrameworks.includes(key) ? "#c4b5fd" : "#94a3b8" }}>{fw.name}</div>
                        <div style={{ fontSize: 10, color: "#475569" }}>{fw.rules.length} rules</div>
                      </div>
                      <div style={{ width: 18, height: 18, borderRadius: 4, background: selectedFrameworks.includes(key) ? "#7c3aed" : "transparent", border: `1px solid ${selectedFrameworks.includes(key) ? "#7c3aed" : "#475569"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "white" }}>
                        {selectedFrameworks.includes(key) ? "✓" : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Policies */}
              <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: 24 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#10b981", marginBottom: 16 }}>▸ STEP 3 — COMPANY POLICIES</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {Object.entries(COMPANY_POLICIES).map(([cat, rules]) => (
                    <div key={cat} onClick={() => toggleItem(selectedPolicies, setSelectedPolicies, cat)}
                      style={{ padding: "12px 14px", background: selectedPolicies.includes(cat) ? "#052e16" : "#1e293b", border: `1px solid ${selectedPolicies.includes(cat) ? "#10b981" : "#334155"}`, borderRadius: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: selectedPolicies.includes(cat) ? "#6ee7b7" : "#94a3b8" }}>{cat}</div>
                        <div style={{ fontSize: 10, color: "#475569" }}>{rules.length} policies</div>
                      </div>
                      <div style={{ width: 18, height: 18, borderRadius: 4, background: selectedPolicies.includes(cat) ? "#059669" : "transparent", border: `1px solid ${selectedPolicies.includes(cat) ? "#059669" : "#475569"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "white" }}>
                        {selectedPolicies.includes(cat) ? "✓" : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Run button */}
          {error && <div style={{ marginTop: 16, padding: "12px 16px", background: "#450a0a", border: "1px solid #ef4444", borderRadius: 8, fontSize: 12, color: "#fca5a5" }}>{error}</div>}
          <button onClick={runAnalysis}
            disabled={(!selectedContent && !useCustom) || (useCustom && !customContent.summary) || !selectedFrameworks.length || !selectedPolicies.length}
            style={{ marginTop: 24, width: "100%", padding: "16px", background: "linear-gradient(135deg,#1d4ed8,#7c3aed)", border: "none", borderRadius: 12, color: "white", fontSize: 14, fontWeight: 600, fontFamily: "'Syne', sans-serif", letterSpacing: "0.1em", cursor: "pointer", opacity: ((!selectedContent && !useCustom) || (useCustom && !customContent.summary)) ? 0.4 : 1, transition: "opacity 0.2s" }}>
            ⚡ RUN COMPLIANCE ANALYSIS
          </button>
        </div>
      </div>
    );
  }

  // ── ANALYZING SCREEN ──────────────────────────────────────────────────────
  if (step === "analyzing") {
    return (
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#020817", minHeight: "100vh", color: "#e2e8f0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 32 }}>
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 28, fontWeight: 800, color: "#f8fafc", marginBottom: 8 }}>Analyzing Content</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>AI compliance engine scanning against {selectedFrameworks.length + selectedPolicies.length} rule sets…</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 360 }}>
          {["Loading regulatory frameworks", "Parsing content summary", "Cross-referencing FCC/ASA standards", "Evaluating company policy alignment", "Calculating risk scores", "Generating remediation recommendations"].map((label, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", opacity: 1, animation: `fadeIn 0.4s ease ${i * 0.3}s both` }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3b82f6", boxShadow: "0 0 8px #3b82f6", flexShrink: 0 }} />
              <div style={{ fontSize: 11, color: "#94a3b8" }}>{label}</div>
            </div>
          ))}
        </div>
        <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }`}</style>
      </div>
    );
  }

  // ── RESULTS SCREEN ────────────────────────────────────────────────────────
  if (step === "results" && report) {
    const riskCfg = RISK_CONFIG[report.riskLevel] || RISK_CONFIG.MEDIUM;
    const sevCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    report.issues?.forEach((i) => { sevCounts[i.severity] = (sevCounts[i.severity] || 0) + 1; });

    return (
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#020817", minHeight: "100vh", color: "#e2e8f0" }}>
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

        {/* Header */}
        <div style={{ borderBottom: "1px solid #1e293b", padding: "16px 32px", display: "flex", alignItems: "center", gap: 16, background: "rgba(2,8,23,0.97)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚖</div>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>COMPLIANCE<span style={{ color: "#3b82f6" }}>AI</span> — Compliance Report</div>
            <div style={{ fontSize: 10, color: "#475569" }}>{report.contentTitle} · {report.contentType}</div>
          </div>
          <button onClick={() => { setStep("configure"); setReport(null); }} style={{ marginLeft: "auto", padding: "8px 16px", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#94a3b8", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>← New Analysis</button>
        </div>

        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
          {/* Score dashboard */}
          <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 24, marginBottom: 24 }}>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#64748b" }}>COMPLIANCE SCORE</div>
              <ScoreRing score={report.overallScore} />
              <div style={{ padding: "6px 14px", borderRadius: 20, border: `1px solid`, ...riskCfg, fontSize: 12, fontWeight: 600, letterSpacing: "0.1em" }}>{report.riskLevel}</div>
            </div>
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: 24 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#64748b", marginBottom: 12 }}>EXECUTIVE SUMMARY</div>
              <p style={{ fontSize: 13, lineHeight: 1.8, color: "#cbd5e1", marginBottom: 20 }}>{report.executiveSummary}</p>
              <div style={{ padding: "12px 16px", background: "#1e3a5f", border: "1px solid #3b82f6", borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: "#93c5fd", letterSpacing: "0.1em", marginBottom: 4 }}>⚡ TOP PRIORITY ACTION</div>
                <div style={{ fontSize: 12, color: "#e2e8f0" }}>{report.topPriority}</div>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                {Object.entries(sevCounts).filter(([,v])=>v>0).map(([sev, count]) => (
                  <div key={sev} style={{ padding: "6px 12px", background: SEV[sev]?.bg || "#1e293b", border: `1px solid`, borderColor: SEV[sev]?.dot || "#334155", borderRadius: 8, display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: SEV[sev]?.dot, display: "inline-block" }} />
                    <span style={{ fontSize: 11, color: SEV[sev]?.text }}>{count} {sev}</span>
                  </div>
                ))}
                {report.compliantAreas?.length > 0 && (
                  <div style={{ padding: "6px 12px", background: "#052e16", border: "1px solid #10b981", borderRadius: 8, display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#6ee7b7" }}>✓ {report.compliantAreas.length} PASSING</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, padding: 4, width: "fit-content" }}>
            {[["issues", `Issues (${report.issues?.length || 0})`], ["passing", `Compliant (${report.compliantAreas?.length || 0})`]].map(([tab, label]) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "8px 20px", background: activeTab === tab ? "#1e293b" : "transparent", border: "none", borderRadius: 8, color: activeTab === tab ? "#f8fafc" : "#64748b", fontSize: 11, cursor: "pointer", fontFamily: "inherit", letterSpacing: "0.08em" }}>{label}</button>
            ))}
          </div>

          {/* Issues list */}
          {activeTab === "issues" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {report.issues?.map((issue) => {
                const sc = SEV[issue.severity] || SEV.LOW;
                const isOpen = expandedIssue === issue.id;
                return (
                  <div key={issue.id} style={{ background: "#0f172a", border: `1px solid #1e293b`, borderLeft: `3px solid ${sc.dot}`, borderRadius: 12, overflow: "hidden" }}>
                    <div onClick={() => setExpandedIssue(isOpen ? null : issue.id)} style={{ padding: "16px 20px", cursor: "pointer", display: "flex", gap: 16, alignItems: "flex-start" }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: sc.dot, flexShrink: 0, marginTop: 4 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 10, fontWeight: 600, color: sc.text, letterSpacing: "0.1em" }}>{issue.severity}</span>
                          <span style={{ fontSize: 10, color: "#475569", background: "#1e293b", padding: "2px 8px", borderRadius: 4 }}>{issue.category}</span>
                          <span style={{ fontSize: 10, color: "#64748b", background: "#1e293b", padding: "2px 8px", borderRadius: 4 }}>⏱ {issue.deadline}</span>
                          <span style={{ fontSize: 10, color: "#64748b", background: "#1e293b", padding: "2px 8px", borderRadius: 4 }}>Fix effort: {issue.effortToFix}</span>
                        </div>
                        <div style={{ fontSize: 13, color: "#e2e8f0", marginBottom: 4 }}>{issue.rule}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{issue.finding}</div>
                      </div>
                      <span style={{ fontSize: 12, color: "#475569", flexShrink: 0 }}>{isOpen ? "▲" : "▼"}</span>
                    </div>

                    {isOpen && (
                      <div style={{ borderTop: "1px solid #1e293b", padding: "16px 20px 20px 44px", display: "flex", flexDirection: "column", gap: 16 }}>
                        <div style={{ background: "#1e293b", borderRadius: 8, padding: "12px 16px" }}>
                          <div style={{ fontSize: 10, letterSpacing: "0.12em", color: "#64748b", marginBottom: 6 }}>📌 FINDING</div>
                          <div style={{ fontSize: 12, color: "#cbd5e1", lineHeight: 1.7 }}>{issue.finding}</div>
                        </div>
                        <div style={{ background: "#1c1917", border: "1px solid #78716c", borderRadius: 8, padding: "12px 16px" }}>
                          <div style={{ fontSize: 10, letterSpacing: "0.12em", color: "#a8a29e", marginBottom: 6 }}>⚠ IMPACT</div>
                          <div style={{ fontSize: 12, color: "#d6d3d1", lineHeight: 1.7 }}>{issue.impact}</div>
                        </div>
                        <div style={{ background: "#052e16", border: "1px solid #10b981", borderRadius: 8, padding: "12px 16px" }}>
                          <div style={{ fontSize: 10, letterSpacing: "0.12em", color: "#6ee7b7", marginBottom: 6 }}>✅ RECOMMENDATION</div>
                          <div style={{ fontSize: 12, color: "#d1fae5", lineHeight: 1.7 }}>{issue.recommendation}</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Compliant areas */}
          {activeTab === "passing" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {report.compliantAreas?.length ? report.compliantAreas.map((area, i) => (
                <div key={i} style={{ padding: "16px 20px", background: "#052e16", border: "1px solid #10b981", borderRadius: 12, display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>✅</span>
                  <div style={{ fontSize: 12, color: "#a7f3d0", lineHeight: 1.6 }}>{area}</div>
                </div>
              )) : <div style={{ gridColumn: "span 2", color: "#64748b", fontSize: 12, textAlign: "center", padding: 32 }}>No fully compliant areas identified in this analysis.</div>}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
