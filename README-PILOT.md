# PreVita — Guia de Ambiente de Piloto

Ambiente de staging para demonstração B2B com operadoras de saúde.
Stack: React + Vite + ethers.js · Hedera Testnet · Node.js v20.

---

## Pré-requisitos

| Ferramenta | Versão | Notas |
|------------|--------|-------|
| Node.js    | v20.x  | v22+ é incompatível com Hardhat |
| MetaMask   | última | Extensão de browser necessária |
| Git        | qualquer | — |

---

## Configuração inicial

```bash
# 1. Clone o repositório
git clone https://github.com/lgafraga/previta-mvp
cd previta-mvp

# 2. Copie o arquivo de variáveis de ambiente
cp .env.example .env

# 3. Preencha o .env com suas chaves:
#    HEDERA_ACCOUNT_ID=0.0.XXXXXXX
#    HEDERA_PRIVATE_KEY=302e...
#    OPERATOR_PRIVATE_KEY=0x...   (para scripts Hardhat)
```

---

## Rodando o frontend (modo demonstração)

Funciona sem wallet conectada. Dados sintéticos são carregados automaticamente.

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## Rodando com wallet real (Hedera Testnet)

1. Abra o MetaMask e adicione a rede Hedera Testnet:
   - **RPC URL:** `https://testnet.hashio.io/api`
   - **Chain ID:** `296`
   - **Símbolo:** `HBAR`
   - **Explorer:** `https://hashscan.io/testnet`

2. Obtenha HBAR de teste: [https://portal.hedera.com](https://portal.hedera.com)

3. Acesse `http://localhost:5173` e clique em **Conectar Wallet**.

---

## Contrato e infraestrutura (Testnet)

| Componente | Endereço / ID |
|------------|---------------|
| Smart Contract (EVM) | `0xF03ee687f065B25261764bBcff6b5E7223E826Fd` |
| HCS Topic (Audit Trail) | `0.0.8280571` |
| Explorer | [hashscan.io/testnet/contract/...](https://hashscan.io/testnet/contract/0xF03ee687f065B25261764bBcff6b5E7223E826Fd) |

---

## Re-deploy do contrato (opcional)

```bash
# Na raiz do projeto
npm install
npx hardhat compile

# Deploy para Testnet
npx hardhat run scripts/deploy.js --network hederaTestnet

# Atualizar o endereço em frontend/src/App.jsx:
# const CONTRACT_ADDRESS = "0x..."
```

---

## Fluxos demonstráveis

### Fluxo 1 — Prevenção de Glosa
1. Aba **Médico** → selecionar paciente sintético (ex: João Carlos Silva)
2. Selecionar procedimento (ex: Hemograma completo)
3. Definir data de solicitação
4. Clicar **Consultar histórico on-chain**
5. Sistema exibe alerta de duplicidade e registra no HCS

### Fluxo 2 — Consentimento LGPD
1. Aba **Operadora** → preencher ID do prontuário, escopo e prazo
2. Clicar **Enviar solicitação ao paciente**
3. Aba **Paciente** → aparece notificação de solicitação pendente
4. Paciente clica **Autorizar** ou **Recusar**
5. Consentimento gravado no smart contract (wallet conectada) ou simulado (demo)

### Fluxo 3 — Revogação de Acesso
1. Aba **Paciente** → expandir prontuário com acesso ativo
2. Clicar **Revogar acesso**
3. Smart contract invalida o consentimento instantaneamente
4. Evento registrado no HCS

---

## Exportação de Auditoria

Aba **Auditoria** → botão **Exportar CSV**

O CSV contém: timestamp, tipo de evento, ator, ID do prontuário, detalhe, hash da transação, status on-chain.

---

## Dados sintéticos incluídos

5 pacientes com perfil epidemiológico brasileiro:

| ID | Nome | Condições |
|----|------|-----------|
| PAC-001 | João Carlos Silva, 62 | HAS + DM2 |
| PAC-002 | Maria Aparecida Santos, 55 | ICC + HAS |
| PAC-003 | Antônio Pereira Neto, 48 | DM2 + Obesidade |
| PAC-004 | Rosa Lima Ferreira, 70 | DAC + HAS + FA |
| PAC-005 | Carlos Eduardo Moura, 38 | HAS |

Cada paciente tem histórico de procedimentos com ao menos um caso de duplicidade detectável para demonstração do fluxo de glosa.

---

## Variáveis de ambiente

```env
# Hedera account para scripts de deploy e teste
HEDERA_ACCOUNT_ID=0.0.XXXXXXX
HEDERA_PRIVATE_KEY=302e020100300506032b657004220420...

# Chave privada EVM para Hardhat (formato 0x...)
OPERATOR_PRIVATE_KEY=0xabc123...
```

---

## Suporte

Repositório: [github.com/lgafraga/previta-mvp](https://github.com/lgafraga/previta-mvp)
Hackathon: Hedera Hello Future Apex 2026 — Open Track
