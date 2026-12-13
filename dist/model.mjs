export const claim = Object.freeze({
  id: "baseline-reproduction",
  name: "Independent baseline reproduction",
  criterion: "Reproduce the reference accuracy within 2 percentage points on the held-out split.",
  evidence: { reference: "72.0%", reproduction: "71.3%", difference: "0.7 pp", artifact: "eval-repro/v0.2 · synthetic run log" },
});

export const reviewers = Object.freeze([
  { id: "r1", alias: "Reviewer A", specialty: "Evaluation methods", conflict: "Current affiliation with the applicant’s lab." },
  { id: "r2", alias: "Reviewer B", specialty: "Reproducibility", conflict: "" },
  { id: "r3", alias: "Reviewer C", specialty: "Evaluation methods", conflict: "" },
  { id: "r4", alias: "Reviewer D", specialty: "Benchmark design", conflict: "" },
]);
export const verdicts = ["Verified", "Needs revision", "Falsified"];
export const empty = () => ({ routed: false, reviews: [], history: [], approved: false });

export function status(state) {
  if (state.approved) return "approved";
  if (!state.routed || state.reviews.length < 2) return "hold";
  return state.reviews.every(review => review.verdict === "Verified") ? "ready" : "escalated";
}

export function record(state, review) {
  if (!state.routed || state.reviews.length >= 2) throw new Error("This review round is closed.");
  const reviewer = reviewers.find(item => item.id === review.reviewer);
  if (!reviewer || reviewer.conflict) throw new Error("Choose an eligible reviewer.");
  if (state.reviews.some(item => item.reviewer === review.reviewer)) throw new Error("A reviewer can submit only once per round.");
  if (!verdicts.includes(review.verdict)) throw new Error("Choose a verdict.");
  const reason = review.reason.trim().slice(0, 280);
  if (!reason) throw new Error("Explain what the evidence shows.");
  return { ...state, reviews: [...state.reviews, { reviewer: reviewer.id, verdict: review.verdict, reason }] };
}

export function startRound(state) {
  if (status(state) !== "escalated") return state;
  return { ...empty(), routed: true, history: [...state.history, state.reviews] };
}

function restoreRound(raw) {
  const state = empty();
  if (!raw || raw.routed !== true) return state;
  const restored = (Array.isArray(raw.reviews) ? raw.reviews : []).reduce((saved, review) => {
    try { return record(saved, review); } catch { return saved; }
  }, { ...state, routed: true });
  return { ...restored, approved: raw.approved === true && status(restored) === "ready" };
}

export function restore(raw) {
  const state = restoreRound(raw);
  if (!state.routed || !Array.isArray(raw.history)) return state;
  for (const reviews of raw.history) {
    const round = restoreRound({ routed: true, reviews });
    if (status(round) === "escalated") state.history.push(round.reviews);
  }
  return state;
}

export function capacity({ officers, specialists, weeklyMinutes, officerHours }) {
  const annualHours = officers * 1600;
  const baseline = Math.floor(annualHours / 40);
  const officerLimit = Math.floor(annualHours / officerHours);
  const reviewerLimit = Math.floor(specialists * weeklyMinutes * 46 / (4 * 2 * 10));
  const sluice = Math.min(officerLimit, reviewerLimit);
  return { baseline, officerLimit, reviewerLimit, sluice, multiplier: sluice / baseline };
}

export function buildDecisionReceipt(state) {
  const aliasOf = id => reviewers.find(item => item.id === id)?.alias ?? id;
  const mapRound = reviews => reviews.map(r => ({
    reviewer: aliasOf(r.reviewer),
    verdict: r.verdict,
    reason: r.reason,
  }));
  return {
    tool: "Sluice (Mangrove Grantmaking 50x Prototype)",
    simulated: true,
    claimId: claim.id,
    claimName: claim.name,
    criterion: claim.criterion,
    milestoneAmountUsd: 227500,
    decisionStatus: status(state),
    excludedReviewers: reviewers.filter(r => r.conflict).map(r => ({ alias: r.alias, reason: r.conflict })),
    currentRound: mapRound(state.reviews),
    priorRounds: state.history.map((round, idx) => ({ round: idx + 1, verdicts: mapRound(round) })),
    recordedAt: new Date().toISOString(),
  };
}
