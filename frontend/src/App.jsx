import { useState, useEffect, useCallback } from "react";

const HEDERA_GREEN = "#00A86B";
const HEDERA_DARK = "#0B1426";
const ACCENT = "#6C5CE7";
const WARM = "#E17055";
const TEAL = "#00B894";
const GOLD = "#FDCB6E";
const SLATE = "#636E72";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const txId = () => `0.0.${3000000 + Math.floor(Math.random() * 999999)}@${Math.floor(Date.now() / 1000)}.${Math.floor(Math.random() * 999999999)}`;
const shortAddr = (a) => `${a.slice(0, 6)}...${a.slice(-4)}`;

// ─── Mock Data ──────────────────────────────────────────────────────────────
const MOCK_RECORDS = [
  { id: 0, type: "lab_result", label: "Hemograma completo", date: "2026-03-10", ipfs: "QmX7b...kR9f", status: "active" },
  { id: 1, type: "prescription", label: "Prescrição — Losartana 50mg", date: "2026-02-28", ipfs: "QmY3a...pL2m", status: "active" },
  { id: 2, type: "imaging", label: "Raio-X torácico AP", date: "2026-01-15", ipfs: "QmZ9c...wN5q", status: "active" },
];

const MOCK_WALLETS = {
  patient: "0x7a3B...F4e2",
  doctor: "0x2cD1...8bA9",
  researcher: "0x9eF5...1c73",
  operator: "0x4dA8...6fE0",
};

const RECORD_ICONS = { lab_result: "🧪", prescription: "💊", imaging: "📷", consultation: "🩺" };

// ─── Styles ─────────────────────────────────────────────────────────────────
const S = {
  app: { fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif", maxWidth: 800, margin: "0 auto", padding: "0 12px" },
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "16px 0", borderBottom: "1px solid rgba(128,128,128,0.15)", marginBottom: 20,
  },
  logo: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 36, height: 36, borderRadius: 10,
    background: `linear-gradient(135deg, ${HEDERA_GREEN}, ${ACCENT})`,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#fff", fontWeight: 700, fontSize: 16,
  },
  logoText: { fontSize: 20, fontWeight: 700, letterSpacing: -0.5 },
  badge: {
    fontSize: 11, padding: "3px 8px", borderRadius: 6, fontWeight: 600,
    background: "rgba(0,168,107,0.12)", color: HEDERA_GREEN,
  },
  tabs: {
    display: "flex", gap: 4, background: "rgba(128,128,128,0.07)",
    borderRadius: 12, padding: 4, marginBottom: 20,
  },
  tab: (active) => ({
    flex: 1, padding: "10px 8px", borderRadius: 10, border: "none",
    background: active ? "var(--color-background-primary, #fff)" : "transparent",
    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
    cursor: "pointer", fontWeight: active ? 600 : 400, fontSize: 13,
    color: active ? "var(--color-text-primary, #1a1a1a)" : "var(--color-text-secondary, #666)",
    transition: "all 0.2s",
  }),
  card: {
    background: "var(--color-background-primary, #fff)",
    border: "0.5px solid var(--color-border-tertiary, rgba(0,0,0,0.1))",
    borderRadius: 14, padding: "16px 20px", marginBottom: 12,
  },
  statRow: { display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" },
  stat: (color) => ({
    flex: "1 1 120px", padding: "14px 16px", borderRadius: 12,
    background: `${color}11`, borderLeft: `3px solid ${color}`,
  }),
  statNum: (color) => ({ fontSize: 24, fontWeight: 700, color, lineHeight: 1.2 }),
  statLabel: { fontSize: 12, color: SLATE, marginTop: 2 },
  recordRow: {
    display: "flex", alignItems: "center", gap: 12, padding: "12px 0",
    borderBottom: "0.5px solid rgba(128,128,128,0.1)",
  },
  icon: (bg) => ({
    width: 38, height: 38, borderRadius: 10, background: bg,
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0,
  }),
  btn: (bg, color = "#fff") => ({
    padding: "8px 16px", borderRadius: 9, border: "none",
    background: bg, color, fontWeight: 600, fontSize: 13,
    cursor: "pointer", transition: "opacity 0.2s", whiteSpace: "nowrap",
  }),
  btnOutline: (color) => ({
    padding: "7px 14px", borderRadius: 9,
    border: `1.5px solid ${color}`, background: "transparent",
    color, fontWeight: 600, fontSize: 13, cursor: "pointer",
  }),
  input: {
    width: "100%", padding: "10px 14px", borderRadius: 10,
    border: "1px solid rgba(128,128,128,0.2)", fontSize: 14,
    background: "var(--color-background-secondary, #f8f8f8)",
    color: "var(--color-text-primary, #1a1a1a)",
    outline: "none", boxSizing: "border-box",
  },
  select: {
    padding: "10px 14px", borderRadius: 10,
    border: "1px solid rgba(128,128,128,0.2)", fontSize: 14,
    background: "var(--color-background-secondary, #f8f8f8)",
    color: "var(--color-text-primary, #1a1a1a)", outline: "none",
  },
  txHash: {
    fontSize: 11, fontFamily: "monospace", padding: "4px 8px",
    background: "rgba(108,92,231,0.08)", borderRadius: 6, color: ACCENT,
    display: "inline-block", marginTop: 4,
  },
  auditRow: {
    display: "flex", gap: 12, padding: "10px 0",
    borderBottom: "0.5px solid rgba(128,128,128,0.08)", fontSize: 13,
  },
  auditDot: (color) => ({
    width: 8, height: 8, borderRadius: "50%", background: color,
    marginTop: 5, flexShrink: 0,
  }),
  toast: (show) => ({
    position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)",
    padding: "12px 24px", borderRadius: 12,
    background: HEDERA_DARK, color: "#fff", fontSize: 13, fontWeight: 500,
    boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
    opacity: show ? 1 : 0, transition: "opacity 0.3s",
    pointerEvents: "none", zIndex: 100, whiteSpace: "nowrap",
  }),
  progress: (pct) => ({
    height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${HEDERA_GREEN} ${pct}%, rgba(128,128,128,0.1) ${pct}%)`,
    marginTop: 8, transition: "background 0.4s",
  }),
};

// ─── Toast ──────────────────────────────────────────────────────────────────
function useToast() {
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState(false);
  const fire = useCallback((m) => {
    setMsg(m); setShow(true);
    setTimeout(() => setShow(false), 2500);
  }, []);
  return { msg, show, fire };
}

// ─── Patient Tab ────────────────────────────────────────────────────────────
function PatientView({ records, setRecords, consents, setConsents, audit, addAudit, toast }) {
  const [minting, setMinting] = useState(false);
  const [granting, setGranting] = useState(null);
  const [grantee, setGrantee] = useState("doctor");
  const [scope, setScope] = useState("full");
  const [expiry, setExpiry] = useState("30");

  const handleMint = async () => {
    setMinting(true);
    await sleep(1500);
    const newRec = {
      id: records.length, type: "lab_result",
      label: `Novo registro #${records.length}`, date: new Date().toISOString().split("T")[0],
      ipfs: `Qm${Math.random().toString(36).slice(2, 10)}...${Math.random().toString(36).slice(2, 6)}`,
      status: "active",
    };
    setRecords((r) => [...r, newRec]);
    addAudit({ action: "EHR_MINTED", actor: MOCK_WALLETS.patient, recordId: newRec.id, detail: newRec.label, tx: txId() });
    toast.fire(`✅ NFT #${newRec.id} mintado no HTS — ${shortAddr(txId())}`);
    setMinting(false);
  };

  const handleGrant = async (recId) => {
    const target = MOCK_WALLETS[grantee];
    await sleep(800);
    const c = { id: consents.length, recordId: recId, grantee: target, granteeName: grantee, scope, expiresAt: expiry === "0" ? "Sem expiração" : `${expiry} dias`, active: true };
    setConsents((cs) => [...cs, c]);
    addAudit({ action: "CONSENT_GRANTED", actor: MOCK_WALLETS.patient, recordId: recId, detail: `→ ${grantee} (${scope}, ${c.expiresAt})`, tx: txId() });
    toast.fire(`🔓 Acesso concedido ao ${grantee} — scope: ${scope}`);
    setGranting(null);
  };

  const handleRevoke = (consentId) => {
    setConsents((cs) => cs.map((c) => c.id === consentId ? { ...c, active: false } : c));
    const c = consents.find((c) => c.id === consentId);
    addAudit({ action: "CONSENT_REVOKED", actor: MOCK_WALLETS.patient, recordId: c.recordId, detail: `✕ ${c.granteeName}`, tx: txId() });
    toast.fire("🔒 Acesso revogado");
  };

  const activeConsents = consents.filter((c) => c.active).length;
  const totalRecords = records.length;

  return (
    <div>
      <div style={S.statRow}>
        <div style={S.stat(ACCENT)}><div style={S.statNum(ACCENT)}>{totalRecords}</div><div style={S.statLabel}>Registros (NFTs)</div></div>
        <div style={S.stat(TEAL)}><div style={S.statNum(TEAL)}>{activeConsents}</div><div style={S.statLabel}>Acessos ativos</div></div>
        <div style={S.stat(GOLD)}><div style={S.statNum(GOLD)}>R$ 0</div><div style={S.statLabel}>Receita de dados</div></div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 15 }}>Meus prontuários</span>
        <button style={S.btn(HEDERA_GREEN)} onClick={handleMint} disabled={minting}>
          {minting ? "⏳ Mintando NFT..." : "+ Novo registro"}
        </button>
      </div>
      {records.map((r) => (
        <div key={r.id} style={S.card}>
          <div style={S.recordRow}>
            <div style={S.icon(`${ACCENT}18`)}>{RECORD_ICONS[r.type] || "📄"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{r.label}</div>
              <div style={{ fontSize: 12, color: SLATE }}>{r.date} · IPFS: {r.ipfs}</div>
              <div style={S.txHash}>NFT #{r.id} · HTS Token PVEHR</div>
            </div>
            <button style={S.btnOutline(TEAL)} onClick={() => setGranting(granting === r.id ? null : r.id)}>
              {granting === r.id ? "Cancelar" : "🔓 Conceder acesso"}
            </button>
          </div>
          {granting === r.id && (
            <div style={{ padding: "12px 0 4px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select style={S.select} value={grantee} onChange={(e) => setGrantee(e.target.value)}>
                <option value="doctor">Médico</option>
                <option value="operator">Operadora</option>
                <option value="researcher">Pesquisador</option>
              </select>
              <select style={S.select} value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="full">Acesso completo</option>
                <option value="anonymized">Anonimizado</option>
                <option value="partial">Parcial (6 meses)</option>
              </select>
              <select style={S.select} value={expiry} onChange={(e) => setExpiry(e.target.value)}>
                <option value="30">30 dias</option>
                <option value="90">90 dias</option>
                <option value="365">1 ano</option>
                <option value="0">Sem expiração</option>
              </select>
              <button style={S.btn(TEAL)} onClick={() => handleGrant(r.id)}>Confirmar</button>
            </div>
          )}
          {consents.filter((c) => c.recordId === r.id).length > 0 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: SLATE, marginBottom: 4 }}>Acessos concedidos:</div>
              {consents.filter((c) => c.recordId === r.id).map((c) => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 13 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.active ? TEAL : "#ccc" }} />
                  <span style={{ fontWeight: 500 }}>{c.granteeName}</span>
                  <span style={{ color: SLATE }}>· {c.scope} · {c.expiresAt}</span>
                  <span style={{ flex: 1 }} />
                  {c.active && <button style={{ ...S.btn(WARM), padding: "4px 10px", fontSize: 11 }} onClick={() => handleRevoke(c.id)}>Revogar</button>}
                  {!c.active && <span style={{ fontSize: 11, color: "#ccc" }}>Revogado</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Doctor Tab ─────────────────────────────────────────────────────────────
function DoctorView({ records, consents, addAudit, toast }) {
  const activeConsents = consents.filter((c) => c.active && c.granteeName === "doctor");
  const [viewing, setViewing] = useState(null);

  const handleView = (consent) => {
    setViewing(consent.recordId);
    addAudit({ action: "RECORD_ACCESSED", actor: MOCK_WALLETS.doctor, recordId: consent.recordId, detail: `Médico visualizou (${consent.scope})`, tx: txId() });
    toast.fire("📋 Acesso registrado no HCS — audit trail atualizado");
  };

  return (
    <div>
      <div style={S.statRow}>
        <div style={S.stat(TEAL)}><div style={S.statNum(TEAL)}>{activeConsents.length}</div><div style={S.statLabel}>Prontuários acessíveis</div></div>
        <div style={S.stat(ACCENT)}><div style={S.statNum(ACCENT)}>{viewing !== null ? 1 : 0}</div><div style={S.statLabel}>Em visualização</div></div>
      </div>
      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Prontuários com acesso autorizado</div>
      {activeConsents.length === 0 && (
        <div style={{ ...S.card, textAlign: "center", color: SLATE, padding: 32 }}>
          Nenhum paciente concedeu acesso ainda.
          <br /><span style={{ fontSize: 12 }}>Peça ao paciente para conceder acesso na aba "Paciente".</span>
        </div>
      )}
      {activeConsents.map((c) => {
        const rec = records.find((r) => r.id === c.recordId);
        if (!rec) return null;
        return (
          <div key={c.id} style={S.card}>
            <div style={S.recordRow}>
              <div style={S.icon(`${TEAL}18`)}>{RECORD_ICONS[rec.type] || "📄"}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{rec.label}</div>
                <div style={{ fontSize: 12, color: SLATE }}>
                  Paciente: {shortAddr(MOCK_WALLETS.patient)} · Scope: {c.scope} · Expira: {c.expiresAt}
                </div>
              </div>
              <button style={S.btn(TEAL)} onClick={() => handleView(c)}>
                {viewing === c.recordId ? "✅ Visualizando" : "👁 Acessar"}
              </button>
            </div>
            {viewing === c.recordId && (
              <div style={{ marginTop: 12, padding: 16, borderRadius: 10, background: "rgba(0,184,148,0.06)", border: `0.5px solid ${TEAL}33` }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: TEAL }}>Dados do prontuário (descriptografados)</div>
                <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                  <tbody>
                    <tr><td style={{ padding: "4px 0", color: SLATE }}>Tipo</td><td style={{ padding: "4px 0" }}>{rec.type}</td></tr>
                    <tr><td style={{ padding: "4px 0", color: SLATE }}>Data</td><td style={{ padding: "4px 0" }}>{rec.date}</td></tr>
                    <tr><td style={{ padding: "4px 0", color: SLATE }}>IPFS CID</td><td style={{ padding: "4px 0", fontFamily: "monospace", fontSize: 12 }}>{rec.ipfs}</td></tr>
                    <tr><td style={{ padding: "4px 0", color: SLATE }}>NFT Serial</td><td style={{ padding: "4px 0" }}>#{rec.id}</td></tr>
                    <tr><td style={{ padding: "4px 0", color: SLATE }}>Hash verificação</td><td style={{ padding: "4px 0", fontFamily: "monospace", fontSize: 11 }}>sha256:{Math.random().toString(36).slice(2, 18)}</td></tr>
                  </tbody>
                </table>
                <div style={S.txHash}>Acesso logado no HCS Topic 0.0.5284719</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Researcher Tab ─────────────────────────────────────────────────────────
function ResearcherView({ records, addAudit, toast }) {
  const [purchasing, setPurchasing] = useState(null);

  const listings = records.map((r, i) => ({
    id: i, recordId: r.id, type: r.type, label: r.label,
    price: (0.5 + Math.random() * 2).toFixed(2),
    scope: "anonymized_full", purchases: Math.floor(Math.random() * 12),
  }));

  const handlePurchase = async (listing) => {
    setPurchasing(listing.id);
    await sleep(1200);
    addAudit({
      action: "DATA_PURCHASED", actor: MOCK_WALLETS.researcher,
      recordId: listing.recordId,
      detail: `Dataset anonimizado — ${listing.price} HBAR (85% paciente, 15% plataforma)`,
      tx: txId(),
    });
    toast.fire(`💰 Dataset comprado! ${listing.price} HBAR transferido ao paciente`);
    setPurchasing(null);
  };

  return (
    <div>
      <div style={S.statRow}>
        <div style={S.stat(GOLD)}><div style={S.statNum(GOLD)}>{listings.length}</div><div style={S.statLabel}>Datasets disponíveis</div></div>
        <div style={S.stat(ACCENT)}><div style={S.statNum(ACCENT)}>LGPD</div><div style={S.statLabel}>Compliance garantido</div></div>
      </div>
      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Marketplace de dados anonimizados</div>
      {listings.map((l) => (
        <div key={l.id} style={S.card}>
          <div style={S.recordRow}>
            <div style={S.icon(`${GOLD}22`)}>{RECORD_ICONS[l.type] || "📄"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{l.label}</div>
              <div style={{ fontSize: 12, color: SLATE }}>
                Anonimizado · {l.purchases} compras · Scope: {l.scope}
              </div>
              <div style={{ fontSize: 12, marginTop: 2 }}>
                <span style={{ fontWeight: 700, color: HEDERA_GREEN }}>{l.price} HBAR</span>
                <span style={{ color: SLATE }}> · 85% → paciente · 15% → plataforma</span>
              </div>
            </div>
            <button
              style={S.btn(GOLD, HEDERA_DARK)}
              onClick={() => handlePurchase(l)}
              disabled={purchasing === l.id}
            >
              {purchasing === l.id ? "⏳ Processando..." : "🛒 Comprar"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Audit Trail Tab ────────────────────────────────────────────────────────
function AuditView({ audit }) {
  const colorMap = {
    EHR_MINTED: ACCENT, CONSENT_GRANTED: TEAL, CONSENT_REVOKED: WARM,
    RECORD_ACCESSED: "#0984E3", DATA_PURCHASED: GOLD, DATA_LISTED: HEDERA_GREEN,
  };
  const labelMap = {
    EHR_MINTED: "Registro mintado", CONSENT_GRANTED: "Acesso concedido",
    CONSENT_REVOKED: "Acesso revogado", RECORD_ACCESSED: "Prontuário acessado",
    DATA_PURCHASED: "Dados comprados", DATA_LISTED: "Dados listados",
  };

  return (
    <div>
      <div style={S.statRow}>
        <div style={S.stat(HEDERA_GREEN)}><div style={S.statNum(HEDERA_GREEN)}>{audit.length}</div><div style={S.statLabel}>Eventos no HCS</div></div>
        <div style={S.stat(ACCENT)}><div style={S.statNum(ACCENT)}>Imutável</div><div style={S.statLabel}>Audit trail</div></div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 15 }}>HCS Topic — Audit trail</span>
        <span style={{ fontSize: 12, color: SLATE, fontFamily: "monospace" }}>Topic 0.0.5284719</span>
      </div>
      <div style={S.card}>
        {audit.length === 0 && <div style={{ textAlign: "center", color: SLATE, padding: 20, fontSize: 13 }}>Nenhum evento ainda. Interaja nas outras abas para gerar eventos.</div>}
        {[...audit].reverse().map((a, i) => (
          <div key={i} style={S.auditRow}>
            <div style={S.auditDot(colorMap[a.action] || SLATE)} />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{
                  fontSize: 11, padding: "2px 8px", borderRadius: 5, fontWeight: 600,
                  background: `${colorMap[a.action] || SLATE}18`, color: colorMap[a.action] || SLATE,
                }}>{labelMap[a.action] || a.action}</span>
                <span style={{ fontSize: 12, color: SLATE }}>Record #{a.recordId}</span>
                <span style={{ fontSize: 11, color: SLATE }}>· {a.time}</span>
              </div>
              <div style={{ fontSize: 12, marginTop: 2 }}>
                <span style={{ color: SLATE }}>Actor: </span>
                <span style={{ fontFamily: "monospace", fontSize: 11 }}>{a.actor}</span>
                <span style={{ color: SLATE }}> · </span>{a.detail}
              </div>
              <div style={S.txHash}>HCS Seq #{audit.length - i} · Tx: {a.tx}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────
export default function PreVitaMVP() {
  const [tab, setTab] = useState(0);
  const [records, setRecords] = useState(MOCK_RECORDS);
  const [consents, setConsents] = useState([]);
  const [audit, setAudit] = useState([]);
  const toast = useToast();

  const addAudit = useCallback((entry) => {
    setAudit((a) => [...a, { ...entry, time: new Date().toLocaleTimeString("pt-BR") }]);
  }, []);

  const tabs = [
    { label: "🏥 Paciente", desc: "Mint & consent" },
    { label: "👨‍⚕️ Médico", desc: "View records" },
    { label: "🔬 Pesquisador", desc: "Marketplace" },
    { label: "📋 Audit Trail", desc: "HCS logs" },
  ];

  return (
    <div style={S.app}>
      <div style={S.header}>
        <div style={S.logo}>
          <div style={S.logoMark}>P</div>
          <div>
            <div style={S.logoText}>PreVita</div>
            <div style={{ fontSize: 11, color: SLATE, marginTop: -2 }}>Patient-owned EHR on Hedera</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={S.badge}>Hedera Testnet</span>
          <span style={{ fontSize: 12, fontFamily: "monospace", color: SLATE }}>
            {MOCK_WALLETS[tab === 0 ? "patient" : tab === 1 ? "doctor" : tab === 2 ? "researcher" : "patient"]}
          </span>
        </div>
      </div>

      <div style={S.tabs}>
        {tabs.map((t, i) => (
          <button key={i} style={S.tab(tab === i)} onClick={() => setTab(i)}>{t.label}</button>
        ))}
      </div>

      {tab === 0 && <PatientView records={records} setRecords={setRecords} consents={consents} setConsents={setConsents} audit={audit} addAudit={addAudit} toast={toast} />}
      {tab === 1 && <DoctorView records={records} consents={consents} addAudit={addAudit} toast={toast} />}
      {tab === 2 && <ResearcherView records={records} addAudit={addAudit} toast={toast} />}
      {tab === 3 && <AuditView audit={audit} />}

      <div style={{ marginTop: 24, padding: "16px 0", borderTop: "0.5px solid rgba(128,128,128,0.1)", textAlign: "center" }}>
        <div style={{ fontSize: 11, color: SLATE }}>
          PreVita MVP · Open Track · Hedera Hello Future Apex Hackathon 2026
        </div>
        <div style={{ fontSize: 11, color: SLATE, marginTop: 2 }}>
          HTS (NFT tokens) + Smart Contracts (consent) + HCS (audit trail) · LGPD/GDPR compliant
        </div>
      </div>

      <div style={S.toast(toast.show)}>{toast.msg}</div>
    </div>
  );
}
