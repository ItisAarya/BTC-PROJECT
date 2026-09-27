const Voting = artifacts.require("Voting");

contract("Voting", (accounts) => {
  it("starts with 3 candidates and zero votes", async () => {
    const voting = await Voting.deployed();
    assert.equal(await voting.getCandidateCount(), 3);
    assert.equal((await voting.candidates(0)).name, "Alice");
    assert.equal((await voting.candidates(0)).voteCount, 0);
  });

  it("counts a vote and blocks double voting", async () => {
    const voting = await Voting.deployed();
    await voting.vote(1, { from: accounts[0] });
    assert.equal((await voting.candidates(1)).voteCount, 1);
    assert.isTrue(await voting.hasVoted(accounts[0]));

    try {
      await voting.vote(2, { from: accounts[0] });
      assert.fail("second vote should revert");
    } catch (err) {
      assert.include(err.message, "Already voted");
    }
  });

  it("rejects an invalid candidate id", async () => {
    const voting = await Voting.deployed();
    try {
      await voting.vote(99, { from: accounts[1] });
      assert.fail("invalid id should revert");
    } catch (err) {
      assert.include(err.message, "Invalid candidate");
    }
  });
});
