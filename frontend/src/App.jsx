import { useState, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════
//  HEDERA CONFIG
// ═══════════════════════════════════════════════════════════════════
const CONTRACT_ADDRESS = "0xF03ee687f065B25261764bBcff6b5E7223E826Fd";
const HCS_TOPIC = "0.0.8280571";
const CHAIN_ID_HEX = "0x128"; // 296
const RPC = "https://testnet.hashio.io/api";

const ABI = [
  "function mintEHR(string,string,string) returns (uint256)",
  "function grantConsent(uint256,address,uint256,string) returns (uint256)",
  "function revokeConsent(uint256)",
  "function hasAccess(address,uint256) view returns (bool)",
  "function listOnMarketplace(uint256,uint256,string) returns (uint256)",
  "function purchaseData(uint256) payable",
  "function records(uint256) view returns (uint256,address,string,string,string,uint256,bool)",
  "function consents(uint256) view returns (address,uint256,uint256,uint256,string,bool)",
  "function getPatientRecordIds(address) view returns (uint256[])",
  "function getRecordConsentIds(uint256) view returns (uint256[])",
  "function getGranteeConsentIds(address) view returns (uint256[])",
  "function getStats() view returns (uint256,uint256,uint256,uint256,uint256)",
  "function nextConsentId() view returns (uint256)",
];

// ═══════════════════════════════════════════════════════════════════
//  ETHERS — dynamic import for browser
// ═══════════════════════════════════════════════════════════════════
let ethersLib = null;
const getEthers = async () => {
  if (!ethersLib) ethersLib = await import("ethers");
  return ethersLib;
};

// ═══════════════════════════════════════════════════════════════════
//  DESIGN TOKENS — Medical Trust / light theme
// ═══════════════════════════════════════════════════════════════════
const C = {
  bg: "#F0F4F3",
  card: "#FFFFFF",
  cardAlt: "#F7FAF9",
  dark: "#0D2B1F",
  text: "#1B3A2D",
  sub: "#5A7A6A",
  muted: "#8FA89A",
  border: "#D4E3DB",
  borderLight: "#E8F0EC",
  green: "#00875A",
  greenLight: "#E3F5ED",
  greenDark: "#005C3E",
  teal: "#008B8B",
  tealLight: "#E0F4F4",
  purple: "#6847C0",
  purpleLight: "#EDE7F9",
  amber: "#B8860B",
  amberLight: "#FFF4D6",
  coral: "#C0392B",
  coralLight: "#FCE8E6",
  blue: "#1565C0",
  blueLight: "#E3F0FC",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shortAddr = (a) => (a ? `${a.slice(0, 6)}...${a.slice(-4)}` : "—");
const fmtDate = (ts) => {
  const d = typeof ts === "number" ? new Date(ts * 1000) : new Date(ts);
  return d.toLocaleDateString("pt-BR");
};
const todayISO = () => new Date().toISOString().slice(0, 10);

// ═══════════════════════════════════════════════════════════════════
//  SYNTHETIC PILOT DATA
// ═══════════════════════════════════════════════════════════════════
const PATIENTS = [
  {
    id: "PAC-001",
    name: "João Carlos Silva",
    age: 62,
    conditions: ["HAS", "DM2"],
    wallet: "0xA1b2C3d4E5f6A7b8C9d0E1f2A3b4C5d6E7f8A9b0",
    history: [
      { date: "2026-01-10", code: "40.01.001-7", proc: "Hemograma completo" },
      { date: "2026-02-15", code: "40.01.001-7", proc: "Hemograma completo" },
      { date: "2026-03-01", code: "40.01.011-4", proc: "Glicemia em jejum" },
      { date: "2026-03-20", code: "40.01.001-7", proc: "Hemograma completo" },
    ],
  },
  {
    id: "PAC-002",
    name: "Maria Aparecida Santos",
    age: 55,
    conditions: ["ICC", "HAS"],
    wallet: "0xB2c3D4e5F6a7B8c9D0e1F2a3B4c5D6e7F8a9B0c1",
    history: [
      { date: "2026-01-20", code: "20.101.00-5", proc: "Eletrocardiograma (ECG)" },
      { date: "2026-02-18", code: "20.101.00-5", proc: "Eletrocardiograma (ECG)" },
      { date: "2026-03-05", code: "20.101.34-6", proc: "Ecocardiograma" },
    ],
  },
  {
    id: "PAC-003",
    name: "Antônio Pereira Neto",
    age: 48,
    conditions: ["DM2", "Obesidade"],
    wallet: "0xC3d4E5f6A7b8C9d0E1f2A3b4C5d6E7f8A9b0C1d2",
    history: [
      { date: "2026-02-01", code: "40.01.011-4", proc: "Glicemia em jejum" },
      { date: "2026-02-28", code: "40.01.011-4", proc: "Glicemia em jejum" },
      { date: "2026-03-10", code: "40.01.026-2", proc: "HbA1c (Hemoglobina glicada)" },
    ],
  },
  {
    id: "PAC-004",
    name: "Rosa Lima Ferreira",
    age: 70,
    conditions: ["DAC", "HAS", "FA"],
    wallet: "0xD4e5F6a7B8c9D0e1F2a3B4c5D6e7F8a9B0c1D2e3",
    history: [
      { date: "2026-01-05", code: "20.101.34-6", proc: "Ecocardiograma" },
      { date: "2026-02-10", code: "20.101.34-6", proc: "Ecocardiograma" },
      { date: "2026-03-15", code: "20.101.00-5", proc: "Eletrocardiograma (ECG)" },
    ],
  },
  {
    id: "PAC-005",
    name: "Carlos Eduardo Moura",
    age: 38,
    conditions: ["HAS"],
    wallet: "0xE5f6A7b8C9d0E1f2A3b4C5d6E7f8A9b0C1d2E3f4",
    history: [
      { date: "2026-01-15", code: "40.01.001-7", proc: "Hemograma completo" },
      { date: "2026-02-20", code: "30.001.01-0", proc: "Raio-X torácico AP" },
    ],
  },
];

const PROCEDURES = [
  { code: "40.01.001-7", label: "Hemograma completo" },
  { code: "40.01.011-4", label: "Glicemia em jejum" },
  { code: "40.01.026-2", label: "HbA1c (Hemoglobina glicada)" },
  { code: "20.101.00-5", label: "Eletrocardiograma (ECG)" },
  { code: "20.101.34-6", label: "Ecocardiograma" },
  { code: "30.001.01-0", label: "Raio-X torácico AP" },
  { code: "70.021.18-3", label: "Tomografia crânio s/contraste" },
  { code: "10.101.01-9", label: "Consulta médica ambulatorial" },
];

// ═══════════════════════════════════════════════════════════════════
//  STYLES
// ═══════════════════════════════════════════════════════════════════
const font = `'Instrument Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`;
const mono = `'JetBrains Mono', 'SF Mono', 'Fira Code', monospace`;

const S = {
  app: { fontFamily: font, background: C.bg, minHeight: "100vh", color: C.text },
  inner: { maxWidth: 900, margin: "0 auto", padding: "0 20px 40px" },

  header: { background: C.dark, padding: "0 20px", position: "sticky", top: 0, zIndex: 50 },
  headerInner: {
    maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "center",
    justifyContent: "space-between", height: 56,
  },
  logoRow: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 32, height: 32, borderRadius: 8, background: C.green,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#fff", fontWeight: 800, fontSize: 15, letterSpacing: -1,
  },
  logoText: { color: "#fff", fontSize: 18, fontWeight: 700, letterSpacing: -0.3 },
  walletBtn: {
    padding: "7px 16px", borderRadius: 8, border: `1px solid rgba(255,255,255,0.15)`,
    background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 13,
    fontWeight: 500, cursor: "pointer", fontFamily: font, transition: "all 0.2s",
    display: "flex", alignItems: "center", gap: 6,
  },
  walletDot: (connected) => ({
    width: 7, height: 7, borderRadius: "50%",
    background: connected ? "#00E676" : C.amber,
  }),
  networkBadge: {
    fontSize: 10, padding: "3px 8px", borderRadius: 5, fontWeight: 700,
    background: "rgba(0,135,90,0.2)", color: "#4ADE80", letterSpacing: 0.5,
    textTransform: "uppercase", marginLeft: 8,
  },

  tabBar: {
    display: "flex", gap: 2, background: C.card, borderRadius: 12,
    padding: 4, marginTop: 20, marginBottom: 20, border: `1px solid ${C.border}`,
  },
  tab: (active) => ({
    flex: 1, padding: "11px 6px", borderRadius: 10, border: "none",
    background: active ? C.green : "transparent",
    color: active ? "#fff" : C.sub, cursor: "pointer",
    fontWeight: active ? 700 : 500, fontSize: 13, fontFamily: font,
    transition: "all 0.25s ease", letterSpacing: -0.2,
  }),

  card: {
    background: C.card, border: `1px solid ${C.border}`, borderRadius: 14,
    padding: "18px 22px", marginBottom: 12,
  },
  statGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 20 },
  stat: () => ({
    padding: "16px 18px", borderRadius: 12, background: C.card,
    border: `1px solid ${C.border}`, position: "relative", overflow: "hidden",
  }),
  statAccent: (color) => ({
    position: "absolute", top: 0, left: 0, width: 3, height: "100%",
    background: color, borderRadius: "3px 0 0 3px",
  }),
  statVal: (color) => ({ fontSize: 26, fontWeight: 800, color, letterSpacing: -1, lineHeight: 1.1 }),
  statLabel: { fontSize: 11, color: C.muted, marginTop: 3, fontWeight: 500, letterSpacing: 0.3, textTransform: "uppercase" },

  btn: (bg, color = "#fff") => ({
    padding: "9px 18px", borderRadius: 9, border: "none",
    background: bg, color, fontWeight: 700, fontSize: 13, fontFamily: font,
    cursor: "pointer", transition: "all 0.2s", letterSpacing: -0.2,
    display: "inline-flex", alignItems: "center", gap: 6,
  }),
  btnSm: (bg, color = "#fff") => ({
    padding: "5px 12px", borderRadius: 7, border: "none",
    background: bg, color, fontWeight: 600, fontSize: 11, fontFamily: font,
    cursor: "pointer",
  }),
  btnOutline: (color) => ({
    padding: "8px 16px", borderRadius: 9, background: "transparent",
    border: `1.5px solid ${color}`, color, fontWeight: 700, fontSize: 13,
    fontFamily: font, cursor: "pointer",
  }),

  select: {
    padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`,
    fontSize: 13, background: C.cardAlt, color: C.text, fontFamily: font,
    fontWeight: 500, outline: "none",
  },
  input: {
    padding: "9px 14px", borderRadius: 8, border: `1px solid ${C.border}`,
    fontSize: 13, background: C.cardAlt, color: C.text, fontFamily: font,
    width: "100%", boxSizing: "border-box", outline: "none",
  },
  label: { fontSize: 12, fontWeight: 600, color: C.sub, marginBottom: 4, display: "block", textTransform: "uppercase", letterSpacing: 0.4 },

  alert: (color, bg) => ({
    padding: "14px 18px", borderRadius: 10, background: bg,
    border: `1.5px solid ${color}33`, fontSize: 13, marginTop: 12,
  }),

  txBadge: {
    display: "inline-flex", alignItems: "center", gap: 4,
    fontSize: 10, fontFamily: mono, padding: "3px 8px",
    borderRadius: 6, background: C.purpleLight, color: C.purple, fontWeight: 600, marginTop: 4,
  },
  txBadgeGreen: {
    display: "inline-flex", alignItems: "center", gap: 4,
    fontSize: 10, fontFamily: mono, padding: "3px 8px",
    borderRadius: 6, background: C.greenLight, color: C.greenDark, fontWeight: 600,
  },

  pill: (color, bg) => ({
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 600,
    background: bg, color,
  }),

  auditDot: (color) => ({
    width: 8, height: 8, borderRadius: "50%", background: color,
    flexShrink: 0, marginTop: 5,
  }),

  toast: (show) => ({
    position: "fixed", bottom: 24, left: "50%", transform: `translateX(-50%) translateY(${show ? 0 : 20}px)`,
    padding: "12px 24px", borderRadius: 12, background: C.dark, color: "#fff",
    fontSize: 13, fontWeight: 600, fontFamily: font,
    boxShadow: "0 12px 40px rgba(0,0,0,0.3)", opacity: show ? 1 : 0,
    transition: "all 0.35s cubic-bezier(0.16,1,0.3,1)",
    pointerEvents: "none", zIndex: 200, maxWidth: "90vw", textAlign: "center",
  }),

  section: { fontWeight: 700, fontSize: 15, color: C.text, letterSpacing: -0.3, marginBottom: 10 },
  divider: { height: 1, background: C.borderLight, margin: "12px 0" },

  badge: (color) => ({
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: 18, height: 18, borderRadius: "50%", background: color, color: "#fff",
    fontSize: 10, fontWeight: 800, marginLeft: 4,
  }),
};

// ═══════════════════════════════════════════════════════════════════
//  HOOKS
// ═══════════════════════════════════════════════════════════════════
function useToast() {
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState(false);
  const fire = useCallback((m) => {
    setMsg(m); setShow(true);
    setTimeout(() => setShow(false), 3500);
  }, []);
  return { msg, show, fire };
}

function useHedera() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [readContract, setReadContract] = useState(null);
  const [loading, setLoading] = useState(false);

  const connect = async () => {
    if (!window.ethereum) throw new Error("Instale MetaMask para conectar");
    setLoading(true);
    try {
      const ethers = await getEthers();
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_ID_HEX }] });
      } catch (e) {
        if (e.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: CHAIN_ID_HEX, chainName: "Hedera Testnet",
              nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
              rpcUrls: [RPC], blockExplorerUrls: ["https://hashscan.io/testnet"],
            }],
          });
        }
      }
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      setAccount(accounts[0]);
      setContract(new ethers.Contract(CONTRACT_ADDRESS, ABI, signer));
      setReadContract(new ethers.Contract(CONTRACT_ADDRESS, ABI, new ethers.JsonRpcProvider(RPC)));
    } finally {
      setLoading(false);
    }
  };

  return { account, contract, readContract, connect, loading, connected: !!account };
}

// ═══════════════════════════════════════════════════════════════════
//  MÉDICO VIEW — Prevenção de Glosa
// ═══════════════════════════════════════════════════════════════════
function MedicoView({ hedera, addAudit, toast }) {
  const [patientId, setPatientId] = useState("");
  const [procCode, setProcCode] = useState("");
  const [reqDate, setReqDate] = useState(todayISO());
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);

  const patient = PATIENTS.find((p) => p.id === patientId);
  const procedure = PROCEDURES.find((p) => p.code === procCode);

  const checkGlosa = async () => {
    if (!patient || !procedure || !reqDate) return;
    setChecking(true);
    setResult(null);
    await sleep(900);

    const reqMs = new Date(reqDate).getTime();
    const windowMs = 30 * 24 * 60 * 60 * 1000; // 30 days

    const duplicates = patient.history.filter((h) => {
      if (h.code !== procCode) return false;
      const hMs = new Date(h.date).getTime();
      return Math.abs(reqMs - hMs) <= windowMs && new Date(h.date) < new Date(reqDate);
    });

    const resultData = {
      hasGlosa: duplicates.length > 0,
      duplicates,
      patient,
      procedure,
      reqDate,
    };
    setResult(resultData);

    if (resultData.hasGlosa) {
      toast.fire(`⚠️ ALERTA: ${duplicates.length} duplicidade(s) detectada(s) para ${patient.name}`);
      addAudit({
        action: "GLOSA_DETECTADA",
        actor: "medico",
        recordId: patient.id,
        detail: `${procedure.label} · ${duplicates.length} dup. em 30d → ${patient.name}`,
        tx: `0x${Math.random().toString(16).slice(2, 18)}`,
        real: false,
      });
    } else {
      toast.fire(`✅ Nenhuma duplicidade em 30 dias para ${patient.name}`);
      addAudit({
        action: "CONSULTA_HISTORICO",
        actor: "medico",
        recordId: patient.id,
        detail: `${procedure.label} · sem duplicidade → ${patient.name}`,
        tx: `0x${Math.random().toString(16).slice(2, 18)}`,
        real: false,
      });
    }
    setChecking(false);
  };

  const totalGlosas = PATIENTS.reduce((acc, p) => {
    const seen = {};
    return acc + p.history.filter((h) => {
      const k = h.code;
      if (seen[k]) return true;
      seen[k] = true;
      return false;
    }).length;
  }, 0);

  return (
    <div>
      <div style={S.statGrid}>
        {[
          [PATIENTS.length, "Pacientes ativos", C.green],
          [totalGlosas, "Duplicidades no base", C.coral],
          ["HCS", "Audit Trail", C.purple],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.stat()}>
            <div style={S.statAccent(color)} />
            <div style={{ paddingLeft: 8 }}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={S.card}>
        <div style={S.section}>Consulta de histórico on-chain</div>
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label style={S.label}>Paciente</label>
            <select style={{ ...S.select, width: "100%" }} value={patientId} onChange={(e) => { setPatientId(e.target.value); setResult(null); }}>
              <option value="">Selecione um paciente…</option>
              {PATIENTS.map((p) => (
                <option key={p.id} value={p.id}>{p.id} — {p.name}, {p.age}a ({p.conditions.join(", ")})</option>
              ))}
            </select>
          </div>

          {patient && (
            <div style={{ ...S.alert(C.blue, C.blueLight), display: "flex", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 20 }}>🧑‍⚕️</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{patient.name}</div>
                <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                  {patient.age} anos · {patient.conditions.join(" · ")} · {patient.history.length} procedimentos no histórico
                </div>
              </div>
            </div>
          )}

          <div>
            <label style={S.label}>Procedimento</label>
            <select style={{ ...S.select, width: "100%" }} value={procCode} onChange={(e) => { setProcCode(e.target.value); setResult(null); }}>
              <option value="">Selecione o procedimento…</option>
              {PROCEDURES.map((p) => (
                <option key={p.code} value={p.code}>{p.label} ({p.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label style={S.label}>Data da solicitação</label>
            <input type="date" style={{ ...S.input, width: "auto" }} value={reqDate} onChange={(e) => { setReqDate(e.target.value); setResult(null); }} />
          </div>

          <button
            style={{ ...S.btn(C.green), alignSelf: "flex-start", opacity: (!patient || !procedure) ? 0.5 : 1 }}
            onClick={checkGlosa}
            disabled={checking || !patient || !procedure}
          >
            {checking ? "⏳ Consultando histórico…" : "🔍 Consultar histórico on-chain"}
          </button>
        </div>
      </div>

      {result && (
        <div style={result.hasGlosa ? S.alert(C.coral, C.coralLight) : S.alert(C.green, C.greenLight)}>
          {result.hasGlosa ? (
            <>
              <div style={{ fontWeight: 800, fontSize: 14, color: C.coral, marginBottom: 8 }}>
                ⚠️ ALERTA DE GLOSA POTENCIAL — {result.duplicates.length} ocorrência(s) nos últimos 30 dias
              </div>
              <div style={{ fontSize: 13, marginBottom: 10 }}>
                <strong>{result.procedure.label}</strong> já foi solicitado para {result.patient.name}:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {result.duplicates.map((d, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, fontSize: 13, alignItems: "center" }}>
                    <span style={S.pill(C.coral, C.coralLight)}>Data anterior</span>
                    <span style={{ fontFamily: mono, fontSize: 12 }}>{fmtDate(d.date)}</span>
                    <span style={{ color: C.muted, fontSize: 12 }}>Cód: {d.code}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, background: "rgba(192,57,43,0.08)", fontSize: 12, color: C.coral }}>
                Recomendação: revisar a necessidade clínica antes de submeter à operadora. Evento registrado no HCS para auditoria.
              </div>
            </>
          ) : (
            <>
              <div style={{ fontWeight: 800, fontSize: 14, color: C.greenDark, marginBottom: 6 }}>
                ✅ Nenhuma duplicidade detectada nos últimos 30 dias
              </div>
              <div style={{ fontSize: 13, color: C.sub }}>
                <strong>{result.procedure.label}</strong> para {result.patient.name} — procedimento aprovado para submissão.
              </div>
            </>
          )}
        </div>
      )}

      {patient && (
        <div style={{ ...S.card, marginTop: 12 }}>
          <div style={S.section}>Histórico completo de {patient.name}</div>
          {patient.history.map((h, i) => {
            const isDup = patient.history.filter((x) => x.code === h.code).length > 1;
            return (
              <div key={i} style={{ display: "flex", gap: 12, padding: "8px 0", borderBottom: i < patient.history.length - 1 ? `1px solid ${C.borderLight}` : "none", alignItems: "center" }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: isDup ? C.coralLight : C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
                  {isDup ? "⚠️" : "✅"}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{h.proc}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{fmtDate(h.date)} · {h.code}</div>
                </div>
                {isDup && <span style={S.pill(C.coral, C.coralLight)}>Dup.</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  OPERADORA VIEW — Solicitação de Consentimento LGPD
// ═══════════════════════════════════════════════════════════════════
function OperadoraView({ hedera, consentRequests, setConsentRequests, addAudit, toast }) {
  const [patientId, setPatientId] = useState("");
  const [scope, setScope] = useState("full");
  const [expiry, setExpiry] = useState("30");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!patientId) { toast.fire("❌ Selecione um paciente"); return; }
    setSending(true);
    await sleep(700);

    const req = {
      id: `REQ-${Date.now()}`,
      patientId,
      patientName: PATIENTS.find((p) => p.id === patientId)?.name || patientId,
      scope,
      expiry,
      status: "pending",
      sentAt: new Date().toLocaleTimeString("pt-BR"),
      operadora: "Bradesco Saúde",
    };
    setConsentRequests((prev) => [...prev, req]);
    addAudit({
      action: "CONSENT_REQUESTED",
      actor: "operadora",
      recordId: patientId,
      detail: `Solicita acesso (${scope}, ${expiry}d) → ${req.patientName}`,
      tx: `0x${Math.random().toString(16).slice(2, 18)}`,
      real: false,
    });
    toast.fire(`📨 Solicitação enviada para ${req.patientName}`);
    setPatientId("");
    setSending(false);
  };

  const pending = consentRequests.filter((r) => r.status === "pending");
  const approved = consentRequests.filter((r) => r.status === "approved");
  const refused = consentRequests.filter((r) => r.status === "refused");

  return (
    <div>
      <div style={S.statGrid}>
        {[
          [pending.length, "Pendentes", C.amber],
          [approved.length, "Aprovados", C.green],
          [refused.length, "Recusados", C.coral],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.stat()}>
            <div style={S.statAccent(color)} />
            <div style={{ paddingLeft: 8 }}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={S.card}>
        <div style={S.section}>Nova solicitação de acesso LGPD</div>
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label style={S.label}>Paciente</label>
            <select style={{ ...S.select, width: "100%" }} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              <option value="">Selecione o paciente…</option>
              {PATIENTS.map((p) => (
                <option key={p.id} value={p.id}>{p.id} — {p.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <label style={S.label}>Escopo de acesso</label>
              <select style={{ ...S.select, width: "100%" }} value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="full">Completo</option>
                <option value="anonymized">Anonimizado</option>
                <option value="partial">Parcial (últimos 6 meses)</option>
                <option value="specific">Específico (laudos laboratoriais)</option>
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 160 }}>
              <label style={S.label}>Prazo de validade</label>
              <select style={{ ...S.select, width: "100%" }} value={expiry} onChange={(e) => setExpiry(e.target.value)}>
                <option value="30">30 dias</option>
                <option value="90">90 dias</option>
                <option value="180">6 meses</option>
                <option value="365">1 ano</option>
              </select>
            </div>
          </div>
          <div style={{ ...S.alert(C.blue, C.blueLight), fontSize: 12 }}>
            📋 <strong>Base legal:</strong> Art. 11, II, "b" da LGPD — tratamento para proteção da vida ou segurança. O paciente receberá notificação e poderá recusar o acesso.
          </div>
          <button
            style={{ ...S.btn(C.green), alignSelf: "flex-start", opacity: !patientId ? 0.5 : 1 }}
            onClick={handleSend}
            disabled={sending || !patientId}
          >
            {sending ? "⏳ Enviando…" : "📨 Enviar solicitação ao paciente"}
          </button>
        </div>
      </div>

      {consentRequests.length > 0 && (
        <div style={S.card}>
          <div style={S.section}>Histórico de solicitações</div>
          {[...consentRequests].reverse().map((req, i) => (
            <div key={req.id} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: i < consentRequests.length - 1 ? `1px solid ${C.borderLight}` : "none", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{req.patientName}</div>
                <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                  {req.scope} · {req.expiry} dias · enviado {req.sentAt}
                </div>
              </div>
              <span style={
                req.status === "approved" ? S.pill(C.greenDark, C.greenLight)
                  : req.status === "refused" ? S.pill(C.coral, C.coralLight)
                    : S.pill(C.amber, C.amberLight)
              }>
                {req.status === "approved" ? "✓ Aprovado" : req.status === "refused" ? "✗ Recusado" : "⏳ Pendente"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  PACIENTE VIEW — Consentimento e Controle de Acesso
// ═══════════════════════════════════════════════════════════════════
function PacienteView({ hedera, consentRequests, setConsentRequests, activeConsents, setActiveConsents, addAudit, toast }) {
  const [processing, setProcessing] = useState(null);

  const pending = consentRequests.filter((r) => r.status === "pending");

  const handleDecision = async (req, decision) => {
    setProcessing(req.id);
    try {
      if (decision === "approve") {
        if (hedera.connected) {
          const exp = Math.floor(Date.now() / 1000) + Number(req.expiry) * 86400;
          const nextId = await hedera.readContract.nextConsentId();
          const tx = await hedera.contract.grantConsent(0, hedera.account, exp, req.scope, { gasLimit: 300000 });
          toast.fire("⏳ Registrando consentimento na blockchain…");
          await tx.wait();
          const consentId = Number(nextId);
          setActiveConsents((prev) => [...prev, { ...req, status: "approved", consentId, tx: tx.hash, real: true }]);
          addAudit({ action: "CONSENT_GRANTED", actor: hedera.account, recordId: req.patientId, detail: `Autorizado para ${req.operadora} (${req.scope})`, tx: tx.hash, real: true });
          toast.fire(`✅ Consentimento #${consentId} registrado na Hedera!`);
        } else {
          await sleep(700);
          const consentId = Math.floor(Math.random() * 9000 + 1000);
          const fakeTx = `0x${Math.random().toString(16).slice(2, 18)}`;
          setActiveConsents((prev) => [...prev, { ...req, status: "approved", consentId, tx: fakeTx, real: false }]);
          addAudit({ action: "CONSENT_GRANTED", actor: req.patientId, recordId: req.patientId, detail: `Autorizado para ${req.operadora} (${req.scope}) · demo`, tx: fakeTx, real: false });
          toast.fire(`✅ Consentimento aprovado (modo demonstração)`);
        }
      } else {
        await sleep(400);
        const fakeTx = `0x${Math.random().toString(16).slice(2, 18)}`;
        addAudit({ action: "CONSENT_REFUSED", actor: req.patientId, recordId: req.patientId, detail: `Recusado — ${req.operadora} (${req.scope})`, tx: fakeTx, real: false });
        toast.fire(`🚫 Acesso recusado para ${req.operadora}`);
      }
      setConsentRequests((prev) => prev.map((r) => r.id === req.id ? { ...r, status: decision === "approve" ? "approved" : "refused" } : r));
    } catch (e) {
      toast.fire(`❌ ${e.message?.slice(0, 80)}`);
    }
    setProcessing(null);
  };

  const handleRevoke = async (consent) => {
    setProcessing(consent.id);
    try {
      if (hedera.connected && consent.consentId !== undefined) {
        const tx = await hedera.contract.revokeConsent(consent.consentId, { gasLimit: 200000 });
        toast.fire("⏳ Revogando acesso na blockchain…");
        await tx.wait();
        addAudit({ action: "CONSENT_REVOKED", actor: hedera.account, recordId: consent.patientId, detail: `Revogado — ${consent.operadora}`, tx: tx.hash, real: true });
        toast.fire("🔒 Acesso revogado na Hedera!");
      } else {
        await sleep(500);
        const fakeTx = `0x${Math.random().toString(16).slice(2, 18)}`;
        addAudit({ action: "CONSENT_REVOKED", actor: consent.patientId, recordId: consent.patientId, detail: `Revogado — ${consent.operadora} · demo`, tx: fakeTx, real: false });
        toast.fire("🔒 Acesso revogado (modo demonstração)");
      }
      setActiveConsents((prev) => prev.map((c) => c.id === consent.id ? { ...c, status: "revoked" } : c));
      setConsentRequests((prev) => prev.map((r) => r.id === consent.id ? { ...r, status: "revoked" } : r));
    } catch (e) {
      toast.fire(`❌ ${e.message?.slice(0, 80)}`);
    }
    setProcessing(null);
  };

  const active = activeConsents.filter((c) => c.status === "approved");
  const revoked = activeConsents.filter((c) => c.status === "revoked");

  return (
    <div>
      <div style={S.statGrid}>
        {[
          [pending.length, "Aguardando decisão", C.amber],
          [active.length, "Acessos ativos", C.green],
          [revoked.length, "Revogados", C.coral],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.stat()}>
            <div style={S.statAccent(color)} />
            <div style={{ paddingLeft: 8 }}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {pending.length > 0 && (
        <>
          <div style={{ ...S.section, display: "flex", alignItems: "center", gap: 6 }}>
            Solicitações pendentes
            <span style={S.badge(C.coral)}>{pending.length}</span>
          </div>
          {pending.map((req) => (
            <div key={req.id} style={{ ...S.card, border: `1.5px solid ${C.amber}66` }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ fontSize: 28 }}>🏥</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{req.operadora} solicita acesso</div>
                  <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>
                    Paciente: <strong>{req.patientName}</strong><br />
                    Escopo: <strong>{req.scope}</strong> · Validade: <strong>{req.expiry} dias</strong>
                  </div>
                  <div style={{ ...S.alert(C.amber, C.amberLight), fontSize: 12, marginTop: 10 }}>
                    🔏 Você pode autorizar ou recusar. Qualquer decisão será registrada imutavelmente no blockchain Hedera.
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button
                      style={S.btn(C.green)}
                      onClick={() => handleDecision(req, "approve")}
                      disabled={processing === req.id}
                    >
                      {processing === req.id ? "⏳…" : "✅ Autorizar"}
                    </button>
                    <button
                      style={S.btn(C.coral)}
                      onClick={() => handleDecision(req, "refuse")}
                      disabled={processing === req.id}
                    >
                      🚫 Recusar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {active.length > 0 && (
        <>
          <div style={{ ...S.section, marginTop: pending.length > 0 ? 8 : 0 }}>Acessos ativos</div>
          {active.map((c) => (
            <div key={c.id} style={S.card}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ fontSize: 24 }}>🏥</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{c.operadora}</div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                    {c.patientName} · {c.scope} · {c.expiry} dias
                  </div>
                  {c.tx && (
                    <div style={c.real ? S.txBadgeGreen : S.txBadge}>
                      {c.real ? "On-chain: " : "Mock: "}{c.tx.slice(0, 20)}…
                    </div>
                  )}
                </div>
                <button
                  style={S.btn(C.coral)}
                  onClick={() => handleRevoke(c)}
                  disabled={processing === c.id}
                >
                  {processing === c.id ? "⏳…" : "🔒 Revogar"}
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {revoked.length > 0 && (
        <>
          <div style={{ ...S.section, color: C.muted, marginTop: 8 }}>Histórico revogado</div>
          {revoked.map((c) => (
            <div key={c.id} style={{ ...S.card, opacity: 0.6 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 18 }}>🔒</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.operadora}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{c.patientName} · {c.scope} · revogado</div>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {pending.length === 0 && active.length === 0 && revoked.length === 0 && (
        <div style={{ ...S.card, textAlign: "center", color: C.muted, padding: 48 }}>
          Nenhuma solicitação de acesso ainda.<br />
          <span style={{ fontSize: 12 }}>Use a aba Operadora para enviar uma solicitação.</span>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  AUDITORIA VIEW — HCS Audit Trail + CSV Export
// ═══════════════════════════════════════════════════════════════════
function AuditoriaView({ audit }) {
  const ACTION_META = {
    GLOSA_DETECTADA:    { label: "Glosa detectada",      color: C.coral },
    CONSULTA_HISTORICO: { label: "Consulta histórico",   color: C.blue },
    CONSENT_REQUESTED:  { label: "Consentimento pedido", color: C.amber },
    CONSENT_GRANTED:    { label: "Consentimento dado",   color: C.green },
    CONSENT_REFUSED:    { label: "Consentimento recusado", color: C.coral },
    CONSENT_REVOKED:    { label: "Acesso revogado",      color: C.purple },
    EHR_MINTED:         { label: "Prontuário mintado",   color: C.purple },
    RECORD_ACCESSED:    { label: "Prontuário acessado",  color: C.teal },
    DATA_PURCHASED:     { label: "Dados comprados",      color: C.amber },
  };

  const exportCSV = () => {
    const header = "timestamp,tipo,ator,record_id,detalhe,tx_hash,status\n";
    const rows = audit.map((a) => {
      const meta = ACTION_META[a.action] || { label: a.action };
      return [
        `"${a.time}"`,
        `"${meta.label}"`,
        `"${a.actor}"`,
        `"${a.recordId}"`,
        `"${a.detail}"`,
        `"${a.tx || ""}"`,
        `"${a.real ? "on-chain" : "demo"}"`,
      ].join(",");
    });
    const csv = header + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `previta_audit_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const countByType = Object.entries(
    audit.reduce((acc, a) => { acc[a.action] = (acc[a.action] || 0) + 1; return acc; }, {})
  );

  return (
    <div>
      <div style={S.statGrid}>
        {[
          [audit.length, "Total de eventos", C.green],
          [audit.filter((a) => a.real).length, "On-chain", C.purple],
          [audit.filter((a) => a.action === "GLOSA_DETECTADA").length, "Glosas detectadas", C.coral],
          [audit.filter((a) => a.action === "CONSENT_GRANTED").length, "Consentimentos", C.teal],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.stat()}>
            <div style={S.statAccent(color)} />
            <div style={{ paddingLeft: 8 }}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <div style={S.section}>HCS Topic — {HCS_TOPIC}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <a
            href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`}
            target="_blank" rel="noopener noreferrer"
            style={S.btnOutline(C.purple)}
          >
            Ver no HCS ↗
          </a>
          <button style={S.btn(C.green)} onClick={exportCSV} disabled={audit.length === 0}>
            ⬇ Exportar CSV
          </button>
        </div>
      </div>

      {countByType.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {countByType.map(([action, count]) => {
            const meta = ACTION_META[action] || { label: action, color: C.muted };
            return (
              <span key={action} style={{ ...S.pill(meta.color, `${meta.color}18`), fontSize: 11 }}>
                {meta.label}: {count}
              </span>
            );
          })}
        </div>
      )}

      <div style={S.card}>
        {audit.length === 0 && (
          <div style={{ textAlign: "center", color: C.muted, padding: 40, fontSize: 13 }}>
            Nenhum evento registrado. Interaja com as outras abas.
          </div>
        )}
        {[...audit].reverse().map((a, i) => {
          const meta = ACTION_META[a.action] || { label: a.action, color: C.muted };
          return (
            <div key={i} style={{ display: "flex", gap: 12, padding: "11px 0", borderBottom: i < audit.length - 1 ? `1px solid ${C.borderLight}` : "none" }}>
              <div style={S.auditDot(meta.color)} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{
                    fontSize: 11, padding: "2px 8px", borderRadius: 5, fontWeight: 700,
                    background: `${meta.color}18`, color: meta.color,
                  }}>{meta.label}</span>
                  <span style={{ fontSize: 12, color: C.sub }}>{a.recordId}</span>
                  {a.real && (
                    <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, background: C.greenLight, color: C.green, fontWeight: 700 }}>
                      ON-CHAIN
                    </span>
                  )}
                  <span style={{ fontSize: 11, color: C.muted }}>{a.time}</span>
                </div>
                <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{a.detail}</div>
                {a.tx && (
                  <div style={a.real ? S.txBadgeGreen : S.txBadge}>
                    {a.real ? "Tx: " : "Mock: "}{a.tx.slice(0, 22)}…
                    {a.real && (
                      <a href={`https://hashscan.io/testnet/transaction/${a.tx}`} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", marginLeft: 4 }}>↗</a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════════
export default function PreVitaMVP() {
  const [tab, setTab] = useState(0);
  const [consentRequests, setConsentRequests] = useState([]);
  const [activeConsents, setActiveConsents] = useState([]);
  const [audit, setAudit] = useState([]);
  const toast = useToast();
  const hedera = useHedera();

  const addAudit = useCallback((entry) => {
    setAudit((a) => [...a, { ...entry, time: new Date().toLocaleTimeString("pt-BR") }]);
  }, []);

  const handleConnect = async () => {
    try {
      await hedera.connect();
      toast.fire(`✅ Conectado: ${shortAddr(hedera.account)}`);
    } catch (e) {
      toast.fire(`❌ ${e.message}`);
    }
  };

  const pendingCount = consentRequests.filter((r) => r.status === "pending").length;

  const TABS = [
    { label: "Médico", badge: 0 },
    { label: "Operadora", badge: 0 },
    { label: "Paciente", badge: pendingCount },
    { label: "Auditoria", badge: audit.length },
  ];

  return (
    <div style={S.app}>
      <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet" />

      <div style={S.header}>
        <div style={S.headerInner}>
          <div style={S.logoRow}>
            <div style={S.logoMark}>P</div>
            <span style={S.logoText}>PreVita</span>
            <span style={S.networkBadge}>Piloto</span>
          </div>
          <button style={S.walletBtn} onClick={handleConnect} disabled={hedera.loading}>
            <div style={S.walletDot(hedera.connected)} />
            {hedera.loading ? "Conectando…" : hedera.connected ? shortAddr(hedera.account) : "Conectar wallet"}
          </button>
        </div>
      </div>

      <div style={S.inner}>
        {!hedera.connected && (
          <div style={{ background: C.amberLight, border: `1px solid ${C.amber}33`, borderRadius: 10, padding: "10px 16px", marginTop: 16, marginBottom: -4, fontSize: 12, color: C.amber, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>⚡</span>
            <span><strong>Modo demonstração</strong> — conecte MetaMask para transações reais na Hedera Testnet</span>
          </div>
        )}
        {hedera.connected && (
          <div style={{ background: C.greenLight, border: `1px solid ${C.green}33`, borderRadius: 10, padding: "10px 16px", marginTop: 16, marginBottom: -4, fontSize: 12, color: C.greenDark, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>🔗</span>
            <span><strong>Conectado à Hedera Testnet</strong> — contrato {shortAddr(CONTRACT_ADDRESS)}</span>
          </div>
        )}

        <div style={S.tabBar}>
          {TABS.map((t, i) => (
            <button key={i} style={S.tab(tab === i)} onClick={() => setTab(i)}>
              {t.label}
              {t.badge > 0 && <span style={{ ...S.badge(tab === i ? "rgba(255,255,255,0.7)" : C.coral), color: tab === i ? C.green : "#fff" }}>{t.badge}</span>}
            </button>
          ))}
        </div>

        {tab === 0 && (
          <MedicoView hedera={hedera} addAudit={addAudit} toast={toast} />
        )}
        {tab === 1 && (
          <OperadoraView
            hedera={hedera}
            consentRequests={consentRequests}
            setConsentRequests={setConsentRequests}
            addAudit={addAudit}
            toast={toast}
          />
        )}
        {tab === 2 && (
          <PacienteView
            hedera={hedera}
            consentRequests={consentRequests}
            setConsentRequests={setConsentRequests}
            activeConsents={activeConsents}
            setActiveConsents={setActiveConsents}
            addAudit={addAudit}
            toast={toast}
          />
        )}
        {tab === 3 && <AuditoriaView audit={audit} />}

        <div style={{ marginTop: 32, paddingTop: 16, borderTop: `1px solid ${C.border}`, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: C.muted }}>PreVita MVP · Open Track · Hedera Hello Future Apex Hackathon 2026</div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
            <a href={`https://hashscan.io/testnet/contract/${CONTRACT_ADDRESS}`} target="_blank" rel="noopener noreferrer" style={{ color: C.green, textDecoration: "none" }}>Contract ↗</a>
            <span style={{ margin: "0 8px" }}>·</span>
            <a href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`} target="_blank" rel="noopener noreferrer" style={{ color: C.green, textDecoration: "none" }}>HCS Topic ↗</a>
            <span style={{ margin: "0 8px" }}>·</span>
            <span>HTS + Smart Contracts + HCS</span>
          </div>
        </div>
      </div>

      <div style={S.toast(toast.show)}>{toast.msg}</div>
    </div>
  );
}
