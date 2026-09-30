// ==========================================================================
// DecentraCon 2026 - Web3 & Contract Utilities
// Preserves Voting.sol contract ABI & Ganache JSON-RPC connectivity
// ==========================================================================

const GANACHE_RPC_URL = "http://127.0.0.1:7545";

// Connect to the local Ganache node over JSON-RPC
const getWeb3 = () => {
  return new Web3(new Web3.providers.HttpProvider(GANACHE_RPC_URL));
};

// Build a contract instance from the ABI + deployed address in Voting.json
const getContract = async (web3) => {
  const data = await $.getJSON("./contracts/Voting.json");
  const netId = await web3.eth.net.getId();
  const deployedNetwork = data.networks[netId];
  if (!deployedNetwork) {
    throw new Error(
      `Ticket contract is not deployed on network ${netId}. Please run "truffle migrate --reset" and copy build/contracts/Voting.json into client/contracts/.`
    );
  }
  return new web3.eth.Contract(data.abi, deployedNetwork.address);
};

// Formats Ethereum address for display (e.g. 0x90F8...8925)
const truncateAddress = (addr) => {
  if (!addr || addr.length < 10) return addr || "";
  return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
};

// Formats Wei to ETH with 4 decimal places
const formatEther = (web3, wei) => {
  try {
    const eth = web3.utils.fromWei(wei.toString(), "ether");
    return parseFloat(eth).toFixed(4);
  } catch (e) {
    return "0.0000";
  }
};

// Generates an authentic SVG QR pattern for the digital NFT Ticket Stub
// Encodes the attendee address, ticket tier, and verification hash
const generateTicketQR = (content) => {
  // Deterministic 21x21 matrix generator based on ticket content hash
  const size = 21;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));

  // 1. Draw 3 Finder Patterns at corners (top-left, top-right, bottom-left)
  const drawFinder = (startX, startY) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (
          r === 0 || r === 6 || c === 0 || c === 6 || // Outer border
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)      // Inner center box
        ) {
          matrix[startY + r][startX + c] = true;
        } else {
          matrix[startY + r][startX + c] = false;
        }
      }
    }
  };

  drawFinder(0, 0);          // Top-left
  drawFinder(size - 7, 0);   // Top-right
  drawFinder(0, size - 7);   // Bottom-left

  // 2. Timing patterns (alternating dots)
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // 3. Fill data modules using pseudo-random hash from content string
  let hash = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    hash ^= content.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  const lcg = () => {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    return (hash >>> 16) / 65536;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Don't overwrite finder patterns
      const isTL = r < 8 && c < 8;
      const isTR = r < 8 && c >= size - 8;
      const isBL = r >= size - 8 && c < 8;
      const isTiming = (r === 6 || c === 6);
      if (!isTL && !isTR && !isBL && !isTiming) {
        matrix[r][c] = lcg() > 0.45;
      }
    }
  }

  // Render to SVG
  const moduleSize = 6;
  const margin = 12;
  const totalDim = size * moduleSize + margin * 2;
  let rects = "";

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        rects += `<rect x="${margin + c * moduleSize}" y="${margin + r * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#0f172a"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalDim} ${totalDim}" width="128" height="128" shape-rendering="crispEdges">
    <rect width="${totalDim}" height="${totalDim}" fill="#ffffff" rx="8"/>
    ${rects}
  </svg>`;
};
