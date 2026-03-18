/**
 * PreVitaConsent — Unit Tests
 * 
 * Tests core consent management logic (excluding HTS precompile calls
 * which require Hedera testnet). Use `npx hardhat test` to run.
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PreVitaConsent", function () {
  let contract, owner, patient, doctor, researcher;

  beforeEach(async function () {
    [owner, patient, doctor, researcher] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("PreVitaConsent");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
  });

  describe("EHR Minting", function () {
    it("should mint a new EHR record", async function () {
      const tx = await contract.connect(patient).mintEHR(
        "QmXyz123...",
        "sha256:abcdef...",
        "lab_result"
      );
      const receipt = await tx.wait();

      const record = await contract.records(0);
      expect(record.patient).to.equal(patient.address);
      expect(record.recordType).to.equal("lab_result");
      expect(record.isActive).to.be.true;
    });

    it("should emit EHRMinted event", async function () {
      await expect(
        contract.connect(patient).mintEHR("QmCid...", "hash...", "prescription")
      )
        .to.emit(contract, "EHRMinted")
        .withArgs(0, patient.address, "prescription", "QmCid...", (t) => t > 0);
    });

    it("should increment totalRecordsMinted", async function () {
      await contract.connect(patient).mintEHR("Qm1...", "h1...", "lab_result");
      await contract.connect(patient).mintEHR("Qm2...", "h2...", "imaging");
      expect(await contract.totalRecordsMinted()).to.equal(2);
    });

    it("should track patient records", async function () {
      await contract.connect(patient).mintEHR("Qm1...", "h1...", "lab_result");
      await contract.connect(patient).mintEHR("Qm2...", "h2...", "imaging");
      const ids = await contract.getPatientRecordIds(patient.address);
      expect(ids.length).to.equal(2);
    });
  });

  describe("Consent Management", function () {
    beforeEach(async function () {
      await contract.connect(patient).mintEHR("QmTest...", "hash...", "lab_result");
    });

    it("should grant consent to doctor", async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30; // 30 days
      await contract.connect(patient).grantConsent(0, doctor.address, expiry, "full");

      const consent = await contract.consents(0);
      expect(consent.grantee).to.equal(doctor.address);
      expect(consent.scope).to.equal("full");
      expect(consent.isActive).to.be.true;
    });

    it("should emit ConsentGranted event", async function () {
      await expect(
        contract.connect(patient).grantConsent(0, doctor.address, 0, "anonymized")
      )
        .to.emit(contract, "ConsentGranted")
        .withArgs(0, 0, doctor.address, "anonymized", 0, (t) => t > 0);
    });

    it("should reject consent from non-owner", async function () {
      await expect(
        contract.connect(doctor).grantConsent(0, researcher.address, 0, "full")
      ).to.be.revertedWith("Not record owner");
    });

    it("should reject self-consent", async function () {
      await expect(
        contract.connect(patient).grantConsent(0, patient.address, 0, "full")
      ).to.be.revertedWith("Cannot grant to self");
    });

    it("should revoke consent", async function () {
      await contract.connect(patient).grantConsent(0, doctor.address, 0, "full");
      await contract.connect(patient).revokeConsent(0);

      const consent = await contract.consents(0);
      expect(consent.isActive).to.be.false;
    });

    it("should prevent non-owner from revoking", async function () {
      await contract.connect(patient).grantConsent(0, doctor.address, 0, "full");
      await expect(
        contract.connect(doctor).revokeConsent(0)
      ).to.be.revertedWith("Not record owner");
    });
  });

  describe("Access Check", function () {
    beforeEach(async function () {
      await contract.connect(patient).mintEHR("QmTest...", "hash...", "lab_result");
    });

    it("should return true for record owner", async function () {
      expect(await contract.hasAccess(patient.address, 0)).to.be.true;
    });

    it("should return false without consent", async function () {
      expect(await contract.hasAccess(doctor.address, 0)).to.be.false;
    });

    it("should return true with active consent", async function () {
      await contract.connect(patient).grantConsent(0, doctor.address, 0, "full");
      expect(await contract.hasAccess(doctor.address, 0)).to.be.true;
    });

    it("should return false after revocation", async function () {
      await contract.connect(patient).grantConsent(0, doctor.address, 0, "full");
      await contract.connect(patient).revokeConsent(0);
      expect(await contract.hasAccess(doctor.address, 0)).to.be.false;
    });
  });

  describe("Marketplace", function () {
    beforeEach(async function () {
      await contract.connect(patient).mintEHR("QmTest...", "hash...", "lab_result");
    });

    it("should create a listing", async function () {
      await contract.connect(patient).listOnMarketplace(
        0,
        ethers.parseEther("1"),
        "anonymized_full"
      );
      const listing = await contract.listings(0);
      expect(listing.patient).to.equal(patient.address);
      expect(listing.isActive).to.be.true;
    });

    it("should process purchase with 85/15 split", async function () {
      const price = ethers.parseEther("1");
      await contract.connect(patient).listOnMarketplace(0, price, "anonymized_full");

      const balanceBefore = await ethers.provider.getBalance(patient.address);

      await contract.connect(researcher).purchaseData(0, { value: price });

      const balanceAfter = await ethers.provider.getBalance(patient.address);
      const received = balanceAfter - balanceBefore;

      // Patient should receive 85% = 0.85 HBAR
      expect(received).to.equal(ethers.parseEther("0.85"));
    });

    it("should auto-grant consent after purchase", async function () {
      const price = ethers.parseEther("1");
      await contract.connect(patient).listOnMarketplace(0, price, "anonymized_full");
      await contract.connect(researcher).purchaseData(0, { value: price });

      expect(await contract.hasAccess(researcher.address, 0)).to.be.true;
    });

    it("should reject purchase from record owner", async function () {
      const price = ethers.parseEther("1");
      await contract.connect(patient).listOnMarketplace(0, price, "anonymized_full");
      await expect(
        contract.connect(patient).purchaseData(0, { value: price })
      ).to.be.revertedWith("Cannot buy own data");
    });
  });

  describe("Statistics", function () {
    it("should track all metrics", async function () {
      await contract.connect(patient).mintEHR("Qm1...", "h1...", "lab_result");
      await contract.connect(patient).grantConsent(0, doctor.address, 0, "full");
      await contract.connect(patient).revokeConsent(0);

      const stats = await contract.getStats();
      expect(stats._totalRecords).to.equal(1);
      expect(stats._totalConsentsGranted).to.equal(1);
      expect(stats._totalConsentsRevoked).to.equal(1);
    });
  });
});
