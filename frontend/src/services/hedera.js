/**
 * ════════════════════════════════════════════════════════════════════
 *  PreVita — Hedera Integration Service
 * ════════════════════════════════════════════════════════════════════
 * 
 *  Este arquivo substitui os mocks do frontend por chamadas reais
 *  ao smart contract na Hedera Testnet via ethers.js + Hashio RPC.
 * 
 *  COMO USAR:
 *  1. Copie este arquivo para frontend/src/services/hedera.js
 *  2. Atualize as constantes CONTRACT_ADDRESS e HCS_TOPIC_ID
 *     com os valores do seu deployment.json
 *  3. Importe no componente React (ver instruções no final do arquivo)
 * 
 * ════════════════════════════════════════════════════════════════════
 */

import { ethers } from "ethers";

// ─── Configuração ───────────────────────────────────────────────────────────
// Estes valores são preenchidos automaticamente pelo deploy.
// Se estiver usando o .env do Vite, use import.meta.env.VITE_XXX
const CONFIG = {
  // Preencha com o endereço retornado pelo deploy:
  CONTRACT_ADDRESS: import.meta.env.VITE_CONTRACT_ADDRESS || "0x_SEU_CONTRATO_AQUI",
  
  // Preencha com o topic ID retornado pelo deploy:
  HCS_TOPIC_ID: import.meta.env.VITE_HCS_TOPIC_ID || "0.0.XXXXXXX",

  // Hashio JSON-RPC Relay (testnet) - NÃO precisa alterar
  RPC_URL: "https://testnet.hashio.io/api",
  
  // Chain ID da Hedera Testnet
  CHAIN_ID: 296,

  // Mirror Node REST API (para ler mensagens HCS)
  MIRROR_URL: "https://testnet.mirrornode.hedera.com",
};

// ─── ABI do Smart Contract (apenas as funções que usamos) ───────────────────
const CONTRACT_ABI = [
  // Mint
  "function mintEHR(string ipfsCid, string metadataHash, string recordType) returns (uint256)",
  
  // Consent
  "function grantConsent(uint256 recordId, address grantee, uint256 expiresAt, string scope) returns (uint256)",
  "function revokeConsent(uint256 consentId)",
  "function hasAccess(address grantee, uint256 recordId) view returns (bool)",
  
  // Marketplace
  "function listOnMarketplace(uint256 recordId, uint256 priceInTinybar, string dataScope) returns (uint256)",
  "function purchaseData(uint256 listingId) payable",
  
  // View functions
  "function records(uint256) view returns (uint256 id, address patient, string ipfsCid, string metadataHash, string recordType, uint256 createdAt, bool isActive)",
  "function consents(uint256) view returns (address grantee, uint256 recordId, uint256 grantedAt, uint256 expiresAt, string scope, bool isActive)",
  "function listings(uint256) view returns (uint256 id, uint256 recordId, address patient, uint256 priceInTinybar, string dataScope, bool isActive, uint256 purchaseCount)",
  "function getPatientRecordIds(address patient) view returns (uint256[])",
  "function getRecordConsentIds(uint256 recordId) view returns (uint256[])",
  "function getGranteeConsentIds(address grantee) view returns (uint256[])",
  "function getActiveListingIds() view returns (uint256[])",
  "function getStats() view returns (uint256, uint256, uint256, uint256, uint256)",
  
  // Events
  "event EHRMinted(uint256 indexed recordId, address indexed patient, string recordType, string ipfsCid, uint256 timestamp)",
  "event ConsentGranted(uint256 indexed consentId, uint256 indexed recordId, address indexed grantee, string scope, uint256 expiresAt, uint256 timestamp)",
  "event ConsentRevoked(uint256 indexed consentId, uint256 indexed recordId, address indexed grantee, uint256 timestamp)",
  "event DataPurchased(uint256 indexed listingId, address indexed buyer, address indexed patient, uint256 price, uint256 timestamp)",
];


// ═══════════════════════════════════════════════════════════════════════════
//  CLASSE PRINCIPAL — HederaService
// ═══════════════════════════════════════════════════════════════════════════

class HederaService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.readContract = null;
    this.account = null;
  }

  // ── 1. Conectar carteira (MetaMask) ──────────────────────────────────
  async connect() {
    // Verifica se MetaMask está instalada
    if (!window.ethereum) {
      throw new Error(
        "MetaMask não encontrada. Instale em https://metamask.io"
      );
    }

    // Pede permissão ao usuário
    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });
    this.account = accounts[0];

    // Verifica se está na rede Hedera Testnet
    const chainId = await window.ethereum.request({ method: "eth_chainId" });
    if (parseInt(chainId, 16) !== CONFIG.CHAIN_ID) {
      // Tenta adicionar/trocar para Hedera Testnet automaticamente
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x128" }], // 296 em hex
        });
      } catch (switchError) {
        // Se a rede não existe no MetaMask, adiciona
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: "0x128",
              chainName: "Hedera Testnet",
              nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
              rpcUrls: [CONFIG.RPC_URL],
              blockExplorerUrls: ["https://hashscan.io/testnet"],
            }],
          });
        } else {
          throw switchError;
        }
      }
    }

    // Cria provider e signer
    this.provider = new ethers.BrowserProvider(window.ethereum);
    this.signer = await this.provider.getSigner();

    // Conecta ao contrato (leitura + escrita)
    this.contract = new ethers.Contract(
      CONFIG.CONTRACT_ADDRESS,
      CONTRACT_ABI,
      this.signer
    );

    // Contrato read-only (não precisa de wallet conectada)
    this.readContract = new ethers.Contract(
      CONFIG.CONTRACT_ADDRESS,
      CONTRACT_ABI,
      new ethers.JsonRpcProvider(CONFIG.RPC_URL)
    );

    console.log(`✅ Conectado: ${this.account}`);
    return this.account;
  }

  // ── 2. Mint de EHR (Paciente) ────────────────────────────────────────
  async mintEHR(ipfsCid, metadataHash, recordType) {
    this._requireSigner();
    
    console.log(`🏥 Mintando EHR: ${recordType}...`);
    
    const tx = await this.contract.mintEHR(
      ipfsCid,
      metadataHash,
      recordType,
      { gasLimit: 500_000 }
    );
    
    console.log(`📤 Tx enviada: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`✅ Confirmada no bloco ${receipt.blockNumber}`);

    // Extrai o recordId do evento
    const event = receipt.logs.find(
      (log) => {
        try {
          return this.contract.interface.parseLog(log)?.name === "EHRMinted";
        } catch { return false; }
      }
    );
    
    const parsed = this.contract.interface.parseLog(event);
    const recordId = parsed.args[0]; // recordId

    return {
      recordId: Number(recordId),
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
      hashscanUrl: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    };
  }

  // ── 3. Grant Consent (Paciente) ──────────────────────────────────────
  async grantConsent(recordId, granteeAddress, daysValid, scope) {
    this._requireSigner();

    // Calcula expiração (0 = sem expiração)
    const expiresAt = daysValid > 0
      ? Math.floor(Date.now() / 1000) + (daysValid * 86400)
      : 0;

    console.log(`🔓 Concedendo acesso: Record #${recordId} → ${granteeAddress} (${scope})...`);

    const tx = await this.contract.grantConsent(
      recordId,
      granteeAddress,
      expiresAt,
      scope,
      { gasLimit: 300_000 }
    );

    const receipt = await tx.wait();
    
    // Extrai consentId do evento
    const event = receipt.logs.find((log) => {
      try { return this.contract.interface.parseLog(log)?.name === "ConsentGranted"; }
      catch { return false; }
    });
    const parsed = this.contract.interface.parseLog(event);

    return {
      consentId: Number(parsed.args[0]),
      txHash: tx.hash,
      hashscanUrl: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    };
  }

  // ── 4. Revoke Consent (Paciente) ─────────────────────────────────────
  async revokeConsent(consentId) {
    this._requireSigner();

    console.log(`🔒 Revogando consentimento #${consentId}...`);

    const tx = await this.contract.revokeConsent(consentId, { gasLimit: 200_000 });
    const receipt = await tx.wait();

    return {
      txHash: tx.hash,
      hashscanUrl: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    };
  }

  // ── 5. Verificar acesso (Médico) ─────────────────────────────────────
  async checkAccess(granteeAddress, recordId) {
    return await this.readContract.hasAccess(granteeAddress, recordId);
  }

  // ── 6. Listar no Marketplace (Paciente) ──────────────────────────────
  async listOnMarketplace(recordId, priceHbar, dataScope) {
    this._requireSigner();
    
    const priceWei = ethers.parseEther(priceHbar.toString());
    
    console.log(`🏪 Listando Record #${recordId} por ${priceHbar} HBAR...`);
    
    const tx = await this.contract.listOnMarketplace(
      recordId, priceWei, dataScope, { gasLimit: 300_000 }
    );
    const receipt = await tx.wait();
    
    return {
      txHash: tx.hash,
      hashscanUrl: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    };
  }

  // ── 7. Comprar dados (Pesquisador) ───────────────────────────────────
  async purchaseData(listingId, priceHbar) {
    this._requireSigner();
    
    const priceWei = ethers.parseEther(priceHbar.toString());
    
    console.log(`💰 Comprando listing #${listingId} por ${priceHbar} HBAR...`);
    
    const tx = await this.contract.purchaseData(listingId, {
      value: priceWei,
      gasLimit: 400_000,
    });
    const receipt = await tx.wait();
    
    return {
      txHash: tx.hash,
      hashscanUrl: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    };
  }

  // ── 8. Ler registros do paciente ─────────────────────────────────────
  async getPatientRecords(patientAddress) {
    const addr = patientAddress || this.account;
    const ids = await this.readContract.getPatientRecordIds(addr);
    
    const records = [];
    for (const id of ids) {
      const rec = await this.readContract.records(id);
      records.push({
        id: Number(rec.id),
        patient: rec.patient,
        ipfsCid: rec.ipfsCid,
        metadataHash: rec.metadataHash,
        recordType: rec.recordType,
        createdAt: new Date(Number(rec.createdAt) * 1000),
        isActive: rec.isActive,
      });
    }
    return records;
  }

  // ── 9. Ler consentimentos de um registro ─────────────────────────────
  async getRecordConsents(recordId) {
    const ids = await this.readContract.getRecordConsentIds(recordId);
    
    const consents = [];
    for (const id of ids) {
      const c = await this.readContract.consents(id);
      consents.push({
        id: Number(id),
        grantee: c.grantee,
        recordId: Number(c.recordId),
        grantedAt: new Date(Number(c.grantedAt) * 1000),
        expiresAt: Number(c.expiresAt) === 0 
          ? null 
          : new Date(Number(c.expiresAt) * 1000),
        scope: c.scope,
        isActive: c.isActive,
      });
    }
    return consents;
  }

  // ── 10. Ler estatísticas da plataforma ───────────────────────────────
  async getStats() {
    const [records, granted, revoked, purchases, revenue] = 
      await this.readContract.getStats();
    
    return {
      totalRecords: Number(records),
      totalConsentsGranted: Number(granted),
      totalConsentsRevoked: Number(revoked),
      totalPurchases: Number(purchases),
      totalRevenue: ethers.formatEther(revenue),
    };
  }

  // ── 11. Ler mensagens HCS (Audit Trail) via Mirror Node ─────────────
  async getAuditTrail(limit = 50) {
    const topicId = CONFIG.HCS_TOPIC_ID;
    const url = `${CONFIG.MIRROR_URL}/api/v1/topics/${topicId}/messages?limit=${limit}&order=desc`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      return (data.messages || []).map((msg) => {
        const decoded = atob(msg.message); // Base64 → string
        let parsed;
        try { parsed = JSON.parse(decoded); } 
        catch { parsed = { raw: decoded }; }
        
        return {
          sequenceNumber: msg.sequence_number,
          timestamp: msg.consensus_timestamp,
          content: parsed,
          topicId: msg.topic_id,
        };
      });
    } catch (err) {
      console.error("Erro ao ler HCS:", err);
      return [];
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────
  _requireSigner() {
    if (!this.signer) {
      throw new Error("Carteira não conectada. Chame connect() primeiro.");
    }
  }

  getAccount() {
    return this.account;
  }

  getContractAddress() {
    return CONFIG.CONTRACT_ADDRESS;
  }

  getTopicId() {
    return CONFIG.HCS_TOPIC_ID;
  }

  getHashscanContractUrl() {
    return `https://hashscan.io/testnet/contract/${CONFIG.CONTRACT_ADDRESS}`;
  }

  getHashscanTopicUrl() {
    return `https://hashscan.io/testnet/topic/${CONFIG.HCS_TOPIC_ID}`;
  }
}


// ═══════════════════════════════════════════════════════════════════════════
//  SINGLETON EXPORT
// ═══════════════════════════════════════════════════════════════════════════

export const hedera = new HederaService();
export default hedera;


// ═══════════════════════════════════════════════════════════════════════════
//  COMO INTEGRAR NO REACT
// ═══════════════════════════════════════════════════════════════════════════
//
//  1. Instale ethers no frontend:
//       cd frontend && npm install ethers
//
//  2. Importe no componente:
//       import { hedera } from "./services/hedera";
//
//  3. Conecte a carteira:
//       const handleConnect = async () => {
//         const account = await hedera.connect();
//         setWallet(account);
//       };
//
//  4. Substitua as chamadas mock por chamadas reais:
//
//     // ANTES (mock):
//     const handleMint = async () => {
//       await sleep(1500);
//       // ... cria registro fake
//     };
//
//     // DEPOIS (real):
//     const handleMint = async () => {
//       const result = await hedera.mintEHR(
//         "QmXyz123...",           // IPFS CID (pode ser mock por enquanto)
//         "sha256:abc123...",       // hash dos dados
//         "lab_result"             // tipo do registro
//       );
//       console.log("NFT mintado!", result.hashscanUrl);
//       // Recarrega registros do contrato:
//       const records = await hedera.getPatientRecords();
//       setRecords(records);
//     };
//
//     // CONSENT:
//     const handleGrant = async (recordId) => {
//       const result = await hedera.grantConsent(
//         recordId,
//         "0x2cD1...8bA9",    // endereço do médico
//         30,                   // 30 dias
//         "full"               // scope
//       );
//       console.log("Acesso concedido!", result.hashscanUrl);
//     };
//
//     // REVOKE:
//     const handleRevoke = async (consentId) => {
//       const result = await hedera.revokeConsent(consentId);
//       console.log("Acesso revogado!", result.hashscanUrl);
//     };
//
//     // AUDIT TRAIL (lê do Mirror Node):
//     const loadAudit = async () => {
//       const trail = await hedera.getAuditTrail();
//       setAuditLogs(trail);
//     };
//
// ═══════════════════════════════════════════════════════════════════════════
