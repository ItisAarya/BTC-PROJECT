# Blockchain Event Ticket DApp (Experiment 8 – Mini Project)

A modern decentralized event ticketing application (**DecentraCon 2026**) built with **Truffle**, **Ganache**, **Solidity**, and **Web3.js**.

The DApp solves real-world event ticketing challenges (ticket scalping, predatory bots, and fraudulent counterfeits) through on-chain enforcement:
- **1 Ticket Per Wallet**: Enforced directly on the smart contract layer (`require(!hasVoted[msg.sender])`).
- **Verifiable Proof of Attendance**: Every ticket claim is mined into a block with transaction hash, block number, and an interactive digital NFT ticket pass with SVG QR code.
- **Tamper-Proof Ledger**: Real-time blockchain activity ledger reading emitted smart contract events.

---

## Architecture & Smart Contract Mapping

The backend preserves the Solidity contract interface (`Voting.sol`) and maps directly to the Event Ticketing domain:

| Solidity Smart Contract | Event Ticket DApp Mapping | Purpose |
|---|---|---|
| `candidates[i]` | **Event Pass Tiers** (e.g. VIP All-Access, General Admission, Hacker Pass) | Stores pass names and live claimed counts. |
| `vote(candidateId)` | **Claim / Book Ticket Pass** | Executes state-changing transaction on EVM. |
| `hasVoted[address]` | **Anti-Scalping Rule (1 Pass / Wallet)** | Enforces that each wallet address can only claim one ticket. |
| `voteCount` | **Tickets Issued Counter** | Displays live on-chain passes claimed vs max supply. |
| `event Voted(...)` | **Ticket Minted / Issued Receipt** | Powers the real-time Blockchain Activity Ledger. |

---

## Project Structure

```
BTC PROJECT EXP8/
├── contracts/
│   ├── Migrations.sol
│   └── Voting.sol              <- Solidity smart contract (business logic)
├── migrations/
│   ├── 1_initial_migration.js
│   └── 2_voting_migration.js   <- deploys contract to local Ganache network
├── test/
│   └── voting.test.js          <- Truffle automated test suite
├── truffle-config.js           <- development network = Ganache 127.0.0.1:7545
├── build/contracts/            <- compiled contract artifacts (ABI + bytecode)
└── client/                     <- Modern Web3 Frontend
    ├── contracts/Voting.json   <- deployment artifact (ABI + network address)
    ├── src/
    │   ├── style.css           <- Cyberpunk dark-mode Web3 design
    │   ├── utils.js            <- getWeb3(), getContract(), QR generator, address utils
    │   └── index.js            <- ticket claiming, account balances, event feed
    ├── index.html              <- modern UI, ticket tiers grid, NFT pass stub
    ├── bs-config.json          <- lite-server configuration
    └── package.json            <- web3, jquery, lite-server dependencies
```

---

## Quick Start Guide

### 1. Start the Blockchain (Ganache)
Keep this running in the background:
- **Option A (Ganache GUI)**: Open Ganache &rarr; Click **Quickstart** (runs on `HTTP://127.0.0.1:7545`, Network ID: `5777`).
- **Option B (Ganache CLI)**: Run `ganache -p 7545 -i 5777`

### 2. Compile, Test, and Deploy (from project root)
```bash
truffle compile
truffle test
truffle migrate --reset --network development
```

### 3. Copy Deployed Artifact to Frontend
```bash
copy build\contracts\Voting.json client\contracts\Voting.json
```

### 4. Launch the Web3 DApp
```bash
cd client
npm start
```
The browser will automatically launch at `http://localhost:3000`.

---

## Demo & Verification Flow

1. **Explore the Event Passes**: View the 3 ticket tiers (**VIP All-Access Pass**, **General Admission Pass**, **Hacker & Builder Pass**) with pricing, perks, and live on-chain claim counters.
2. **Select Attendee Wallet**: The top dropdown displays Ganache accounts (0–9) with live ETH balances.
3. **Claim an Event Pass**:
   - Pick **Account 0** and click **"Claim Ticket Pass"** on VIP All-Access.
   - The DApp estimates gas, broadcasts the transaction to Ganache, and confirms it in a new block.
4. **Inspect the Digital NFT Ticket Stub**:
   - Once claimed, a holographic **On-Chain NFT Event Pass** appears with attendee address, tier badge, block number, transaction hash, and dynamic SVG QR code.
   - Click **"Print / Save Ticket Stub"** to generate a printable physical ticket.
5. **Verify Anti-Scalping Protection**:
   - Try to claim a second pass using Account 0. The buttons are disabled, and attempting a transaction will revert with the contract's anti-scalping rule.
6. **Switch Wallets**:
   - Switch to **Account 1** in the dropdown. The status updates to "Eligible to Claim".
   - Claim a General Admission pass and observe the **Live Blockchain Activity Ledger** update with both transactions.
7. **Verify on Ganache**: Check Ganache GUI &rarr; **Transactions** or **Blocks** tabs to inspect the mined contract interactions and gas metrics.
