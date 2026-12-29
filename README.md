# DecentraCon: on-chain event tickets with Solidity and Web3.js

![Solidity 0.8.19](https://img.shields.io/badge/solidity-0.8.19-363636) ![Truffle](https://img.shields.io/badge/truffle-5.11-orange) ![Tests: 3 passing](https://img.shields.io/badge/tests-3%20passing-brightgreen)

A ticketing DApp for a fictional conference. Each wallet can claim one pass from one of three
tiers; the smart contract enforces the limit, issues the pass in a mined transaction, and emits
an event that the front end turns into a live ledger. Built with Truffle, Ganache, Solidity and
Web3.js for Experiment 8 (mini project) of a blockchain lab course.

![The DApp after claiming a VIP pass: wallet status, the issued pass with its block number and transaction hash](docs/img/screenshot.jpg)

## Main findings

- **The one-pass-per-wallet rule holds on chain.** A second claim from the same wallet reverts
  with `Already voted` before any state changes; the three contract tests cover this, the
  vote count and an invalid tier id.
- **A claim costs 53,100 to 70,200 gas.** The first pass in a tier costs 17,100 more than every
  later one, because it writes a zero storage slot (20,000 gas) instead of updating a non-zero
  one (2,900). Deploying the contract costs 605,041 gas.
- **One pass per wallet does not stop scalping by itself**, since anyone can create more
  wallets. A real system would need identity checks or non-transferable passes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/gas_dark.png">
  <img alt="Bar chart: the first ticket claimed in a tier uses 70,200 gas, every later ticket in that tier uses 53,100 gas; a plain ETH transfer uses 21,000" src="docs/img/gas_light.png">
</picture>

Measured on Ganache with `truffle exec scripts/gas-report.js --network development`, which writes
`docs/gas.json`; `python docs/make_figure.py` draws the chart.

## How the contract maps to tickets

The contract is a minimal voting contract (`Voting.sol`), reused as a ticket registry:

| In `Voting.sol` | In the DApp | Purpose |
|---|---|---|
| `candidates[i]` | Pass tiers (VIP, General Admission, Builder & Hacker) | Tier names and how many passes each has issued |
| `vote(candidateId)` | Claim a pass | The state-changing transaction |
| `hasVoted[address]` | One pass per wallet | Rejects a second claim from the same address |
| `voteCount` | Passes issued | Live counter per tier |
| `event Voted(...)` | Pass issued receipt | Feeds the activity ledger |

The pass shown after a claim is drawn by the front end from the transaction (wallet, tier,
block number, hash). It is not an ERC-721 token, and its QR-style pattern is decorative.

## Project structure

```
contracts/Voting.sol            the smart contract
migrations/                     deploys it to Ganache with three tiers
test/voting.test.js             Truffle tests
scripts/gas-report.js           measures gas per operation -> docs/gas.json
truffle-config.js               Ganache on 127.0.0.1:7545, solc 0.8.19 (EVM "paris")
build/contracts/                compiled artifacts (ABI + bytecode)
client/                         front end: index.html, src/index.js, src/utils.js, src/style.css
1-start-ganache.bat ... 3-start-frontend.bat   one-click scripts for Windows
```

## Quick Start Guide

### 1. Start the Blockchain (Ganache)
Keep this running in the background:
- **Option A (Ganache GUI)**: Open Ganache &rarr; Click **Quickstart** (runs on `HTTP://127.0.0.1:7545`, Network ID: `5777`).
- **Option B (Ganache CLI)**: Run `ganache -p 7545 -i 5777`

### 2. Compile, test and deploy (from the project root)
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
4. **Inspect the ticket pass**:
   - Once claimed, an **on-chain ticket pass** appears with attendee address, tier badge, block number, transaction hash, and a decorative QR-style pattern.
   - Click **"Print / Save Ticket Stub"** to generate a printable physical ticket.
5. **Verify Anti-Scalping Protection**:
   - Try to claim a second pass using Account 0. The buttons are disabled, and attempting a transaction will revert with the contract's anti-scalping rule.
6. **Switch Wallets**:
   - Switch to **Account 1** in the dropdown. The status updates to "Eligible to Claim".
   - Claim a General Admission pass and observe the **Live Blockchain Activity Ledger** update with both transactions.
7. **Verify on Ganache**: Check Ganache GUI &rarr; **Transactions** or **Blocks** tabs to inspect the mined contract interactions and gas metrics.
