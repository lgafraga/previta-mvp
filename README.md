# PreVita — protótipo de hackathon (arquivado)

> **Aviso (01/11/2026).** Este repositório é o protótipo que a PreVita Tecnologia em Saúde Ltda. (CNPJ 66.682.737/0001-40) construiu para o Hedera Hello Future Apex Hackathon, em março de 2026. Ele está **arquivado** e serve apenas como registro histórico.
>
> Partes deste protótipo foram **descontinuadas e não fazem parte da arquitetura de referência atual da PreVita**:
>
> - **NFT por registro de prontuário.** O direito de acesso do paciente passou a ser representado por um token intransferível, sem valor de troca e sem direito a rendimento. Não é ativo financeiro nem valor mobiliário.
> - **Marketplace de dados com repasse de receita** (função `purchaseData`, divisão 85%/15%). A PreVita não vende dados de saúde e não remunera titulares por dados.
> - **Metadados de registro na cadeia** (CID e tipo de registro vinculados à carteira do paciente). Na arquitetura atual, nenhum dado pessoal ou clínico vai para a blockchain: só raízes de Merkle de hashes com chave e eventos de consentimento com identificador pseudonimizado, ancorados no Hedera Consensus Service. O conteúdo clínico fica cifrado na instituição que tem a guarda legal, e a eliminação é feita fora da cadeia, com destruição da chave.
>
> O código roda apenas no Hedera Testnet, com dados sintéticos. Nenhum dado real de paciente foi usado. A arquitetura de referência atual está em desenvolvimento e descrita em [previtasaude.com.br/prontuario/cvm-249](https://previtasaude.com.br/prontuario/cvm-249) e [previtasaude.com.br/prontuario/tokenizado](https://previtasaude.com.br/prontuario/tokenizado). Contato: contato@previtasaude.com.br.

---

## Conteúdo original do hackathon (março de 2026, mantido como histórico)

### PreVita — Patient-Owned Tokenized EHR on Hedera (hackathon, mar/2026)

> **Hedera Hello Future Apex Hackathon 2026 — Open Track**

PreVita is the first platform that tokenizes Electronic Health Records (EHR) as NFTs on Hedera, giving patients full ownership and granular consent control over their medical data.

![Hedera](https://img.shields.io/badge/Hedera-Testnet-00A86B?style=flat-square&logo=hedera)
![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat-square&logo=solidity)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## 📋 Table of Contents

- [Problem](#-problem)
- [Solution](#-solution)
- [Architecture](#-architecture)
- [Hedera Integration](#-hedera-integration)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Smart Contract](#-smart-contract)
- [Demo](#-demo)
- [Roadmap](#-roadmap)
- [Team](#-team)

---

## 🔴 Problem

Medical records are fragmented across hospitals, clinics, insurance operators, and labs:

- **$200B+ wasted annually** on redundant medical exams worldwide
- **Up to 70% claim denials** in health insurance due to missing records
- **Months-long delays** for researchers to access anonymized health data
- **Zero patient control** — patients don't own or monetize their data
- Strict **LGPD (Brazil) / GDPR (EU)** requirements make data sharing complex

## 🟢 Solution

PreVita transforms each medical record into an **NFT on Hedera**, with smart contract-based consent and an immutable audit trail:

1. **Patients** own their records as NFTs and grant/revoke granular access
2. **Doctors** access records only with active, time-limited consent
3. **Researchers** purchase anonymized datasets from a marketplace
4. **Every action** is logged immutably on HCS for LGPD/GDPR compliance

Revenue from data marketplace sales is **automatically split**: 85% to the patient, 15% platform fee.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                        │
│        HashConnect Wallet · Role-based Dashboard         │
└─────────────┬───────────────────────────┬───────────────┘
              │                           │
              ▼                           ▼
┌─────────────────────┐   ┌──────────────────────────────┐
│   PreVitaConsent.sol │   │       HCS Audit Service       │
│   (Hedera EVM)       │   │   Event → HCS Topic Logger   │
│                      │   │                              │
│  • mintEHR()         │──▶│  • EHR_MINTED                │
│  • grantConsent()    │   │  • CONSENT_GRANTED           │
│  • revokeConsent()   │   │  • CONSENT_REVOKED           │
│  • purchaseData()    │   │  • DATA_PURCHASED            │
│  • hasAccess()       │   │  • RECORD_ACCESSED           │
└─────────┬───────────┘   └──────────────────────────────┘
          │
          ▼
┌─────────────────────┐   ┌──────────────────────────────┐
│    HTS (NFTs)        │   │    IPFS / Pinata             │
│  Token: PVEHR        │   │  Encrypted EHR data          │
│  1 NFT = 1 Record    │   │  CID stored on-chain         │
└─────────────────────┘   └──────────────────────────────┘
```

---

## ⚡ Hedera Integration

PreVita uses **3 core Hedera services** in a deeply integrated architecture:

| Service | Usage | Why Hedera |
|---------|-------|------------|
| **HTS** (Hedera Token Service) | Mint EHR records as NFTs | Low-cost NFT minting ($0.01 vs $5+ on Ethereum), instant finality |
| **Smart Contracts** (EVM) | Consent management, marketplace, revenue split | EVM-compatible with sub-second execution |
| **HCS** (Hedera Consensus Service) | Immutable audit trail of all access events | Tamper-proof chronological logs for LGPD/GDPR compliance |

### Hedera Impact Metrics

- Each **patient** = 1 new Hedera account
- Each **EHR mint** = 1 HTS transaction + 1 HCS message
- Each **consent change** = 1 smart contract call + 1 HCS message
- Each **data purchase** = 1 smart contract call + 1 HBAR transfer + 1 HCS message
- **Projected Year 1**: 10,000 patients → 10,000 accounts, ~500,000 transactions

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Solidity 0.8.20, HTS Precompile (0x167) |
| Blockchain | Hedera Hashgraph (Testnet) |
| Deployment | Hardhat + Hashio JSON-RPC relay |
| Backend | Node.js, @hashgraph/sdk, ethers.js |
| Frontend | React, HashConnect wallet |
| Storage | IPFS (Pinata) for encrypted EHR data |
| Audit | HCS Topic with event-driven logging |

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- Hedera Testnet account ([portal.hedera.com](https://portal.hedera.com))
- MetaMask or HashPack wallet

### Installation

```bash
# Clone the repository
git clone https://github.com/your-team/previta-mvp.git
cd previta-mvp

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Hedera testnet credentials
```

### Deploy to Hedera Testnet

```bash
# Compile contracts
npm run compile

# Deploy contract + create HCS topic + initialize NFT collection
npm run deploy:testnet
```

This will:
1. Deploy `PreVitaConsent.sol` to Hedera Testnet via Hashio
2. Create an HCS topic for the audit trail
3. Initialize the PVEHR NFT collection on HTS
4. Output all addresses to `deployment.json`

### Start Audit Service

```bash
# In a separate terminal — bridges contract events to HCS
npm run audit:start
```

### Run Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 📜 Smart Contract

### Key Functions

```solidity
// Patient mints a new EHR record as NFT
function mintEHR(string ipfsCid, string metadataHash, string recordType) 
    → returns (uint256 recordId)

// Patient grants time-limited, scoped access to a record
function grantConsent(uint256 recordId, address grantee, uint256 expiresAt, string scope) 
    → returns (uint256 consentId)

// Patient revokes a previously granted consent
function revokeConsent(uint256 consentId)

// Patient lists anonymized data on marketplace
function listOnMarketplace(uint256 recordId, uint256 priceInTinybar, string dataScope) 
    → returns (uint256 listingId)

// Researcher purchases anonymized data (auto-splits payment 85/15)
function purchaseData(uint256 listingId) payable

// Check if an address has active access to a record
function hasAccess(address grantee, uint256 recordId) view → returns (bool)
```

### Consent Scopes

| Scope | Description | Use Case |
|-------|-------------|----------|
| `full` | Complete record access | Primary care physician |
| `partial` | Last 6 months only | Insurance operator |
| `anonymized` | De-identified data | Research institution |

### Contract Address (Testnet)

```
Contract: [deployed address]
HCS Topic: [topic ID]
NFT Token: [token address]
Explorer: https://hashscan.io/testnet/contract/[address]
```

---

## 🎬 Demo

**▶ [Watch Demo Video (YouTube)](https://youtube.com/...)**

### Demo Flow (5 minutes)

1. **Patient connects wallet** → Dashboard shows empty records
2. **Mint EHR** → Creates NFT on HTS with encrypted data on IPFS
3. **Grant consent** → Doctor receives time-limited, scoped access via smart contract
4. **Doctor views record** → Access is logged immutably on HCS
5. **Patient revokes** → Doctor immediately loses access
6. **Marketplace** → Patient lists anonymized data, researcher purchases, revenue auto-splits
7. **Audit trail** → All events visible on HCS topic with timestamps

---

## 🗺 Roadmap

### MVP (Hackathon — March 2026)
- [x] Smart contract with consent management
- [x] HTS NFT minting for EHR records
- [x] HCS immutable audit trail
- [x] React frontend with role-based views
- [x] Data marketplace with auto revenue split

### Phase 1 — Validation (Q2 2026)
- [ ] Integration with Brazilian healthcare APIs (TISS/TUSS standards)
- [ ] IPFS encryption with patient-held keys (Lit Protocol)
- [ ] Mobile app (React Native)
- [ ] Pilot with 2-3 clinics in Salvador, Brazil

### Phase 2 — Scale (Q3-Q4 2026)
- [ ] AI-powered predictive scheduling for hospitals
- [ ] Cross-border data sharing (Brazil ↔ Spain/EU)
- [ ] Advanced anonymization engine for research datasets
- [ ] SaaS billing for insurance operators

### Phase 3 — Expansion (2027)
- [ ] EU market entry via Spain (GDPR alignment)
- [ ] Government health system integration
- [ ] DAO governance for platform decisions

---

## 👥 Team

| Name | Role | Background |
|------|------|-----------|
| [Name] | Lead Developer | [Background] |
| [Name] | Smart Contract Engineer | [Background] |
| [Name] | Product / Healthcare | [Background] |
| [Name] | Frontend Developer | [Background] |

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🔗 Links

- **Live Demo**: [demo-url]
- **Demo Video**: [youtube-url]
- **Pitch Deck**: [google-drive-link]
- **HashScan Contract**: [hashscan-url]
- **HCS Audit Topic**: [hashscan-topic-url]

---

<p align="center">
  <b>PreVita</b> — Transforming health data from a liability into a patient-owned asset.<br/>
  Built with ❤️ on Hedera Hashgraph for the Hello Future Apex Hackathon 2026.
</p>
