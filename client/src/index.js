// ==========================================================================
// DecentraCon 2026 - Blockchain Event Ticket DApp Client
// Interacts with Voting.sol smart contract via Web3.js & Ganache
// ==========================================================================

let web3;
let contract;
let currentNetworkId;
let contractAddress;
const claimedTicketsByAccount = {}; // Cache of account -> { tierId, txHash, blockNumber }

// Tier metadata configuration
const TIER_METADATA = [
  {
    tierClass: "tier-0",
    defaultName: "VIP All-Access Pass",
    tag: "VIP EXCLUSIVE",
    description: "Full access to VIP keynote lounge, private speaker sessions, and opening gala dinner.",
    price: "0.00",
    maxSupply: 30,
    perks: [
      "Access to All 3 Days & Keynote Stages",
      "VIP Networking Lounge & Speaker Green Room",
      "Exclusive Holographic NFT POAP Badge",
      "VIP Dinner & Official Afterparty Invitation"
    ]
  },
  {
    tierClass: "tier-1",
    defaultName: "General Admission Pass",
    tag: "MOST POPULAR",
    description: "Complete entry to main conference halls, exhibition booths, and demo day stages.",
    price: "0.00",
    maxSupply: 100,
    perks: [
      "Access to Main Stages & Exhibition Hall",
      "DecentraCon Official Swag Pack & Merch",
      "Hackathon Demo Day & Sponsor Pavilion",
      "Verified Blockchain Proof of Attendance"
    ]
  },
  {
    tierClass: "tier-2",
    defaultName: "Builder & Hacker Pass",
    tag: "COMMUNITY PASS",
    description: "Dedicated pass for developers, researchers, and students attending technical workshops.",
    price: "0.00",
    maxSupply: 50,
    perks: [
      "48-Hour Web3 Hackathon Arena Access",
      "Developer Hands-on Smart Contract Workshops",
      "1-on-1 Mentorship from Core Devs & Founders",
      "Decentralized Hacker Achievement Certificate"
    ]
  }
];

// Helper to resolve tier presentation details
const getTierInfo = (index, onChainName) => {
  const meta = TIER_METADATA[index] || {
    tierClass: `tier-${index % 3}`,
    defaultName: `Tier #${index + 1} Pass`,
    tag: "EVENT PASS",
    description: "Standard entry pass for DecentraCon 2026 conference sessions and tracks.",
    price: "0.00",
    maxSupply: 50,
    perks: [
      "Access to Conference Sessions",
      "Community Networking Access",
      "Verified On-Chain POAP Pass"
    ]
  };

  const isDefaultCandidate = ["Alice", "Bob", "Charlie"].includes(onChainName);
  const displayName = isDefaultCandidate ? meta.defaultName : onChainName;
  const trackLabel = isDefaultCandidate ? `Track: ${onChainName}` : "";

  return { ...meta, displayName, trackLabel, onChainName };
};

// Toast notification helper
const showToast = (title, msg, type = "info", duration = 5000) => {
  const icons = {
    info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
    success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    error: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`
  };

  const $toast = $(`
    <div class="toast toast-${type}">
      <div class="toast-icon">${icons[type] || icons.info}</div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-msg">${msg}</div>
      </div>
      <button class="toast-close" title="Close">&times;</button>
    </div>
  `);

  $toast.find(".toast-close").on("click", () => {
    $toast.css({ opacity: 0, transform: "translateY(20px)" });
    setTimeout(() => $toast.remove(), 300);
  });

  $("#toast-container").append($toast);

  if (duration > 0) {
    setTimeout(() => {
      $toast.css({ opacity: 0, transform: "translateY(20px)" });
      setTimeout(() => $toast.remove(), 300);
    }, duration);
  }
};

// Populate / refresh the activity ledger from blockchain events
const loadBlockchainEvents = async () => {
  try {
    const events = await contract.getPastEvents("Voted", {
      fromBlock: 0,
      toBlock: "latest"
    });

    if (events.length === 0) {
      $("#ledger-rows").html(`
        <tr>
          <td colspan="6" class="empty-ledger-notice">No ticket claim transactions yet. Pick a wallet above and claim a pass!</td>
        </tr>
      `);
      return;
    }

    const rows = [];
    // Show newest first
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      const voter = ev.returnValues.voter;
      const candidateId = Number(ev.returnValues.candidateId);
      const tierMeta = TIER_METADATA[candidateId] || { defaultName: `Tier #${candidateId + 1}` };

      // Cache mapping
      claimedTicketsByAccount[voter.toLowerCase()] = {
        tierId: candidateId,
        tierName: tierMeta.defaultName,
        blockNumber: ev.blockNumber,
        txHash: ev.transactionHash
      };

      rows.push(`
        <tr>
          <td><span class="block-pill">#${i + 1}</span></td>
          <td><span class="block-pill">Block ${ev.blockNumber}</span></td>
          <td><code style="font-family: var(--font-mono); color: #cbd5e1;">${truncateAddress(voter)}</code></td>
          <td><span class="tier-badge-small">${tierMeta.defaultName}</span></td>
          <td>
            <a class="tx-hash-link" title="${ev.transactionHash}">
              ${ev.transactionHash.substring(0, 10)}...${ev.transactionHash.substring(ev.transactionHash.length - 6)}
            </a>
          </td>
          <td><span style="color: var(--accent-emerald); font-weight: 600;">&bull; Confirmed</span></td>
        </tr>
      `);
    }

    $("#ledger-rows").empty().append(rows);
  } catch (err) {
    console.warn("Could not fetch past events:", err);
  }
};

// Updates the My NFT Ticket Pass card when the current account has a pass
const updateTicketStub = async (account, hasTicket, candidateCount) => {
  const $ticketSection = $("#my-ticket-section");
  if (!hasTicket) {
    $ticketSection.slideUp(250);
    return;
  }

  // Find which tier this account claimed
  const accountLower = account.toLowerCase();
  let ticketData = claimedTicketsByAccount[accountLower];

  if (!ticketData) {
    // Check if we can find it in past events
    try {
      const events = await contract.getPastEvents("Voted", {
        filter: { voter: account },
        fromBlock: 0,
        toBlock: "latest"
      });
      if (events.length > 0) {
        const lastEv = events[events.length - 1];
        const tierId = Number(lastEv.returnValues.candidateId);
        const meta = TIER_METADATA[tierId] || { defaultName: `Pass Tier #${tierId + 1}` };
        ticketData = {
          tierId,
          tierName: meta.defaultName,
          blockNumber: lastEv.blockNumber,
          txHash: lastEv.transactionHash
        };
        claimedTicketsByAccount[accountLower] = ticketData;
      }
    } catch (e) {
      console.warn("Filter events failed:", e);
    }
  }

  // Fallback if not found yet in event logs
  if (!ticketData) {
    ticketData = {
      tierId: 0,
      tierName: "DecentraCon Official Pass",
      blockNumber: "Mined",
      txHash: "0xVerifiedOnChain"
    };
  }

  $("#pass-wallet").text(truncateAddress(account));
  $("#pass-tier-name").text(ticketData.tierName);
  $("#pass-tier-badge").text(ticketData.tierName.toUpperCase());
  $("#pass-tx-info").text(`Block #${ticketData.blockNumber} \u2022 ${truncateAddress(ticketData.txHash)}`);
  $("#pass-stub-id").text(`PASS #DC-${ticketData.tierId + 1}0${Math.abs(parseInt(account.slice(-4), 16) % 900 + 100)}`);

  // Generate deterministic SVG QR Code
  const qrData = `DC2026:${account}:${ticketData.tierId}:${ticketData.txHash || "0x0"}`;
  const qrSvg = generateTicketQR(qrData);
  $("#pass-qr-code").html(qrSvg);

  $ticketSection.slideDown(300);
};

// Read ticket tiers and wallet status from the blockchain
const displayTiers = async () => {
  const account = $("#account").val();
  if (!account) return;

  try {
    const hasTicket = await contract.methods.hasVoted(account).call();
    const count = Number(await contract.methods.getCandidateCount().call());

    $("#stat-tiers-count").text(count);

    // Update Wallet Attendee Status Badge
    const $statusBadge = $("#attendee-status-badge");
    const $statusText = $("#attendee-status-text");

    if (hasTicket) {
      $statusBadge.addClass("has-ticket");
      $statusText.text("1 Pass Claimed (Verified Attendee)");
    } else {
      $statusBadge.removeClass("has-ticket");
      $statusText.text("Eligible to Claim (1 Pass Allowed)");
    }

    // Load tiers
    let totalClaimed = 0;
    const cards = [];

    for (let i = 0; i < count; i++) {
      const candidate = await contract.methods.candidates(i).call();
      const claimedCount = Number(candidate.voteCount);
      totalClaimed += claimedCount;

      const tier = getTierInfo(i, candidate.name);
      const isAccountTicket = hasTicket && claimedTicketsByAccount[account.toLowerCase()]?.tierId === i;
      const progressPercent = Math.min(100, Math.round((claimedCount / tier.maxSupply) * 100));

      const perksHtml = tier.perks
        .map(
          (p) => `
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>${p}</span>
          </li>`
        )
        .join("");

      let btnText = "Claim Ticket Pass";
      let btnExtraClass = "";

      if (hasTicket) {
        if (isAccountTicket) {
          btnText = "\u2713 Your Reserved Pass";
          btnExtraClass = "claimed-this";
        } else {
          btnText = "1 Pass Limit per Wallet";
        }
      }

      cards.push(`
        <div class="tier-card ${tier.tierClass}">
          <div>
            <div class="tier-badge-top">
              <span class="tier-tag">${tier.tag}</span>
              <span class="tier-onchain-id">${tier.trackLabel || `Tier #${i + 1}`}</span>
            </div>

            <h3 class="tier-name">${tier.displayName}</h3>
            <p class="tier-desc">${tier.description}</p>

            <div class="tier-pricing-box">
              <span class="tier-price-val">${tier.price}</span>
              <span class="tier-price-unit">ETH</span>
              <span class="tier-price-note">Gas only on Ganache</span>
            </div>

            <ul class="tier-perks-list">
              ${perksHtml}
            </ul>
          </div>

          <div>
            <div class="tier-onchain-stats">
              <div class="stats-row">
                <span class="stats-label">Passes Issued:</span>
                <span class="stats-count">${claimedCount} / ${tier.maxSupply}</span>
              </div>
              <div class="progress-bar-track">
                <div class="progress-bar-fill" style="width: ${progressPercent}%;"></div>
              </div>
            </div>

            <button 
              class="btn-claim ${btnExtraClass}" 
              data-id="${i}" 
              ${hasTicket ? "disabled" : ""}>
              <span>${btnText}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </div>
        </div>
      `);
    }

    $("#tiers-grid").empty().append(cards);
    $("#stat-total-claimed").text(totalClaimed);

    // Update the My NFT Ticket Pass stub
    await updateTicketStub(account, hasTicket, count);
  } catch (err) {
    console.error("Error loading tiers:", err);
    showToast("Blockchain Read Error", err.message, "error");
  }
};

// Claim a ticket pass via smart contract vote() method
const claimTicket = async (candidateId) => {
  const from = $("#account").val();
  if (!from) {
    showToast("Wallet Error", "Please select a wallet address first.", "error");
    return;
  }

  const $btn = $(`.btn-claim[data-id="${candidateId}"]`);
  const originalHtml = $btn.html();
  $(".btn-claim").prop("disabled", true);
  $btn.html(`<span class="spinner"></span> <span>Minting Pass...</span>`);

  showToast("Broadcasting Transaction", "Submitting ticket claim to Ganache block ledger...", "info", 4000);

  try {
    const method = contract.methods.vote(candidateId);
    
    // Estimate gas to catch require() errors early
    const gas = await method.estimateGas({ from });
    const receipt = await method.send({ from, gas });

    const tierMeta = TIER_METADATA[candidateId] || { defaultName: `Tier #${candidateId + 1}` };

    // Record in local cache
    claimedTicketsByAccount[from.toLowerCase()] = {
      tierId: candidateId,
      tierName: tierMeta.defaultName,
      blockNumber: receipt.blockNumber,
      txHash: receipt.transactionHash
    };

    showToast(
      "Ticket Minted Successfully!",
      `Pass recorded in Block #${receipt.blockNumber}. Tx: ${truncateAddress(receipt.transactionHash)}`,
      "success",
      7000
    );

    // Refresh state and activity ledger
    await loadBlockchainEvents();
    await updateAccountBalances();
    await displayTiers();
  } catch (err) {
    console.error("Claim error:", err);
    let friendlyMessage = err.message;
    if (friendlyMessage.includes("Already voted")) {
      friendlyMessage = "Anti-Scalping Rule: This wallet address has already claimed an event ticket.";
    } else if (friendlyMessage.includes("revert")) {
      friendlyMessage = "Transaction reverted by smart contract.";
    }
    showToast("Ticket Booking Failed", friendlyMessage, "error", 6000);
    await displayTiers();
  }
};

// Updates ETH balances in the account selector dropdown
const updateAccountBalances = async () => {
  try {
    const accounts = await web3.eth.getAccounts();
    const currentVal = $("#account").val();
    $("#account").empty();

    for (let i = 0; i < accounts.length; i++) {
      const addr = accounts[i];
      let balEth = "0.00";
      try {
        const balWei = await web3.eth.getBalance(addr);
        balEth = formatEther(web3, balWei);
      } catch (e) {
        // ignore
      }
      const optionLabel = `Account ${i}: ${truncateAddress(addr)} (${balEth} ETH)`;
      const opt = new Option(optionLabel, addr);
      if (addr.toLowerCase() === (currentVal || "").toLowerCase()) {
        opt.selected = true;
      }
      $("#account").append(opt);
    }
  } catch (e) {
    console.warn("Could not refresh balances:", e);
  }
};

// Initialize App
$(async () => {
  try {
    web3 = getWeb3();
    contract = await getContract(web3);
    contractAddress = contract.options.address;
    currentNetworkId = await web3.eth.net.getId();

    // UI Badges
    $("#contract-address").text(truncateAddress(contractAddress));
    $("#contract-pill").attr("title", `Contract: ${contractAddress} (Click to copy)`);
    $("#network-name").text(`Ganache (${currentNetworkId})`);
    $("#network-status").removeClass("offline");
    $("#connection-banner").removeClass("visible");

    // Populate Ganache accounts
    await updateAccountBalances();

    // Event listeners
    $("#account").on("change", async () => {
      await displayTiers();
    });

    $("#tiers-grid").on("click", ".btn-claim", function () {
      const tierId = Number($(this).attr("data-id"));
      claimTicket(tierId);
    });

    $("#btn-refresh").on("click", async () => {
      showToast("Refreshing", "Syncing state with Ethereum ledger...", "info", 2000);
      await updateAccountBalances();
      await loadBlockchainEvents();
      await displayTiers();
    });

    // Copy contract address on click
    $("#contract-pill").on("click", () => {
      if (contractAddress) {
        navigator.clipboard.writeText(contractAddress).then(() => {
          showToast("Address Copied", `${contractAddress}`, "info", 3000);
        });
      }
    });

    // Print pass button
    $("#btn-print-pass").on("click", () => {
      window.print();
    });

    // Initial load
    await loadBlockchainEvents();
    await displayTiers();
  } catch (err) {
    console.error("Initialization error:", err);
    $("#network-status").addClass("offline");
    $("#network-name").text("Disconnected");
    $("#connection-error-msg").text(err.message);
    $("#connection-banner").addClass("visible");
    showToast("Ganache Not Connected", "Please ensure Ganache is running on port 7545.", "error", 8000);
  }
});
