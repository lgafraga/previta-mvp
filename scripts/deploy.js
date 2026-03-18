/**
 * PreVita MVP — Deploy script for Hedera Testnet
 * 
 * Deploys:
 * 1. PreVitaConsent smart contract (EVM via Hashio JSON-RPC)
 * 2. Creates HCS audit topic for immutable event logging
 * 3. Initializes HTS NFT collection
 * 
 * Usage:
 *   npx hardhat run scripts/deploy.js --network hederaTestnet
 */

const hre = require("hardhat");
const {
  Client,
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
  AccountId,
  PrivateKey,
} = require("@hashgraph/sdk");

async function main() {
  console.log("\n🏥 PreVita MVP — Deploying to Hedera Testnet\n");

  // ── 1. Deploy Smart Contract ──────────────────────────────────────────
  console.log("📄 Deploying PreVitaConsent contract...");
  
  const PreVitaConsent = await hre.ethers.getContractFactory("PreVitaConsent");
  const contract = await PreVitaConsent.deploy();
  await contract.waitForDeployment();
  
  const contractAddress = await contract.getAddress();
  console.log(`   ✅ Contract deployed at: ${contractAddress}`);

  // ── 2. Create HCS Audit Topic ─────────────────────────────────────────
  console.log("\n📋 Creating HCS audit topic...");
  
  const operatorId = AccountId.fromString(process.env.HEDERA_ACCOUNT_ID);
  const operatorKey = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);
  
  const client = Client.forTestnet().setOperator(operatorId, operatorKey);
  
  const topicTx = await new TopicCreateTransaction()
    .setTopicMemo("PreVita Audit Trail — EHR consent and access logs")
    .setSubmitKey(operatorKey.publicKey)
    .execute(client);
  
  const topicReceipt = await topicTx.getReceipt(client);
  const topicId = topicReceipt.topicId;
  console.log(`   ✅ HCS Topic created: ${topicId}`);

  // ── 3. Submit initial audit message ───────────────────────────────────
  console.log("\n📝 Submitting deployment audit log...");
  
  const auditMessage = JSON.stringify({
    action: "SYSTEM_DEPLOYED",
    contract: contractAddress,
    topicId: topicId.toString(),
    timestamp: new Date().toISOString(),
    version: "0.1.0-mvp",
    network: "hedera-testnet",
  });
  
  const msgTx = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(auditMessage)
    .execute(client);
  
  await msgTx.getReceipt(client);
  console.log("   ✅ Deployment audit logged to HCS");

  // ── 4. Initialize NFT Collection ──────────────────────────────────────
  console.log("\n🎨 Initializing HTS NFT collection...");
  
  try {
    const initTx = await contract.initializeNFTCollection({
      value: hre.ethers.parseEther("20"), // ~20 HBAR for token creation
      gasLimit: 1_000_000,
    });
    await initTx.wait();
    
    const nftAddress = await contract.nftTokenAddress();
    console.log(`   ✅ NFT Collection created at: ${nftAddress}`);
  } catch (err) {
    console.log(`   ⚠️  NFT init skipped (may need more HBAR): ${err.message}`);
  }

  // ── 5. Output Summary ─────────────────────────────────────────────────
  const summary = {
    network: "Hedera Testnet",
    contractAddress,
    hcsTopicId: topicId.toString(),
    nftTokenAddress: await contract.nftTokenAddress().catch(() => "pending"),
    explorerUrl: `https://hashscan.io/testnet/contract/${contractAddress}`,
    topicUrl: `https://hashscan.io/testnet/topic/${topicId}`,
  };

  console.log("\n" + "═".repeat(60));
  console.log("  🏥 PreVita MVP — Deployment Complete");
  console.log("═".repeat(60));
  console.log(JSON.stringify(summary, null, 2));
  console.log("═".repeat(60) + "\n");

  // Save deployment info
  const fs = require("fs");
  fs.writeFileSync(
    "deployment.json",
    JSON.stringify(summary, null, 2)
  );
  console.log("📁 Saved to deployment.json\n");
  
  client.close();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
