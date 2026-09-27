module.exports = {
  networks: {
    // Ganache RPC server (Ganache GUI "Quickstart" uses 127.0.0.1:7545)
    development: {
      host: "127.0.0.1",
      port: 7545,
      network_id: "*",
    },
  },

  compilers: {
    solc: {
      version: "0.8.19",
      // "paris" avoids the PUSH0 opcode, which older Ganache versions don't support
      settings: { evmVersion: "paris" },
    },
  },
};
