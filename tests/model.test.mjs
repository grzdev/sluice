import assert from "node:assert/strict";
import test from "node:test";
import { buildDecisionReceipt, capacity, empty, record, restore, startRound, status } from "../dist/model.mjs";

test("blocks conflicted reviewer even on direct model call", () => {
  const routed = { ...empty(), routed: true };
  assert.throws(
    () => record(routed, { reviewer: "r1", verdict: "Verified", reason: "Matches 71.3%." }),
    /eligible reviewer/i
  );
});

test("blocks duplicate submission by the same reviewer in one round", () => {
  const routed = { ...empty(), routed: true };
  const afterFirst = record(routed, { reviewer: "r2", verdict: "Verified", reason: "713/1000 = 71.3%." });
  assert.equal(status(afterFirst), "hold");
  assert.throws(
    () => record(afterFirst, { reviewer: "r2", verdict: "Verified", reason: "Second attempt." }),
    /only once per round/i
  );
});

test("transitions hold -> escalated -> new round with preserved history -> ready -> approved", () => {
  let state = { ...empty(), routed: true };
  state = record(state, { reviewer: "r2", verdict: "Verified", reason: "713/1000 within 2 pp tolerance." });
  state = record(state, { reviewer: "r3", verdict: "Needs revision", reason: "Missing held-out split manifest." });
  assert.equal(status(state), "escalated");

  state = startRound(state);
  assert.equal(status(state), "hold");
  assert.equal(state.history.length, 1);
  assert.equal(state.history[0][1].verdict, "Needs revision");

  state = record(state, { reviewer: "r2", verdict: "Verified", reason: "Numbers verified." });
  state = record(state, { reviewer: "r4", verdict: "Verified", reason: "Split manifest verified." });
  assert.equal(status(state), "ready");

  const approved = { ...state, approved: true };
  assert.equal(status(approved), "approved");

  const receipt = buildDecisionReceipt(approved);
  assert.equal(receipt.decisionStatus, "approved");
  assert.equal(receipt.excludedReviewers.length, 1);
  assert.equal(receipt.excludedReviewers[0].alias, "Reviewer A");
  assert.equal(receipt.priorRounds.length, 1);
  assert.equal(receipt.currentRound.length, 2);
});

test("restore rejects tampered approval or conflicted reviews from storage", () => {
  const tampered = restore({
    routed: true,
    approved: true,
    reviews: [
      { reviewer: "r1", verdict: "Verified", reason: "Conflicted reviewer should be dropped." },
      { reviewer: "r2", verdict: "Verified", reason: "Valid review." },
    ],
  });
  assert.equal(tampered.reviews.length, 1);
  assert.equal(tampered.approved, false);
  assert.equal(status(tampered), "hold");
});

test("capacity model returns min(officerLimit, reviewerLimit) and exact multiplier", () => {
  const def = capacity({ officers: 10, specialists: 100, weeklyMinutes: 30, officerHours: 6 });
  assert.equal(def.baseline, 400);
  assert.equal(def.officerLimit, 2666);
  assert.equal(def.reviewerLimit, 1725);
  assert.equal(def.sluice, 1725);
  assert.equal(Number(def.multiplier.toFixed(2)), 4.31);

  const officerBound = capacity({ officers: 5, specialists: 500, weeklyMinutes: 30, officerHours: 10 });
  assert.equal(officerBound.sluice, officerBound.officerLimit);
});
