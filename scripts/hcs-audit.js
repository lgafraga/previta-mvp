/**
 * PreVita HCS Audit Service
 * 
 * Listens to PreVitaConsent contract events and logs them
 * immutably to a Hedera Consensus Service (HCS) topic.
 * 
 * This creates a tamper-proof, chronologically-ordered audit trail
 * of all EHR access and consent changes — a key LGPD/GDPR requirement.
 * 
 * Usage:
 *   node scripts/hcs-audit.js
 */

const { ethers } = require("ethers");
const {
  Client,
  TopicMessageSubmitTransaction,
  TopicId,
  AccountId,
  PrivateKey,
} = require("@hashgraph/sdk");
const deployment = require("../deployment.json");

// ABI for events we want to capture
const EVENT_ABI = [
  "event EHRMinted(uint256 indexed recordId, address indexed patient, string recordType, string ipfsCid, uint256 timestamp)",
  "event ConsentGranted(uint256 indexed consentId, uint256 indexed recordId, address indexed grantee, string scope, uint256 expiresAt, uint256 timestamp)",
  "event ConsentRevoked(uint256 indexed consentId, uint256 indexed recordId, address indexed grantee, uint256 timestamp)",
  "event DataListed(uint256 indexed listingId, uint256 indexed recordId, address indexed patient, uint256 priceInTinybar, string dataScope, uint256 timestamp)",
  "event DataPurchased(uint256 indexed listingId, address indexed buyer, address indexed patient, uint256 price, uint256 timestamp)",
];

async function main() {
  console.log("🔍 PreVita HCS Audit Service starting...\n");

  // Setup Hedera client for HCS
  const operatorId = AccountId.fromString(process.env.HEDERA_ACCOUNT_ID);
  const operatorKey = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);
  const hederaClient = Client.forTestnet().setOperator(operatorId, operatorKey);
  const topicId = TopicId.fromString(deployment.hcsTopicId);

  // Setup EVM provider for contract events
  const provider = new ethers.JsonRpcProvider("https://testnet.hashio.io/api");
  const contract = new ethers.Contract(deployment.contractAddress, EVENT_ABI, provider);

  // Log helper
  async function logToHCS(eventName, data) {
    const message = JSON.stringify({
      event: eventName,
      data,
      source: deployment.contractAddress,
      loggedAt: new Date().toISOString(),
    });

    try {
      const tx = await new TopicMessageSubmitTransaction()
        .setTopicId(topicId)
        .setMessage(message)
        .execute(hederaClient);
      
      const receipt = await tx.getReceipt(hederaClient);
      console.log(`  ✅ HCS logged: ${eventName} (seq: ${receipt.topicSequenceNumber})`);
    } catch (err) {
      console.error(`  ❌ HCS log failed: ${err.message}`);
    }
  }

  // Listen to all events
  contract.on("EHRMinted", async (recordId, patient, recordType, ipfsCid, timestamp) => {
    console.log(`\n📋 EHR Minted — Record #${recordId} by ${patient}`);
    await logToHCS("EHR_MINTED", {
      recordId: recordId.toString(),
      patient,
      recordType,
      ipfsCid,
      timestamp: timestamp.toString(),
    });
  });

  contract.on("ConsentGranted", async (consentId, recordId, grantee, scope, expiresAt, timestamp) => {
    console.log(`\n🔓 Consent Granted — Record #${recordId} → ${grantee} (${scope})`);
    await logToHCS("CONSENT_GRANTED", {
      consentId: consentId.toString(),
      recordId: recordId.toString(),
      grantee,
      scope,
      expiresAt: expiresAt.toString(),
      timestamp: timestamp.toString(),
    });
  });

  contract.on("ConsentRevoked", async (consentId, recordId, grantee, timestamp) => {
    console.log(`\n🔒 Consent Revoked — Record #${recordId} ✕ ${grantee}`);
    await logToHCS("CONSENT_REVOKED", {
      consentId: consentId.toString(),
      recordId: recordId.toString(),
      grantee,
      timestamp: timestamp.toString(),
    });
  });

  contract.on("DataListed", async (listingId, recordId, patient, price, dataScope, timestamp) => {
    console.log(`\n🏪 Data Listed — Record #${recordId} at ${ethers.formatEther(price)} HBAR`);
    await logToHCS("DATA_LISTED", {
      listingId: listingId.toString(),
      recordId: recordId.toString(),
      patient,
      priceHbar: ethers.formatEther(price),
      dataScope,
      timestamp: timestamp.toString(),
    });
  });

  contract.on("DataPurchased", async (listingId, buyer, patient, price, timestamp) => {
    console.log(`\n💰 Data Purchased — Listing #${listingId} by ${buyer}`);
    await logToHCS("DATA_PURCHASED", {
      listingId: listingId.toString(),
      buyer,
      patient,
      priceHbar: ethers.formatEther(price),
      timestamp: timestamp.toString(),
    });
  });

  console.log(`📡 Listening to events on ${deployment.contractAddress}`);
  console.log(`📋 Logging to HCS topic ${deployment.hcsTopicId}`);
  console.log(`🔗 View audit trail: ${deployment.topicUrl}\n`);
}

main().catch(console.error);
