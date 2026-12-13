import { buildDecisionReceipt, capacity, claim, empty, record, restore, reviewers, startRound, status, verdicts } from "./model.mjs";

const screen = document.querySelector("#screen");
const announcement = document.querySelector("#announcement");
const storageKey = "sluice-demo-v1";
let state = empty();
let renderedTab;
let priorCount = 0;
try { state = restore(JSON.parse(localStorage.getItem(storageKey))); } catch {}
const defaults = { officers: 10, specialists: 100, weeklyMinutes: 30, officerHours: 6 };
const assumptions = { ...defaults };
const labels = { hold: "Hold", ready: "Ready for approval", escalated: "Needs officer review", approved: "Approved in demo" };
const copy = {
  hold: "Both eligible reviewers must verify the claim before the officer can approve this milestone.",
  ready: "Both reviewers verified the claim. The program officer can approve the simulated milestone.",
  escalated: "At least one reviewer raised a concern. Read both verdicts before returning the claim for revision.",
  approved: "The program officer approved this simulated milestone.",
};
const dollars = new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:0 });
const number = new Intl.NumberFormat("en-US");
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const fmt = n => number.format(n);

function update(next, message = "") {
  state = next;
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  render();
  announcement.textContent = message;
}

function milestone() {
  const phase = status(state);
  const count = state.reviews.length;
  return '<section class="panel decision" data-state="' + phase + '"><div class="section-title"><h2>Milestone decision</h2><span class="badge ' + phase + '" role="status">' + labels[phase] + '</span></div>'
    + '<p class="label">Month 3 · Baseline reproduction</p><div class="large">' + dollars.format(227500) + '</div>'
    + '<div class="progress"><div class="progress-caption"><span>Independent verdicts</span><span>' + count + ' of 2</span></div>'
    + '<div class="bar" role="progressbar" aria-label="Independent verdicts" aria-valuemin="0" aria-valuemax="2" aria-valuenow="' + count + '"><span class="' + (priorCount !== count ? 'meter-change' : '') + '" style="--from:' + priorCount * 50 + '%;width:' + count * 50 + '%"></span></div></div>'
    + '<p>' + copy[phase] + '</p>'
    + (phase === "approved" ? '<p class="status-copy label">Decision recorded · 2 eligible reviewers verified the artifact.</p><div class="actions"><button class="secondary" data-action="copy-receipt">Copy decision record</button></div>' : '')
    + (phase === "ready" ? '<div class="actions"><button class="primary" data-action="approve">Approve simulated milestone</button></div>' : '')
    + (phase === "escalated" ? '<div class="actions"><button class="secondary" data-action="revise">Start a new review round</button><button class="secondary" data-action="copy-receipt">Copy decision record</button></div>' : '') + '</section>';
}

function proposal() {
  return '<div class="layout"><section class="panel proposal-card"><div class="section-title"><h2>Frontier evaluation suite</h2><span class="badge">Sample proposal</span></div>'
    + '<p>A fictional research team proposes an evaluation suite for detecting deceptive behavior in frontier models. The program officer has drafted the evidence checks for this demo.</p>'
    + '<div class="facts"><div><span class="label">Requested funding</span><strong>$650,000</strong></div><div><span class="label">Project period</span><strong>12 months</strong></div></div>'
    + '<h3>Evidence checks</h3><ul class="list"><li><div><h3>' + claim.name + '</h3><p>' + claim.criterion + '</p></div><span class="badge">Reviewable</span></li>'
    + '<li><div><h3>Leakage controls</h3><p>Check that the held-out prompts were excluded from development.</p></div></li>'
    + '<li><div><h3>Compute estimate</h3><p>Reconcile the proposed GPU hours with the supplier quote.</p></div></li></ul>'
    + '<div class="actions"><button class="primary" data-action="route">' + (state.routed ? 'Open review queue' : 'Route baseline claim') + '</button></div></section>'
    + '<div class="stack">' + milestone() + '<section class="panel"><h2>Tranche schedule</h2><ul class="list">'
    + '<li><div><h3>Seed · 15%</h3><p>Repository and compute quote</p></div><span class="amount">$97,500</span></li>'
    + '<li><div><h3>Month 3 · 35%</h3><p>Independent baseline reproduction</p></div><span class="amount">$227,500</span></li>'
    + '<li><div><h3>Month 9 · 50%</h3><p>Benchmark review and release</p></div><span class="amount">$325,000</span></li></ul></section></div></div>';
}

const batches = [178, 180, 176, 179];
let calculated = false;
function calculation() {
  const correct = batches.reduce((sum, n) => sum + n, 0);
  const percent = correct / 10;
  const gap = Math.abs(72 - percent);
  return correct + ' / 1,000 = ' + percent.toFixed(1) + '%. Reference 72.0%. Gap ' + gap.toFixed(1) + ' pp. ' + (gap <= 2 ? 'Within' : 'Outside') + ' the 2 pp tolerance.';
}
function reviewNotes(reviews) {
  return reviews.map(review => {
    const reviewer = reviewers.find(item => item.id === review.reviewer);
    return '<div class="review-item"><h3>' + reviewer.alias + ' · ' + review.verdict + '</h3><p class="rationale">' + escapeText(review.reason) + '</p></div>';
  }).join("");
}

function reviewQueue() {
  if (!state.routed) return '<section class="panel"><h2>No claim routed</h2><p>Route the baseline claim from the sample proposal to start review.</p><div class="actions"><button class="primary" data-action="route">Route baseline claim</button></div></section>';
  const available = reviewers.filter(item => !item.conflict && !state.reviews.some(review => review.reviewer === item.id));
  const options = available.map(item => '<option value="' + item.id + '">' + item.alias + ' · ' + item.specialty + '</option>').join("");
  const form = state.reviews.length >= 2 ? "" :
    '<form class="forms" id="review-form"><div class="form-grid"><label><span class="label">Reviewer</span><select name="reviewer" aria-label="Reviewer" required>' + options + '</select></label>'
    + '<label><span class="label">Verdict</span><select name="verdict" aria-label="Verdict" required><option value="">Choose a verdict</option>' + verdicts.map(v => '<option>' + v + '</option>').join("") + '</select></label></div>'
    + '<label><span class="label">Evidence note</span><textarea name="reason" aria-label="Evidence note" maxlength="280" rows="2" required placeholder="Explain what the artifact supports"></textarea></label>'
    + '<p class="note" id="form-error" role="alert" hidden></p><div><button class="primary" type="submit">Record review</button></div></form>';
  const submitted = state.reviews.length === 2 ? reviewNotes(state.reviews) : "";
  const history = state.history.map((reviews, index) =>
    '<details class="artifact"><summary>Round ' + (index + 1) + ' · Returned for review</summary>' + reviewNotes(reviews) + '</details>'
  ).join("");
  const sealed = state.reviews.length === 1 ? '<p class="note status-copy">First verdict hidden on this screen until the second reviewer submits.</p>' : "";
  return '<div class="layout"><section class="panel proposal-card"><p class="label">Review queue</p><h2>' + claim.name + '</h2>'
    + '<div class="task"><h3>What to verify</h3><p>' + claim.criterion + '</p></div>'
    + '<details class="artifact" open><summary>Inspect synthetic reproduction artifact</summary><p>Four batches of 250 held-out items. The reference run scored 720 of 1,000.</p><table class="batch"><caption>Reproduction run · correct answers</caption><thead><tr><th>Batch</th>' + batches.map((_, i) => '<th scope="col">' + (i + 1) + '</th>').join('') + '</tr></thead><tbody><tr><th scope="row">Correct</th>' + batches.map(n => '<td>' + n + '</td>').join('') + '</tr></tbody></table><button type="button" class="secondary" data-action="calculate">Recalculate from counts</button><p role="status" id="calculation" class="calc">' + (calculated ? calculation() : '') + '</p><details><summary>Inspect split provenance</summary><p>The sample run labels all four batches as held out. The applicant supplied no item IDs or split manifest. A reviewer can request these before accepting the claim.</p></details></details>'
    + history + sealed + form + (submitted ? '<div class="status-copy"><h3>Evidence record for the program officer</h3>' + submitted + '</div>' : '') + '</section><div class="stack">' + milestone()
    + '<section class="panel"><h2>Reviewer screening</h2><p>Affiliation screening excluded Reviewer A before a verdict could be recorded. Identities and artifacts are synthetic.</p><ul class="list">'
    + reviewers.map(item => '<li><div><h3>' + item.alias + '</h3><p>' + (item.conflict || item.specialty) + '</p></div><span class="badge ' + (item.conflict ? 'blocked' : 'ready') + '">' + (item.conflict ? 'Blocked' : 'Eligible') + '</span></li>').join("")
    + '</ul></section></div></div>';
}

const controls = [
  ["officers","Program officers",1,50,1,""],
  ["specialists","Specialist reviewers",10,1000,5,""],
  ["weeklyMinutes","Minutes per reviewer per week",10,90,5," min"],
  ["officerHours","Officer time per Sluice grant",2,30,1," hrs"],
];
function capacityView() {
  return '<div class="layout"><section class="panel"><h2>Annual review capacity</h2><p>Change staffing and effort to see where the review queue would bottleneck.</p>'
    + controls.map(([key, label, min, max, step, unit]) => '<label class="control"><span><strong>' + label + '</strong><output data-value="' + key + '">' + assumptions[key] + unit + '</output></span><input type="range" data-model="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + assumptions[key] + '"></label>').join("")
    + '</section><section class="panel"><h2>Estimated grants reviewed</h2><div class="model-result" id="capacity-result" aria-live="polite"></div><p>Illustrative assumptions: 1,600 review hours per officer per year, 40 officer hours per baseline grant, and four claims per Sluice grant with two 10-minute reviews each over 46 weeks.</p><details class="artifact"><summary>How would a grantmaker test this?</summary><p>Proposed pilot · A program officer selects ten past milestones with known outcomes. Specialists review redacted evidence without seeing the original decisions. Compare officer minutes per case, missed evidence gaps, and time waiting for a second reviewer. Include specialist recruitment and follow-up time before claiming a capacity gain.</p></details><details class="artifact"><summary>Where Sluice fits alongside existing tools</summary><dl class="fit-list"><dt>Alma Grants</dt><dd>Speeds up single-officer reading and drafting, but one officer still absorbs upfront technical vetting and post-grant verification.</dd><dt>Manifund</dt><dd>Scales smaller grants via regranters and community preference, but lacks conflict-screened specialist audits for large technical milestones.</dd><dt>Grantmaking.ai</dt><dd>Maps funding flows after awards are made; does not reduce technical vetting hours or gate tranche releases.</dd><dt>Sluice</dt><dd>Unbundles technical verification into 10-minute blinded specialist micro-checks tied directly to evidence-gated milestone tranches.</dd></dl></details></section></div>';
}
const compactDollars = new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", notation:"compact", maximumFractionDigits:2 });
function renderCapacity() {
  const result = capacity(assumptions);
  const bottleneck = result.officerLimit === result.reviewerLimit ? "Both teams are at capacity."
    : result.officerLimit < result.reviewerLimit ? "Officer time limits the queue." : "Specialist time limits the queue.";
  const maximum = Math.max(result.baseline, result.sluice);
  const sampleGrantUsd = 650000;
  document.querySelector("#capacity-result").innerHTML = '<div class="large">' + result.multiplier.toFixed(1) + '×</div>'
    + '<div>Baseline <strong>' + fmt(result.baseline) + '</strong> <span class="label">(' + compactDollars.format(result.baseline * sampleGrantUsd) + '/yr)</span></div><div class="bar baseline" aria-hidden="true"><span style="width:' + 100 * result.baseline / maximum + '%"></span></div>'
    + '<div>Sluice <strong>' + fmt(result.sluice) + '</strong> <span class="label">(' + compactDollars.format(result.sluice * sampleGrantUsd) + '/yr)</span></div><div class="bar" aria-hidden="true"><span style="width:' + 100 * result.sluice / maximum + '%"></span></div>'
    + '<p><strong>' + bottleneck + '</strong></p>'
    + '<p>Officer limit: ' + fmt(result.officerLimit) + ' · Specialist limit: ' + fmt(result.reviewerLimit) + '</p>';
}

function render() {
  const tab = ["proposal", "review", "capacity"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "proposal";
  document.body.dataset.view = tab;
  screen.className = tab === renderedTab ? "changed" : "view-enter";
  renderedTab = tab;
  document.querySelectorAll(".tabs a").forEach(link => {
    if (link.hash === "#" + tab) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector("#start-demo").textContent = state.routed ? "Open review queue" : "Try the sample review";
  document.querySelector("#count").textContent = state.routed && state.reviews.length < 2 ? "1" : "";
  screen.innerHTML = { proposal, review: reviewQueue, capacity: capacityView }[tab]();
  priorCount = state.reviews.length;
  if (tab === "capacity") renderCapacity();
}
function openReview() {
  location.hash = "review";
  update({ ...state, routed: true }, "Claim routed. Reviewer A was blocked due to a conflict.");
  const heading = screen.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus();
}
document.querySelector("#start-demo").addEventListener("click", openReview);
screen.addEventListener("click", event => {
  const action = event.target.closest("button")?.dataset.action;
  if (action === "calculate") {
    calculated = true;
    document.querySelector("#calculation").textContent = calculation();
  }
  if (action === "route") openReview();
  if (action === "approve" && status(state) === "ready") {
    update({ ...state, approved: true }, "Simulated milestone approved.");
    const heading = screen.querySelector(".decision h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  if (action === "revise" && status(state) === "escalated") {
    update(startRound(state), "New round started. Previous notes are available in the review queue.");
    if (location.hash !== "#review") location.hash = "review";
    else screen.querySelector("#review-form select")?.focus();
  }
  if (action === "copy-receipt") {
    const button = event.target.closest("button");
    const payload = JSON.stringify(buildDecisionReceipt(state), null, 2);
    navigator.clipboard?.writeText(payload).then(() => {
      if (button) button.textContent = "Copied JSON record";
      announcement.textContent = "Decision record copied to clipboard.";
    }).catch(() => {
      announcement.textContent = "Clipboard unavailable in this browser context.";
    });
  }
});
screen.addEventListener("submit", event => {
  if (event.target.id !== "review-form") return;
  event.preventDefault();
  try {
    const next = record(state, Object.fromEntries(new FormData(event.target)));
    update(next, "Review recorded. " + labels[status(next)] + ".");
    const focus = document.querySelector("#review-form select") ?? screen.querySelector(".panel h2");
    if (focus.tagName === "H2") focus.tabIndex = -1;
    focus.focus();
  } catch (error) {
    const target = document.querySelector("#form-error");
    target.hidden = false;
    target.textContent = error.message;
  }
});
screen.addEventListener("input", event => {
  const key = event.target.dataset.model;
  if (!key) return;
  assumptions[key] = Number(event.target.value);
  screen.querySelector('[data-value="' + key + '"]').textContent = assumptions[key] + controls.find(row => row[0] === key)[5];
  renderCapacity();
});
document.querySelector("#reset").addEventListener("click", () => {
  calculated = false;
  Object.assign(assumptions, defaults);
  location.hash = "proposal";
  update(empty(), "Demo reset.");
  window.scrollTo(0, 0);
});
window.addEventListener("hashchange", () => {
  if (location.hash.slice(1) !== renderedTab) render();
});
render();
