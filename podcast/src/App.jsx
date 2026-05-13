import { useState, useEffect, useRef } from "react";

const transcript = [
  {
    speaker: "HELENA VALE",
    role: "Host · Saúde que Escala",
    color: "#34D399",
    lines: [
      "Seja bem-vindo ao Saúde que Escala. Eu sou Helena Vale. E hoje o episódio é diferente. Não vou entrevistar um unicórnio com dez milhões de dólares no banco. Vou falar de algo muito mais interessante — de uma empresa que nasceu há quinze dias, que ainda não faturou um real, e que pode ser a healthtech mais bem posicionada do Nordeste do Brasil em 2026. O nome é PreVita. A conversa começa agora.",
    ],
    type: "intro",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: [
      "Dr. Gustavo Fraga — urologista, cofundador e Tech Lead da PreVita. Quinze dias de CNPJ. Quatro operadoras em diagnóstico ativo. Duas aceleradoras na fila. Uma proposta comercial em preparação para a Promédica em Salvador. Onde está o truque?",
    ],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Não tem truque. Tem timing. E timing não é sorte — é preparação que encontra uma janela regulatória específica.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["A RN 659."],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "A RN 659/2025 entrou em vigor no dia primeiro de maio de 2026. Dez dias antes do nosso CNPJ ser emitido. Esse regulamento é o Novo Modelo de Fiscalização da ANS. Ele eleva as multas-base para operadoras sem trilha de auditoria em até cento e setenta por cento sobre os valores de 2006. Isso não é ajuste de inflação. É uma ruptura.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Para quem não conhece o setor — o que isso significa na prática?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Significa que toda operadora de saúde suplementar do Brasil acordou no dia primeiro de maio com um relógio no pescoço. Trezentas e cinquenta no perfil que a gente endereça, cento e cinquenta só no Nordeste. Elas precisam de trilha de auditoria. Precisam de rastreabilidade nas negativas. E a maioria das regionais — as de cinquenta a trezentas mil vidas — não tem infraestrutura para isso.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["E você construiu exatamente essa infraestrutura."],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Nós construímos uma plataforma de decision support que senta em cima dos sistemas existentes — sem substituir nada — e gera essa trilha automaticamente. Criptograficamente verificável, auditável pela ANS, integrada ao padrão FHIR R4 do RNDS. E o modelo é zero-CAPEX para a operadora: a gente só fatura quando ela ganhar. Gain-share sobre glosa efetivamente prevenida.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Isso é bonito demais para ser verdade. Onde está o risco?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Existem alguns. Primeiro, velocidade de decisão — operadoras são conservadoras por natureza, o ciclo de venda pode ser longo. Segundo, existe um perfil de operadora que usa a glosa conscientemente como instrumento de fluxo de caixa. Para essa o pitch muda: 'ganhe as legítimas e pare de gastar recursos nas que você vai perder no recurso'. Terceiro, o mercado está se consolidando — a Bionexo acaba de adquirir o Tasy por R$ 940 milhões, criando um player integrado que pode eventualmente competir no segmento de análise de dados.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Bionexo e Tasy juntos — isso não te assusta?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Me torna mais urgente, não assustado. A consolidação valida que existe valor aqui. E ela cria um risco específico para as operadoras regionais que não quero que subestimem: se as prestadoras estiverem num ecossistema integrado de dados e elas não, a assimetria de informação se aprofunda ainda mais. A PreVita é, nessa leitura, o instrumento de soberania analítica do lado do pagador.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: [
      "Você mencionou Promédica — setenta mil vidas em Salvador, proposta comercial em preparação. O que falta para fechar?",
    ],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Diagnóstico. Eu nunca entro com pitch antes de diagnóstico. Há três perguntas que determinam o perfil da operadora — e o pitch muda completamente dependendo da resposta. Entrar na proposta antes de entender o perfil é desperdiçar a reunião.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Vamos falar de capital. Qual é o caminho de captação?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "A estratégia de curto prazo é completamente não-diluitiva. Sebrae Startups 2026 — inscrevemos no dia nove de maio. Eretz.bio, o programa de aceleração do Einstein — inscrevemos ontem. Centelha 5 com a FAPESB. Em paralelo, créditos de cloud que substituem CapEx de infraestrutura, e anjos individuais com cheque de cinquenta a duzentos e cinquenta mil para a ponte até o piloto.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Por que não ir direto para Seed?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Porque o primeiro contrato é o gatilho. Com Promédica assinada, o valuation muda, as opções de capital mudam, e a conversa com fundos que têm teses claras em healthtech regulado se torna completamente diferente. Antes disso, a estratégia certa é queimar zero capital desnecessário, manter runway máximo, e usar o regulatório como alavancador do timing comercial.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: [
      "Você é médico. Cirurgião ativo. E ao mesmo tempo é Tech Lead de uma healthtech. Isso não cria tensão?",
    ],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Cria vantagem. O canal médico para diretoria clínica de operadora não é acessível por um fundador sem formação na área. Quando entro numa reunião com o diretor médico da Promédica, não preciso explicar o que é glosa clínica. Não preciso justificar por que FHIR importa. Não preciso construir credibilidade do zero. Tenho o vocabulário, a experiência clínica, e a leitura real de como os sistemas de saúde funcionam por dentro — não a versão consultoria.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: [
      "Última pergunta. Quinze dias de empresa, regulatório no seu favor, Promédica na mesa, dois editais submetidos. O que poderia dar errado neste mês?",
    ],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Três coisas concretas. Promédica pode arrastar a decisão por seis meses usando a consolidação de mercado como pretexto institucional — o que tornaria a estratégia de bridge mais cara. Segundo: algum concorrente com mais capital resolve entrar no mesmo nicho de compliance para operadora regional antes de eu assinar piloto. Terceiro, e esse é o mais silencioso: minha atenção se divide entre clínica, PreVita e administração pós-constituição. Essa fragmentação tem custo real.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: ["Então o que você faz com isso?"],
    type: "question",
  },
  {
    speaker: "DR. GUSTAVO FRAGA",
    role: "Cofundador · PreVita",
    color: "#22C55E",
    lines: [
      "Priorizo. Clínica sustenta o runway pessoal. PreVita é onde o upside está. A administração operacional é sequência: conta PJ esta semana, inscrição municipal antes de emitir a primeira nota, eSocial antes de junho. É uma checklist, não uma crise.",
    ],
    type: "answer",
  },
  {
    speaker: "HELENA VALE",
    role: "Host",
    color: "#34D399",
    lines: [
      "Dr. Gustavo, obrigada. — Isso foi PreVita. Uma empresa de quinze dias, com timing regulatório preciso, um modelo assimétrico, e um fundador que não separa a medicina do produto. Não sei se vira unicórnio. Sei que as próximas quatro semanas vão ser reveladoras. Eu vou acompanhar.",
    ],
    type: "outro",
  },
];

const chapters = [
  { title: "Abertura", time: "0:00", index: 0 },
  { title: "O timing regulatório", time: "1:40", index: 2 },
  { title: "A plataforma", time: "3:20", index: 6 },
  { title: "Bionexo + Tasy", time: "6:10", index: 10 },
  { title: "Promédica", time: "9:00", index: 12 },
  { title: "Estratégia de capital", time: "11:30", index: 14 },
  { title: "O médico-fundador", time: "15:00", index: 18 },
  { title: "Risco e prioridade", time: "17:45", index: 20 },
];

const WaveformBar = ({ active, height }) => (
  <div
    style={{
      width: 3,
      height,
      borderRadius: 2,
      background: active ? "#22C55E" : "rgba(34,197,94,0.22)",
      transition: "background 0.3s",
      flexShrink: 0,
    }}
  />
);

const Waveform = ({ playing }) => {
  const [bars, setBars] = useState(() =>
    Array.from({ length: 56 }, () => Math.random() * 28 + 6)
  );
  const [cursor, setCursor] = useState(16);
  const raf = useRef(null);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const animate = () => {
      frame++;
      if (frame % 5 === 0) {
        setCursor((c) => (c + 1) % 56);
        setBars((prev) => {
          const next = [...prev];
          next[Math.floor(Math.random() * 56)] = Math.random() * 28 + 6;
          return next;
        });
      }
      raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2.5, height: 36 }}>
      {bars.map((h, i) => (
        <WaveformBar key={i} active={i <= cursor} height={h} />
      ))}
    </div>
  );
};

export default function PrevitaPodcast() {
  const [playing, setPlaying] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeBlock, setActiveBlock] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef(null);
  const transcriptRef = useRef(null);

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [playing]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const scrollToBlock = (idx) => {
    setActiveBlock(idx);
    if (transcriptRef.current) {
      const el = transcriptRef.current.children[idx];
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080D18", fontFamily: "'DM Sans','Segoe UI',sans-serif", color: "#E2E8F0" }}>

      {/* HERO */}
      <div style={{ background: "linear-gradient(140deg,#0A2F5E 0%,#080D18 65%)", padding: "44px 28px 32px", borderBottom: "1px solid rgba(34,197,94,0.12)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -100, right: -60, width: 340, height: 340, borderRadius: "50%", border: "1px solid rgba(34,197,94,0.07)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", top: -50, right: -10, width: 200, height: 200, borderRadius: "50%", border: "1px solid rgba(34,197,94,0.1)", pointerEvents: "none" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{ background: "#22C55E", color: "#080D18", fontSize: 10, fontWeight: 800, letterSpacing: "0.14em", padding: "3px 9px", borderRadius: 3 }}>SAÚDE QUE ESCALA</div>
          <div style={{ color: "rgba(226,232,240,0.35)", fontSize: 11, letterSpacing: "0.1em" }}>EP. 01 · 13 MAI 2026</div>
        </div>

        <div style={{ fontSize: "clamp(20px,3.5vw,32px)", fontWeight: 700, lineHeight: 1.25, marginBottom: 10, letterSpacing: "-0.02em" }}>
          PreVita — A Semana que <span style={{ color: "#22C55E" }}>Mudou Tudo</span>
        </div>

        <div style={{ color: "rgba(226,232,240,0.55)", fontSize: 14, lineHeight: 1.65, maxWidth: 520, marginBottom: 28 }}>
          Quinze dias de CNPJ. Quatro operadoras em diagnóstico. Dois editais submetidos. Como uma healthtech baiana nasceu no momento regulatório mais favorável da última década.
        </div>

        {/* Player */}
        <div style={{ background: "rgba(10,47,94,0.45)", border: "1px solid rgba(34,197,94,0.18)", borderRadius: 14, padding: "18px 22px", maxWidth: 580, backdropFilter: "blur(8px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
            <button
              onClick={() => setPlaying((p) => !p)}
              style={{ width: 48, height: 48, borderRadius: "50%", background: playing ? "rgba(34,197,94,0.12)" : "#22C55E", border: playing ? "2px solid #22C55E" : "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}
            >
              {playing
                ? <svg width="16" height="16" viewBox="0 0 24 24" fill="#22C55E"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
                : <svg width="16" height="16" viewBox="0 0 24 24" fill="#080D18"><path d="M8 5v14l11-7z"/></svg>
              }
            </button>
            <div style={{ flex: 1 }}><Waveform playing={playing} /></div>
            <div style={{ fontSize: 12, color: "rgba(226,232,240,0.4)", fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "right" }}>{formatTime(elapsed)}</div>
          </div>
          <div style={{ height: 2, background: "rgba(34,197,94,0.1)", borderRadius: 1, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min((elapsed / 1320) * 100, 100)}%`, background: "linear-gradient(90deg,#22C55E,#34D399)", borderRadius: 1, transition: "width 1s linear" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 10, color: "rgba(226,232,240,0.25)" }}>
            <span>{formatTime(elapsed)}</span><span>22:00</span>
          </div>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display: "flex" }}>

        {/* Chapters */}
        <div style={{ width: 210, flexShrink: 0, borderRight: "1px solid rgba(34,197,94,0.09)", padding: "22px 14px", display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ fontSize: 9, letterSpacing: "0.14em", color: "rgba(226,232,240,0.28)", fontWeight: 700, marginBottom: 6, paddingLeft: 8 }}>CAPÍTULOS</div>
          {chapters.map((ch, i) => (
            <button key={i} onClick={() => { setActiveChapter(i); scrollToBlock(ch.index); }} style={{ background: activeChapter === i ? "rgba(34,197,94,0.07)" : "transparent", border: activeChapter === i ? "1px solid rgba(34,197,94,0.18)" : "1px solid transparent", borderRadius: 7, padding: "7px 10px", cursor: "pointer", textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: activeChapter === i ? "#22C55E" : "rgba(226,232,240,0.5)", fontWeight: activeChapter === i ? 600 : 400, lineHeight: 1.3 }}>{ch.title}</span>
              <span style={{ fontSize: 10, color: "rgba(226,232,240,0.22)", fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{ch.time}</span>
            </button>
          ))}

          {/* Guests card */}
          <div style={{ marginTop: 24, padding: "14px 12px", background: "rgba(10,47,94,0.3)", borderRadius: 10, border: "1px solid rgba(34,197,94,0.1)" }}>
            <div style={{ fontSize: 9, letterSpacing: "0.12em", color: "rgba(226,232,240,0.28)", fontWeight: 700, marginBottom: 10 }}>PARTICIPANTES</div>
            {[{ name: "Helena Vale", desc: "Host · Saúde que Escala", dot: "#34D399" }, { name: "Dr. Gustavo Fraga", desc: "Cofundador · PreVita", dot: "#22C55E" }].map((g, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: i === 0 ? 10 : 0 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: g.dot, flexShrink: 0, marginTop: 4 }} />
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "rgba(226,232,240,0.8)", lineHeight: 1.3 }}>{g.name}</div>
                  <div style={{ fontSize: 10, color: "rgba(226,232,240,0.35)", lineHeight: 1.4 }}>{g.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transcript */}
        <div style={{ flex: 1, padding: "28px 28px 56px", overflowY: "auto", maxHeight: "calc(100vh - 310px)" }}>
          <div style={{ fontSize: 9, letterSpacing: "0.14em", color: "rgba(226,232,240,0.28)", fontWeight: 700, marginBottom: 20 }}>TRANSCRIÇÃO COMPLETA</div>
          <div ref={transcriptRef} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {transcript.map((block, i) => {
              const isIntro = block.type === "intro" || block.type === "outro";
              const isQuestion = block.type === "question";
              const isActive = activeBlock === i;
              return (
                <div key={i} onClick={() => setActiveBlock(i)} style={{ padding: "14px 18px", borderRadius: 10, marginBottom: 2, background: isActive ? "rgba(34,197,94,0.05)" : "transparent", border: isActive ? "1px solid rgba(34,197,94,0.14)" : "1px solid transparent", cursor: "pointer", transition: "all 0.15s", borderLeft: isIntro ? "3px solid rgba(52,211,153,0.45)" : isQuestion ? "3px solid rgba(34,197,94,0.28)" : "3px solid rgba(10,47,94,0.5)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 7 }}>
                    <div style={{ width: 5, height: 5, borderRadius: "50%", background: block.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: "0.12em", color: block.color }}>{block.speaker}</span>
                    <span style={{ fontSize: 9, color: "rgba(226,232,240,0.22)" }}>{block.role}</span>
                  </div>
                  {block.lines.map((line, j) => (
                    <p key={j} style={{ fontSize: isIntro ? 14 : 13.5, lineHeight: 1.72, color: isIntro ? "rgba(226,232,240,0.88)" : isQuestion ? "rgba(226,232,240,0.65)" : "rgba(226,232,240,0.82)", margin: 0, fontStyle: isIntro ? "italic" : "normal" }}>
                      {line}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid rgba(34,197,94,0.09)", padding: "14px 28px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E" }} />
          <span style={{ fontSize: 10, color: "rgba(226,232,240,0.3)", letterSpacing: "0.08em" }}>PREVITASAUDE.COM.BR</span>
        </div>
        <span style={{ fontSize: 9, color: "rgba(226,232,240,0.18)", letterSpacing: "0.07em" }}>PÚBLICO · PreVita Tecnologia em Saúde Ltda. · CNPJ 66.682.737/0001-40</span>
      </div>
    </div>
  );
}
