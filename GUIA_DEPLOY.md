# 🏥 PreVita MVP — Guia Completo: Do Zero ao Deploy na Hedera Testnet

> **Tempo estimado: 3-4 horas**  
> **Pré-requisito: Node.js 18+ instalado**

---

## Índice

1. [Criar conta na Hedera Testnet](#passo-1)
2. [Configurar MetaMask para Hedera](#passo-2)
3. [Preparar o projeto localmente](#passo-3)
4. [Compilar o smart contract](#passo-4)
5. [Deploy na Hedera Testnet](#passo-5)
6. [Testar o contrato via terminal](#passo-6)
7. [Configurar o frontend](#passo-7)
8. [Conectar frontend ao contrato real](#passo-8)
9. [Testar o fluxo completo](#passo-9)
10. [Verificar no HashScan](#passo-10)
11. [Troubleshooting](#troubleshooting)

---

<a id="passo-1"></a>
## Passo 1 — Criar conta na Hedera Testnet (10 min)

A conta testnet é gratuita e vem com 1000 HBAR para testes.

### 1.1 Acessar o Portal

Abra **https://portal.hedera.com** e crie um login (email + algumas perguntas rápidas).

### 1.2 Criar conta ECDSA

Quando o dashboard carregar, sua primeira conta (ED25519) será criada automaticamente.
Clique no botão **"CREATE ECDSA ACCOUNT"** — esta é a conta que funciona com Hardhat e MetaMask.

### 1.3 Anotar as credenciais

Após criar, o portal mostra um box com:

```
Account ID:    0.0.4515XXX
DER Private Key: 302e...
ECDSA Private Key (HEX): 0x3a7b...
EVM Address:   0x7a3B...
```

**Copie e salve em local seguro:**
- **Account ID** → para o Hedera SDK (formato `0.0.XXXXX`)
- **ECDSA Hex Private Key** → para o Hardhat (começa com `0x`)
- **EVM Address** → para o MetaMask (começa com `0x`)

> ⚠️ **IMPORTANTE**: A chave que o Hardhat usa é a **ECDSA Hex Private Key** (começa com `0x`). NÃO é a DER Private Key.

### 1.4 Verificar saldo

Sua conta começa com **1000 HBAR testnet**. O deploy do PreVita consome cerca de 50-100 HBAR. O saldo é recarregado para 1000 HBAR diariamente pelo portal.

---

<a id="passo-2"></a>
## Passo 2 — Configurar MetaMask para Hedera (5 min)

### 2.1 Adicionar rede Hedera Testnet

No MetaMask, clique em **Redes → Adicionar rede manualmente** e preencha:

| Campo | Valor |
|-------|-------|
| Nome da rede | `Hedera Testnet` |
| URL do RPC | `https://testnet.hashio.io/api` |
| ID da cadeia | `296` |
| Símbolo da moeda | `HBAR` |
| URL do explorador | `https://hashscan.io/testnet` |

Clique **Salvar**.

### 2.2 Importar sua conta

1. No MetaMask → ícone de conta → **Importar conta**
2. Selecione **Chave privada**
3. Cole a **ECDSA Hex Private Key** do Passo 1.3
4. Clique **Importar**

Você deve ver um saldo de ~1000 HBAR.

> 💡 **Crie 3 contas extras** (doctor, researcher, operator) no portal para testar o fluxo completo. Repita o Passo 1.2 para cada uma e importe todas no MetaMask.

---

<a id="passo-3"></a>
## Passo 3 — Preparar o projeto localmente (10 min)

### 3.1 Extrair o projeto

```bash
# Se recebeu o .tar.gz:
tar -xzf previta-mvp.tar.gz
cd previta-mvp

# Ou, se clonou do GitHub:
git clone https://github.com/SEU-USER/previta-mvp.git
cd previta-mvp
```

### 3.2 Instalar dependências

```bash
npm install
```

Isso instala: Hardhat, ethers.js, @hashgraph/sdk, e plugins de teste.

### 3.3 Configurar .env

```bash
cp .env.example .env
```

Abra o `.env` e preencha com suas credenciais do Passo 1.3:

```env
# Conta ECDSA do Passo 1.3
HEDERA_ACCOUNT_ID=0.0.4515XXX
HEDERA_PRIVATE_KEY=0x3a7b...sua_chave_ecdsa_hex_aqui

# (os valores abaixo serão preenchidos automaticamente após o deploy)
VITE_CONTRACT_ADDRESS=
VITE_HCS_TOPIC_ID=
VITE_NFT_TOKEN_ADDRESS=
VITE_HEDERA_NETWORK=testnet
```

### 3.4 Verificar estrutura

```bash
ls -la
```

Deve mostrar:
```
contracts/PreVitaConsent.sol    ← Smart contract
scripts/deploy.js               ← Script de deploy
scripts/hcs-audit.js            ← Serviço de auditoria HCS
test/PreVitaConsent.test.js     ← Testes unitários
hardhat.config.js               ← Configuração Hardhat
package.json
.env
```

---

<a id="passo-4"></a>
## Passo 4 — Compilar o smart contract (2 min)

```bash
npx hardhat compile
```

Saída esperada:
```
Compiled 1 Solidity file successfully (evm target: shanghai)
```

Se houver erros de compilação, verifique:
- Node.js >= 18 (`node --version`)
- A versão do Solidity no contrato é `0.8.20`

### 4.1 Rodar testes locais (opcional mas recomendado)

```bash
npx hardhat test
```

Saída esperada:
```
  PreVitaConsent
    EHR Minting
      ✓ should mint a new EHR record
      ✓ should emit EHRMinted event
      ✓ should increment totalRecordsMinted
      ✓ should track patient records
    Consent Management
      ✓ should grant consent to doctor
      ...
    Marketplace
      ✓ should process purchase with 85/15 split
      ✓ should auto-grant consent after purchase
    12 passing (2s)
```

> 💡 Os testes rodam numa blockchain local do Hardhat (sem custo). Eles testam toda a lógica exceto as chamadas ao HTS precompile (que só funciona na Hedera real).

---

<a id="passo-5"></a>
## Passo 5 — Deploy na Hedera Testnet (5 min)

Este é o passo principal. O script faz 3 coisas automaticamente:

1. Deploy do `PreVitaConsent.sol` via Hashio JSON-RPC
2. Criação do **HCS Topic** para audit trail
3. Inicialização da **coleção NFT** no HTS

```bash
npx hardhat run scripts/deploy.js --network hederaTestnet
```

Saída esperada:
```
🏥 PreVita MVP — Deploying to Hedera Testnet

📄 Deploying PreVitaConsent contract...
   ✅ Contract deployed at: 0x1234...abcd

📋 Creating HCS audit topic...
   ✅ HCS Topic created: 0.0.5284719

📝 Submitting deployment audit log...
   ✅ Deployment audit logged to HCS

🎨 Initializing HTS NFT collection...
   ✅ NFT Collection created at: 0x5678...efgh

════════════════════════════════════════════════════
  🏥 PreVita MVP — Deployment Complete
════════════════════════════════════════════════════
{
  "network": "Hedera Testnet",
  "contractAddress": "0x1234...abcd",
  "hcsTopicId": "0.0.5284719",
  "nftTokenAddress": "0x5678...efgh",
  "explorerUrl": "https://hashscan.io/testnet/contract/0x1234...abcd",
  "topicUrl": "https://hashscan.io/testnet/topic/0.0.5284719"
}
════════════════════════════════════════════════════

📁 Saved to deployment.json
```

### 5.1 Atualizar .env com endereços do deploy

Copie os valores do output para o `.env`:

```env
VITE_CONTRACT_ADDRESS=0x1234...abcd
VITE_HCS_TOPIC_ID=0.0.5284719
VITE_NFT_TOKEN_ADDRESS=0x5678...efgh
```

### 5.2 Verificar no HashScan

Abra os links do output no navegador:
- **Contrato**: `https://hashscan.io/testnet/contract/0x1234...abcd`
- **Topic HCS**: `https://hashscan.io/testnet/topic/0.0.5284719`

Você deve ver o contrato criado e a primeira mensagem HCS (deployment log).

---

<a id="passo-6"></a>
## Passo 6 — Testar o contrato via terminal (10 min)

Antes de conectar o frontend, vamos testar diretamente via script.

### 6.1 Criar script de teste interativo

Crie o arquivo `scripts/test-flow.js`:

```javascript
const hre = require("hardhat");

async function main() {
  const contractAddress = require("../deployment.json").contractAddress;
  const [patient] = await hre.ethers.getSigners();
  
  const contract = await hre.ethers.getContractAt(
    "PreVitaConsent", contractAddress
  );
  
  console.log("\\n🧪 Testando fluxo completo na Hedera Testnet\\n");
  console.log(`   Paciente: ${patient.address}`);
  console.log(`   Contrato: ${contractAddress}\\n`);
  
  // 1. Mint EHR
  console.log("1️⃣  Mintando EHR...");
  const mintTx = await contract.mintEHR(
    "QmXyz123TestCid",
    "sha256:abcdef1234567890",
    "lab_result",
    { gasLimit: 500_000 }
  );
  const mintReceipt = await mintTx.wait();
  console.log(`   ✅ EHR mintado! Tx: ${mintTx.hash}`);
  
  // 2. Verificar registro
  const record = await contract.records(0);
  console.log(`   📋 Record #0: type=${record.recordType}, active=${record.isActive}`);
  
  // 3. Grant Consent (para si mesmo seria rejeitado, então usamos address(1))
  console.log("\\n2️⃣  Concedendo acesso...");
  const doctorAddr = "0x0000000000000000000000000000000000000001";
  const grantTx = await contract.grantConsent(
    0,                              // recordId
    doctorAddr,                     // grantee
    Math.floor(Date.now()/1000) + 86400*30,  // 30 dias
    "full",                         // scope
    { gasLimit: 300_000 }
  );
  await grantTx.wait();
  console.log(`   ✅ Acesso concedido! Tx: ${grantTx.hash}`);
  
  // 4. Verificar acesso
  const hasAccess = await contract.hasAccess(doctorAddr, 0);
  console.log(`   🔍 Doctor tem acesso? ${hasAccess}`);
  
  // 5. Revogar
  console.log("\\n3️⃣  Revogando acesso...");
  const revokeTx = await contract.revokeConsent(0, { gasLimit: 200_000 });
  await revokeTx.wait();
  console.log(`   ✅ Acesso revogado! Tx: ${revokeTx.hash}`);
  
  const stillHasAccess = await contract.hasAccess(doctorAddr, 0);
  console.log(`   🔍 Doctor ainda tem acesso? ${stillHasAccess}`);
  
  // 6. Stats
  const stats = await contract.getStats();
  console.log("\\n📊 Estatísticas:");
  console.log(`   Records: ${stats[0]}, Consents: ${stats[1]}, Revokes: ${stats[2]}`);
  
  console.log("\\n✅ Fluxo completo testado com sucesso!\\n");
}

main().catch(console.error);
```

### 6.2 Rodar o teste

```bash
npx hardhat run scripts/test-flow.js --network hederaTestnet
```

Se tudo funcionar, cada operação terá um Tx hash real que você pode verificar no HashScan.

---

<a id="passo-7"></a>
## Passo 7 — Configurar o frontend (10 min)

### 7.1 Criar projeto Vite + React

```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install ethers
```

### 7.2 Copiar arquivos

```bash
# Copiar o serviço de integração Hedera
mkdir -p src/services
cp ../src/services/hedera.js src/services/

# Copiar o componente React do MVP
# (Use o PreVita_MVP.jsx que já criamos como App.jsx)
```

### 7.3 Configurar variáveis de ambiente no Vite

Crie `frontend/.env`:

```env
VITE_CONTRACT_ADDRESS=0x1234...abcd
VITE_HCS_TOPIC_ID=0.0.5284719
VITE_HEDERA_NETWORK=testnet
```

> ⚠️ No Vite, variáveis de ambiente precisam do prefixo `VITE_` para serem acessíveis no browser.

---

<a id="passo-8"></a>
## Passo 8 — Conectar frontend ao contrato real (30 min)

Este é o passo onde substituímos os mocks por chamadas reais.

### 8.1 Estratégia: Mock-first com toggle

Em vez de substituir tudo de uma vez, adicione um toggle que alterna entre mock e real. Isso permite gravar o demo mesmo se houver problemas de rede:

No início do componente principal, adicione:

```jsx
import { hedera } from "./services/hedera";

const USE_REAL_HEDERA = true; // Mude para false para voltar ao mock

// No componente:
const [wallet, setWallet] = useState(null);
const [connecting, setConnecting] = useState(false);

const handleConnect = async () => {
  if (!USE_REAL_HEDERA) {
    setWallet("0x7a3B...F4e2 (mock)");
    return;
  }
  setConnecting(true);
  try {
    const account = await hedera.connect();
    setWallet(account);
  } catch (err) {
    alert("Erro: " + err.message);
  }
  setConnecting(false);
};
```

### 8.2 Substituir o mintEHR

Substitua a função `handleMint` no componente `PatientView`:

```jsx
const handleMint = async () => {
  setMinting(true);
  try {
    if (USE_REAL_HEDERA) {
      // ── CHAMADA REAL ──
      const result = await hedera.mintEHR(
        `QmPreVita${Date.now()}`,           // IPFS CID simulado
        `sha256:${Date.now().toString(16)}`, // hash simulado
        "lab_result"
      );
      
      // Recarrega registros do contrato
      const onChainRecords = await hedera.getPatientRecords();
      setRecords(onChainRecords.map(r => ({
        id: r.id,
        type: r.recordType,
        label: `${r.recordType} #${r.id}`,
        date: r.createdAt.toISOString().split("T")[0],
        ipfs: r.ipfsCid,
        status: r.isActive ? "active" : "inactive",
      })));
      
      addAudit({
        action: "EHR_MINTED",
        actor: hedera.getAccount(),
        recordId: result.recordId,
        detail: `NFT mintado — HashScan: ${result.hashscanUrl}`,
        tx: result.txHash.slice(0, 20) + "...",
      });
      
      toast.fire(`✅ NFT #${result.recordId} mintado na Hedera Testnet!`);
    } else {
      // ── MOCK (código original) ──
      await sleep(1500);
      // ... código mock existente
    }
  } catch (err) {
    toast.fire(`❌ Erro: ${err.message}`);
  }
  setMinting(false);
};
```

### 8.3 Substituir grantConsent e revokeConsent

Mesma lógica — substitua as funções análogas:

```jsx
const handleGrant = async (recId) => {
  try {
    if (USE_REAL_HEDERA) {
      const daysMap = { "30": 30, "90": 90, "365": 365, "0": 0 };
      const result = await hedera.grantConsent(
        recId,
        WALLET_ADDRESSES[grantee], // endereço real do médico/pesquisador
        daysMap[expiry],
        scope
      );
      toast.fire(`🔓 Acesso concedido! Tx: ${result.txHash.slice(0,16)}...`);
      // Recarrega consents...
    } else {
      // mock...
    }
  } catch (err) {
    toast.fire(`❌ ${err.message}`);
  }
};

const handleRevoke = async (consentId) => {
  try {
    if (USE_REAL_HEDERA) {
      const result = await hedera.revokeConsent(consentId);
      toast.fire(`🔒 Revogado! Tx: ${result.txHash.slice(0,16)}...`);
    } else {
      // mock...
    }
  } catch (err) {
    toast.fire(`❌ ${err.message}`);
  }
};
```

### 8.4 Audit Trail via Mirror Node

Substitua os audit logs estáticos por dados reais do HCS:

```jsx
// No componente AuditView, adicione ao montar:
useEffect(() => {
  if (USE_REAL_HEDERA) {
    hedera.getAuditTrail(50).then(setAuditFromHCS);
  }
}, []);
```

---

<a id="passo-9"></a>
## Passo 9 — Testar o fluxo completo (20 min)

### 9.1 Iniciar o frontend

```bash
cd frontend
npm run dev
```

Abra `http://localhost:5173` no navegador com MetaMask.

### 9.2 Roteiro do teste

Siga este roteiro exato — ele será o mesmo do vídeo de demo:

**Aba Paciente (com conta do paciente no MetaMask):**

1. Clique **"Conectar carteira"** → MetaMask pede aprovação
2. Clique **"+ Novo registro"** → MetaMask pede assinatura da transação
3. Aguarde ~5-10 segundos (finalidade da Hedera)
4. O registro aparece como NFT com Tx hash real
5. Clique **"🔓 Conceder acesso"** → selecione Médico, Full, 30 dias → Confirme
6. MetaMask pede assinatura novamente
7. Acesso aparece na lista

**Aba Médico (troque para conta do médico no MetaMask):**

8. O registro do paciente aparece na lista de "acessíveis"
9. Clique **"👁 Acessar"** → dados são exibidos
10. Log registrado no HCS

**Aba Paciente (volte para conta do paciente):**

11. Clique **"Revogar"** no acesso concedido
12. MetaMask pede assinatura

**Aba Médico:**

13. Registro desaparece (sem acesso)

**Aba Audit Trail:**

14. Todos os eventos aparecem cronologicamente com sequence numbers do HCS

### 9.3 Verificar transações

Cada operação gera um link HashScan. Abra e confirme:
- O contrato que foi chamado
- Os eventos emitidos (na aba "Events" da transação)
- O saldo de HBAR consumido

---

<a id="passo-10"></a>
## Passo 10 — Verificar no HashScan (5 min)

Abra o HashScan para cada endereço relevante:

| O que verificar | URL |
|----------------|-----|
| Smart Contract | `https://hashscan.io/testnet/contract/SEU_ENDEREÇO` |
| HCS Topic | `https://hashscan.io/testnet/topic/SEU_TOPIC_ID` |
| NFT Token | `https://hashscan.io/testnet/token/SEU_TOKEN_ID` |
| Sua conta | `https://hashscan.io/testnet/account/SEU_ACCOUNT_ID` |

No contrato, você verá:
- Aba **"Contract"**: bytecode deployado
- Aba **"Transactions"**: todas as chamadas (mint, grant, revoke)
- Aba **"Events/Logs"**: eventos emitidos

No Topic HCS, você verá:
- Todas as mensagens de auditoria em ordem cronológica
- Cada mensagem com seu sequence number e timestamp

**Tire prints dessas telas para incluir no pitch deck.**

---

<a id="troubleshooting"></a>
## Troubleshooting

### "insufficient funds for gas"
Sua conta não tem HBAR suficiente. Acesse o portal Hedera e clique "Refill" para voltar a 1000 HBAR.

### "nonce too low"
Isso acontece quando o MetaMask tem um nonce desatualizado. Vá em MetaMask → Configurações → Avançado → **Limpar dados de atividade**.

### Deploy trava ou timeout
A Hedera testnet pode estar lenta. Aumente o timeout no `hardhat.config.js`:
```javascript
timeout: 180000, // 3 minutos
```

### "Token creation failed" no initializeNFTCollection
A criação de token HTS via precompile requer ~20 HBAR. Aumente o `value` na chamada:
```javascript
{ value: hre.ethers.parseEther("30") }
```

### MetaMask mostra "Chain ID 296 unknown"
Adicione a rede manualmente (Passo 2.1). O Hashio às vezes não é reconhecido automaticamente.

### Eventos não aparecem no Audit Trail
O serviço `hcs-audit.js` precisa estar rodando em paralelo:
```bash
# Em outro terminal:
npm run audit:start
```

### "execution reverted: Not record owner"
Você está tentando conceder acesso com uma conta que não é dona do registro. Troque para a conta do paciente no MetaMask.

---

## Checklist Final antes da Submissão

- [ ] Contrato deployado na testnet (endereço no deployment.json)
- [ ] Pelo menos 3 transações visíveis no HashScan (mint, grant, revoke)
- [ ] HCS Topic com mensagens de auditoria
- [ ] Frontend funcionando com chamadas reais
- [ ] Vídeo de demo gravado (máximo 5 min)
- [ ] Pitch deck em PDF com links do HashScan
- [ ] README atualizado com endereços de deploy
- [ ] GitHub público com código e commits durante o período do hackathon

---

*PreVita MVP — Built with Hedera HTS + Smart Contracts + HCS*  
*Hedera Hello Future Apex Hackathon 2026 — Open Track*
