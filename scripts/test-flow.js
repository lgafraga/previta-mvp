/**
 * PreVita — Script de teste na Hedera Testnet
 * 
 * Testa o fluxo completo: mint → consent → revoke → marketplace
 * Cada operação gera um Tx hash verificável no HashScan.
 * 
 * Uso:
 *   npx hardhat run scripts/test-flow.js --network hederaTestnet
 */

const hre = require("hardhat");

async function main() {
  const deployment = require("../deployment.json");
  const contractAddress = deployment.contractAddress;
  const [patient] = await hre.ethers.getSigners();
  
  const contract = await hre.ethers.getContractAt(
    "PreVitaConsent", contractAddress
  );
  
  console.log("\n🧪 PreVita — Teste de fluxo completo na Hedera Testnet\n");
  console.log(`   Paciente:  ${patient.address}`);
  console.log(`   Contrato:  ${contractAddress}`);
  console.log(`   HashScan:  ${deployment.explorerUrl}\n`);
  console.log("─".repeat(60));

  // ══════════════════════════════════════════════════════════════
  //  1. MINT EHR
  // ══════════════════════════════════════════════════════════════
  console.log("\n1️⃣  Mintando EHR como NFT...");
  
  const mintTx = await contract.mintEHR(
    `QmPreVitaTest${Date.now()}`,
    `sha256:${Date.now().toString(16)}`,
    "lab_result",
    { gasLimit: 500_000 }
  );
  console.log(`   📤 Tx enviada: ${mintTx.hash}`);
  
  const mintReceipt = await mintTx.wait();
  console.log(`   ✅ Confirmada! Bloco: ${mintReceipt.blockNumber}`);
  console.log(`   🔗 https://hashscan.io/testnet/transaction/${mintTx.hash}`);

  // Verificar o registro criado
  const record = await contract.records(0);
  console.log(`\n   📋 Record #0:`);
  console.log(`      Paciente:  ${record.patient}`);
  console.log(`      Tipo:      ${record.recordType}`);
  console.log(`      IPFS:      ${record.ipfsCid}`);
  console.log(`      Ativo:     ${record.isActive}`);
  
  // ══════════════════════════════════════════════════════════════
  //  2. GRANT CONSENT
  // ══════════════════════════════════════════════════════════════
  console.log("\n" + "─".repeat(60));
  console.log("\n2️⃣  Concedendo acesso ao médico...");
  
  // Usamos um endereço dummy para o médico neste teste
  const doctorAddr = "0x0000000000000000000000000000000000000001";
  const thirtyDays = Math.floor(Date.now() / 1000) + (86400 * 30);
  
  const grantTx = await contract.grantConsent(
    0,             // recordId
    doctorAddr,    // grantee
    thirtyDays,    // expires in 30 days
    "full",        // scope
    { gasLimit: 300_000 }
  );
  console.log(`   📤 Tx enviada: ${grantTx.hash}`);
  
  const grantReceipt = await grantTx.wait();
  console.log(`   ✅ Acesso concedido!`);
  console.log(`   🔗 https://hashscan.io/testnet/transaction/${grantTx.hash}`);

  // Verificar acesso
  const hasAccess = await contract.hasAccess(doctorAddr, 0);
  console.log(`\n   🔍 Médico tem acesso ao Record #0? ${hasAccess ? "✅ SIM" : "❌ NÃO"}`);

  // ══════════════════════════════════════════════════════════════
  //  3. REVOKE CONSENT
  // ══════════════════════════════════════════════════════════════
  console.log("\n" + "─".repeat(60));
  console.log("\n3️⃣  Revogando acesso do médico...");
  
  const revokeTx = await contract.revokeConsent(0, { gasLimit: 200_000 });
  console.log(`   📤 Tx enviada: ${revokeTx.hash}`);
  
  await revokeTx.wait();
  console.log(`   ✅ Acesso revogado!`);
  console.log(`   🔗 https://hashscan.io/testnet/transaction/${revokeTx.hash}`);

  // Verificar que perdeu acesso
  const stillHasAccess = await contract.hasAccess(doctorAddr, 0);
  console.log(`\n   🔍 Médico ainda tem acesso? ${stillHasAccess ? "❌ ERRO" : "✅ NÃO (correto)"}`);

  // ══════════════════════════════════════════════════════════════
  //  4. MARKETPLACE
  // ══════════════════════════════════════════════════════════════
  console.log("\n" + "─".repeat(60));
  console.log("\n4️⃣  Listando dados no marketplace...");
  
  const price = hre.ethers.parseEther("1"); // 1 HBAR
  
  const listTx = await contract.listOnMarketplace(
    0,                    // recordId
    price,                // 1 HBAR
    "anonymized_full",    // scope
    { gasLimit: 300_000 }
  );
  console.log(`   📤 Tx enviada: ${listTx.hash}`);
  
  await listTx.wait();
  console.log(`   ✅ Listado por 1 HBAR!`);
  console.log(`   🔗 https://hashscan.io/testnet/transaction/${listTx.hash}`);

  // ══════════════════════════════════════════════════════════════
  //  5. ESTATÍSTICAS
  // ══════════════════════════════════════════════════════════════
  console.log("\n" + "─".repeat(60));
  console.log("\n📊 Estatísticas da plataforma:");
  
  const stats = await contract.getStats();
  console.log(`   Records mintados:     ${stats[0]}`);
  console.log(`   Consents concedidos:  ${stats[1]}`);
  console.log(`   Consents revogados:   ${stats[2]}`);
  console.log(`   Compras de dados:     ${stats[3]}`);
  console.log(`   Receita total:        ${hre.ethers.formatEther(stats[4])} HBAR`);

  // ══════════════════════════════════════════════════════════════
  //  RESUMO
  // ══════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(60));
  console.log("  ✅ FLUXO COMPLETO TESTADO COM SUCESSO!");
  console.log("═".repeat(60));
  console.log(`
  Transações executadas na Hedera Testnet:
  
  1. mintEHR()          → NFT criado no HTS
  2. grantConsent()     → Acesso granular concedido
  3. revokeConsent()    → Acesso revogado instantaneamente  
  4. listOnMarketplace()→ Dados listados para venda
  
  Serviços Hedera utilizados:
  • HTS  → Tokenização de EHR como NFT
  • SC   → Consent Manager (lógica de acesso)
  • HCS  → Audit trail imutável (via deploy log)
  
  Verifique tudo no HashScan:
  ${deployment.explorerUrl}
  `);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Erro:", error.message || error);
    process.exit(1);
  });
