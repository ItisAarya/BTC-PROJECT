// Measure what each contract operation costs in gas, on a fresh deployment.
//   truffle exec scripts/gas-report.js --network development
// Writes docs/gas.json, which docs/make_figure.py turns into the README chart.
const fs = require("fs");
const path = require("path");
const Voting = artifacts.require("Voting");

module.exports = async function (done) {
  try {
    const accounts = await web3.eth.getAccounts();
    const voting = await Voting.new(["Alice", "Bob", "Charlie"], { from: accounts[0] });
    const deployReceipt = await web3.eth.getTransactionReceipt(voting.transactionHash);

    const first = await voting.vote(0, { from: accounts[1] });   // tier 0 counter goes 0 -> 1
    const second = await voting.vote(0, { from: accounts[2] });  // tier 0 counter goes 1 -> 2

    let blocked = false;
    try {
      await voting.vote(1, { from: accounts[1] });               // same wallet, second ticket
    } catch (err) {
      blocked = err.message.includes("Already voted");
    }

    const report = {
      deploy_contract: Number(deployReceipt.gasUsed),
      first_claim_of_a_tier: Number(first.receipt.gasUsed),
      later_claim_of_a_tier: Number(second.receipt.gasUsed),
      second_claim_same_wallet_reverted: blocked,
      solc: "0.8.19",
      evm: "paris",
    };
    const out = path.join(__dirname, "..", "docs", "gas.json");
    fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
    console.log(report);
    done();
  } catch (err) {
    done(err);
  }
};
