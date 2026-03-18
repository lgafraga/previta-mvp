// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title PreVita Consent Manager
/// @notice Manages patient-owned EHR records as NFTs with granular consent on Hedera
/// @dev Integrates with HTS precompile for NFT operations and emits events for HCS audit trail

interface IHederaTokenService {
    function createNonFungibleToken(
        IHederaTokenService.HederaToken memory token,
        int64 initialTotalSupply,
        int32 decimals
    ) external payable returns (int64 responseCode, address tokenAddress);

    function mintToken(
        address token,
        int64 amount,
        bytes[] memory metadata
    ) external returns (int64 responseCode, int64 newTotalSupply, int64[] memory serialNumbers);

    function associateToken(address account, address token) 
        external returns (int64 responseCode);

    struct HederaToken {
        string name;
        string symbol;
        address treasury;
        string memo;
        bool tokenSupplyType;
        int64 maxSupply;
        bool freezeDefault;
        TokenKey[] tokenKeys;
        Expiry expiry;
    }

    struct TokenKey {
        uint256 keyType;
        KeyValue key;
    }

    struct KeyValue {
        bool inheritAccountKey;
        address contractId;
        bytes ed25519;
        bytes ECDSA_secp256k1;
        address delegatableContractId;
    }

    struct Expiry {
        int64 second;
        address autoRenewAccount;
        int64 autoRenewPeriod;
    }
}

contract PreVitaConsent {
    // =========================================================================
    //                              CONSTANTS
    // =========================================================================
    
    address constant HTS_PRECOMPILE = address(0x167);
    
    // =========================================================================
    //                              STRUCTS
    // =========================================================================
    
    struct EHRRecord {
        uint256 id;
        address patient;
        string ipfsCid;          // IPFS CID of encrypted EHR data
        string metadataHash;     // SHA-256 hash of the original data
        string recordType;       // "lab_result", "prescription", "imaging", etc.
        uint256 createdAt;
        bool isActive;
    }
    
    struct ConsentGrant {
        address grantee;         // Who has access
        uint256 recordId;        // Which record
        uint256 grantedAt;
        uint256 expiresAt;       // 0 = no expiration
        string scope;            // "full", "anonymized", "partial"
        bool isActive;
    }
    
    struct MarketplaceListing {
        uint256 id;
        uint256 recordId;
        address patient;
        uint256 priceInTinybar;
        string dataScope;        // "anonymized_full", "anonymized_partial"
        bool isActive;
        uint256 purchaseCount;
    }
    
    // =========================================================================
    //                              STATE
    // =========================================================================
    
    address public owner;
    address public nftTokenAddress;
    
    uint256 public nextRecordId;
    uint256 public nextConsentId;
    uint256 public nextListingId;
    
    // Patient => their record IDs
    mapping(address => uint256[]) public patientRecords;
    
    // Record ID => EHRRecord
    mapping(uint256 => EHRRecord) public records;
    
    // Consent ID => ConsentGrant
    mapping(uint256 => ConsentGrant) public consents;
    
    // Record ID => list of consent IDs
    mapping(uint256 => uint256[]) public recordConsents;
    
    // Grantee => list of consent IDs they hold
    mapping(address => uint256[]) public granteeConsents;
    
    // Listing ID => MarketplaceListing
    mapping(uint256 => MarketplaceListing) public listings;
    
    // All active listing IDs (for marketplace browsing)
    uint256[] public activeListings;
    
    // Record ID => HTS serial number
    mapping(uint256 => int64) public recordToSerial;
    
    // Total stats for Hedera impact metrics
    uint256 public totalRecordsMinted;
    uint256 public totalConsentsGranted;
    uint256 public totalConsentsRevoked;
    uint256 public totalDataPurchases;
    uint256 public totalRevenueGenerated;
    
    // =========================================================================
    //                              EVENTS
    // =========================================================================
    
    /// @notice Emitted when a new EHR record is minted as NFT
    event EHRMinted(
        uint256 indexed recordId,
        address indexed patient,
        string recordType,
        string ipfsCid,
        uint256 timestamp
    );
    
    /// @notice Emitted when consent is granted
    event ConsentGranted(
        uint256 indexed consentId,
        uint256 indexed recordId,
        address indexed grantee,
        string scope,
        uint256 expiresAt,
        uint256 timestamp
    );
    
    /// @notice Emitted when consent is revoked
    event ConsentRevoked(
        uint256 indexed consentId,
        uint256 indexed recordId,
        address indexed grantee,
        uint256 timestamp
    );
    
    /// @notice Emitted when data is listed on marketplace
    event DataListed(
        uint256 indexed listingId,
        uint256 indexed recordId,
        address indexed patient,
        uint256 priceInTinybar,
        string dataScope,
        uint256 timestamp
    );
    
    /// @notice Emitted when anonymized data is purchased
    event DataPurchased(
        uint256 indexed listingId,
        address indexed buyer,
        address indexed patient,
        uint256 price,
        uint256 timestamp
    );
    
    /// @notice Generic audit event for HCS logging
    event AuditLog(
        string action,
        address indexed actor,
        uint256 indexed recordId,
        string details,
        uint256 timestamp
    );
    
    // =========================================================================
    //                              MODIFIERS
    // =========================================================================
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Not contract owner");
        _;
    }
    
    modifier onlyRecordOwner(uint256 recordId) {
        require(records[recordId].patient == msg.sender, "Not record owner");
        require(records[recordId].isActive, "Record not active");
        _;
    }
    
    // =========================================================================
    //                              CONSTRUCTOR
    // =========================================================================
    
    constructor() {
        owner = msg.sender;
    }
    
    // =========================================================================
    //                         NFT TOKEN CREATION
    // =========================================================================
    
    /// @notice Initialize the HTS NFT collection for EHR records
    /// @dev Must be called once after deployment with sufficient HBAR for token creation
    function initializeNFTCollection() external payable onlyOwner {
        require(nftTokenAddress == address(0), "Already initialized");
        
        IHederaTokenService.TokenKey[] memory keys = new IHederaTokenService.TokenKey[](1);
        keys[0] = IHederaTokenService.TokenKey({
            keyType: 16, // SUPPLY key
            key: IHederaTokenService.KeyValue({
                inheritAccountKey: false,
                contractId: address(this),
                ed25519: bytes(""),
                ECDSA_secp256k1: bytes(""),
                delegatableContractId: address(0)
            })
        });
        
        IHederaTokenService.HederaToken memory token = IHederaTokenService.HederaToken({
            name: "PreVita EHR",
            symbol: "PVEHR",
            treasury: address(this),
            memo: "Patient-owned electronic health records",
            tokenSupplyType: false, // INFINITE
            maxSupply: 0,
            freezeDefault: false,
            tokenKeys: keys,
            expiry: IHederaTokenService.Expiry({
                second: 0,
                autoRenewAccount: address(this),
                autoRenewPeriod: 8000000
            })
        });
        
        (int64 responseCode, address tokenAddr) = IHederaTokenService(HTS_PRECOMPILE)
            .createNonFungibleToken{value: msg.value}(token, 0, 0);
        
        require(responseCode == 22, "Token creation failed"); // 22 = SUCCESS
        nftTokenAddress = tokenAddr;
        
        emit AuditLog("NFT_COLLECTION_CREATED", msg.sender, 0, "PreVita EHR NFT collection initialized", block.timestamp);
    }
    
    // =========================================================================
    //                         CORE: MINT EHR RECORD
    // =========================================================================
    
    /// @notice Mint a new EHR record as an NFT
    /// @param ipfsCid IPFS CID where encrypted EHR data is stored
    /// @param metadataHash SHA-256 hash of the original data for verification
    /// @param recordType Type of record (e.g., "lab_result", "prescription")
    function mintEHR(
        string calldata ipfsCid,
        string calldata metadataHash,
        string calldata recordType
    ) external returns (uint256 recordId) {
        recordId = nextRecordId++;
        
        records[recordId] = EHRRecord({
            id: recordId,
            patient: msg.sender,
            ipfsCid: ipfsCid,
            metadataHash: metadataHash,
            recordType: recordType,
            createdAt: block.timestamp,
            isActive: true
        });
        
        patientRecords[msg.sender].push(recordId);
        
        // Mint NFT on HTS if collection is initialized
        if (nftTokenAddress != address(0)) {
            bytes[] memory metadata = new bytes[](1);
            metadata[0] = abi.encodePacked(ipfsCid);
            
            (int64 responseCode,, int64[] memory serialNumbers) = 
                IHederaTokenService(HTS_PRECOMPILE).mintToken(
                    nftTokenAddress, 0, metadata
                );
            
            if (responseCode == 22 && serialNumbers.length > 0) {
                recordToSerial[recordId] = serialNumbers[0];
            }
        }
        
        totalRecordsMinted++;
        
        emit EHRMinted(recordId, msg.sender, recordType, ipfsCid, block.timestamp);
        emit AuditLog("EHR_MINTED", msg.sender, recordId, recordType, block.timestamp);
        
        return recordId;
    }
    
    // =========================================================================
    //                      CORE: CONSENT MANAGEMENT
    // =========================================================================
    
    /// @notice Grant access to a specific record
    /// @param recordId The record to grant access to
    /// @param grantee The address receiving access
    /// @param expiresAt Unix timestamp when access expires (0 = no expiration)
    /// @param scope Access scope: "full", "anonymized", or "partial"
    function grantConsent(
        uint256 recordId,
        address grantee,
        uint256 expiresAt,
        string calldata scope
    ) external onlyRecordOwner(recordId) returns (uint256 consentId) {
        require(grantee != address(0), "Invalid grantee");
        require(grantee != msg.sender, "Cannot grant to self");
        
        consentId = nextConsentId++;
        
        consents[consentId] = ConsentGrant({
            grantee: grantee,
            recordId: recordId,
            grantedAt: block.timestamp,
            expiresAt: expiresAt,
            scope: scope,
            isActive: true
        });
        
        recordConsents[recordId].push(consentId);
        granteeConsents[grantee].push(consentId);
        
        totalConsentsGranted++;
        
        emit ConsentGranted(consentId, recordId, grantee, scope, expiresAt, block.timestamp);
        emit AuditLog("CONSENT_GRANTED", msg.sender, recordId, scope, block.timestamp);
        
        return consentId;
    }
    
    /// @notice Revoke a previously granted consent
    /// @param consentId The consent to revoke
    function revokeConsent(uint256 consentId) external {
        ConsentGrant storage consent = consents[consentId];
        require(consent.isActive, "Consent not active");
        require(
            records[consent.recordId].patient == msg.sender,
            "Not record owner"
        );
        
        consent.isActive = false;
        totalConsentsRevoked++;
        
        emit ConsentRevoked(consentId, consent.recordId, consent.grantee, block.timestamp);
        emit AuditLog("CONSENT_REVOKED", msg.sender, consent.recordId, "revoked", block.timestamp);
    }
    
    // =========================================================================
    //                      CORE: DATA MARKETPLACE
    // =========================================================================
    
    /// @notice List anonymized data on the marketplace
    /// @param recordId The record to list
    /// @param priceInTinybar Price in tinybar (1 HBAR = 100,000,000 tinybar)
    /// @param dataScope Scope of data being sold
    function listOnMarketplace(
        uint256 recordId,
        uint256 priceInTinybar,
        string calldata dataScope
    ) external onlyRecordOwner(recordId) returns (uint256 listingId) {
        listingId = nextListingId++;
        
        listings[listingId] = MarketplaceListing({
            id: listingId,
            recordId: recordId,
            patient: msg.sender,
            priceInTinybar: priceInTinybar,
            dataScope: dataScope,
            isActive: true,
            purchaseCount: 0
        });
        
        activeListings.push(listingId);
        
        emit DataListed(listingId, recordId, msg.sender, priceInTinybar, dataScope, block.timestamp);
        emit AuditLog("DATA_LISTED", msg.sender, recordId, dataScope, block.timestamp);
        
        return listingId;
    }
    
    /// @notice Purchase anonymized data from the marketplace
    /// @param listingId The listing to purchase
    function purchaseData(uint256 listingId) external payable {
        MarketplaceListing storage listing = listings[listingId];
        require(listing.isActive, "Listing not active");
        require(msg.value >= listing.priceInTinybar, "Insufficient payment");
        require(msg.sender != listing.patient, "Cannot buy own data");
        
        // Split payment: 85% to patient, 15% platform fee
        uint256 patientShare = (msg.value * 85) / 100;
        uint256 platformFee = msg.value - patientShare;
        
        // Transfer to patient
        (bool sent,) = listing.patient.call{value: patientShare}("");
        require(sent, "Payment to patient failed");
        
        // Platform fee stays in contract
        listing.purchaseCount++;
        totalDataPurchases++;
        totalRevenueGenerated += msg.value;
        
        // Auto-grant consent to buyer
        uint256 consentId = nextConsentId++;
        consents[consentId] = ConsentGrant({
            grantee: msg.sender,
            recordId: listing.recordId,
            grantedAt: block.timestamp,
            expiresAt: block.timestamp + 365 days,
            scope: listing.dataScope,
            isActive: true
        });
        recordConsents[listing.recordId].push(consentId);
        granteeConsents[msg.sender].push(consentId);
        
        emit DataPurchased(listingId, msg.sender, listing.patient, msg.value, block.timestamp);
        emit AuditLog("DATA_PURCHASED", msg.sender, listing.recordId, listing.dataScope, block.timestamp);
    }
    
    // =========================================================================
    //                          VIEW FUNCTIONS
    // =========================================================================
    
    /// @notice Check if an address has active access to a record
    function hasAccess(address grantee, uint256 recordId) external view returns (bool) {
        // Record owner always has access
        if (records[recordId].patient == grantee) return true;
        
        uint256[] memory consentIds = granteeConsents[grantee];
        for (uint256 i = 0; i < consentIds.length; i++) {
            ConsentGrant memory consent = consents[consentIds[i]];
            if (
                consent.recordId == recordId &&
                consent.isActive &&
                (consent.expiresAt == 0 || consent.expiresAt > block.timestamp)
            ) {
                return true;
            }
        }
        return false;
    }
    
    /// @notice Get all records for a patient
    function getPatientRecordIds(address patient) external view returns (uint256[] memory) {
        return patientRecords[patient];
    }
    
    /// @notice Get all consents for a record
    function getRecordConsentIds(uint256 recordId) external view returns (uint256[] memory) {
        return recordConsents[recordId];
    }
    
    /// @notice Get all consents granted to an address
    function getGranteeConsentIds(address grantee) external view returns (uint256[] memory) {
        return granteeConsents[grantee];
    }
    
    /// @notice Get all active marketplace listings
    function getActiveListingIds() external view returns (uint256[] memory) {
        return activeListings;
    }
    
    /// @notice Get platform statistics for Hedera impact metrics
    function getStats() external view returns (
        uint256 _totalRecords,
        uint256 _totalConsentsGranted,
        uint256 _totalConsentsRevoked,
        uint256 _totalPurchases,
        uint256 _totalRevenue
    ) {
        return (
            totalRecordsMinted,
            totalConsentsGranted,
            totalConsentsRevoked,
            totalDataPurchases,
            totalRevenueGenerated
        );
    }
    
    /// @notice Withdraw platform fees (owner only)
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        (bool sent,) = owner.call{value: balance}("");
        require(sent, "Withdrawal failed");
    }
    
    receive() external payable {}
}
