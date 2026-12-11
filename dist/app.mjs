import { capacity, claim, empty, record, restore, reviewers, status, verdicts } from "./model.mjs";

const screen = document.querySelector("#screen");
const announcement = document.querySelector("#announcement");
const storageKey = "sluice-demo-v1";
let state = empty();
try { state = restore(JSON.parse(localStorage.getItem(storageKey))); } catch {}
const assumptions = { officers: 10, specialists: 100, weeklyMinutes: 30, officerHours: 6 };
const labels = { hold: "Hold", ready: "Ready for approval", escalated: "Needs officer review", approved: "Approved in demo" };
const copy = {
  hold: "Two eligible reviewers must independently verify the claim.",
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
  return '<section class="panel"><div class="section-title"><h2>Milestone decision</h2><span class="badge ' + phase + '" role="status">' + labels[phase] + '</span></div>'
    + '<p class="label">Month 3 · Baseline reproduction</p><div class="large">' + dollars.format(227500) + '</div><p>' + copy[phase] + '</p>'
    + (phase === "ready" ? '<div class="actions"><button class="primary" data-action="approve">Approve simulated milestone</button></div>' : '')
    + (phase === "escalated" ? '<div class="actions"><button class="secondary" data-action="revise">Start a new review round</button></div>' : '') + '</section>';
}

function proposal() {
  return '<div class="layout"><section class="panel"><div class="section-title"><h2>Frontier evaluation suite</h2><span class="badge">Sample proposal</span></div>'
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

function reviewQueue() {
  if (!state.routed) return '<section class="panel"><h2>No claim routed</h2><p>Route the baseline claim from the sample proposal to start review.</p><div class="actions"><button class="primary" data-action="route">Route baseline claim</button></div></section>';
  const available = reviewers.filter(item => !item.conflict && !state.reviews.some(review => review.reviewer === item.id));
  const options = available.map(item => '<option value="' + item.id + '">' + item.alias + ' · ' + item.specialty + '</option>').join("");
  const form = state.reviews.length >= 2 ? "" :
    '<form class="forms" id="review-form"><label><span class="label">Reviewer</span><select name="reviewer" aria-label="Reviewer" required>' + options + '</select></label>'
    + '<label><span class="label">Verdict</span><select name="verdict" aria-label="Verdict" required><option value="">Choose a verdict</option>' + verdicts.map(v => '<option>' + v + '</option>').join("") + '</select></label>'
    + '<label><span class="label">Evidence note</span><textarea name="reason" aria-label="Evidence note" maxlength="280" rows="2" required placeholder="Explain what the artifact supports"></textarea></label>'
    + '<p class="note" id="form-error" role="alert" hidden></p><div><button class="primary" type="submit">Record review</button></div></form>';
  const submitted = state.reviews.map(review => {
    const reviewer = reviewers.find(item => item.id === review.reviewer);
    return '<div class="review-item"><h3>' + reviewer.alias + ' · ' + review.verdict + '</h3><p class="rationale">' + escapeText(review.reason) + '</p></div>';
  }).join("");
  return '<div class="layout"><section class="panel"><div class="section-title"><h2>' + claim.name + '</h2><p>' + state.reviews.length + ' of 2 recorded</p></div>'
    + '<div class="task"><h3>What to verify</h3><p>' + claim.criterion + '</p></div>'
    + '<details class="artifact" open><summary>Inspect synthetic reproduction artifact</summary><dl><dt>Artifact</dt><dd><code>' + claim.evidence.artifact + '</code></dd><dt>Reference</dt><dd>' + claim.evidence.reference + '</dd><dt>Reproduced</dt><dd>' + claim.evidence.reproduction + '</dd><dt>Difference</dt><dd>' + claim.evidence.difference + '</dd></dl></details>'
    + form + (submitted ? '<div class="status-copy"><h3>Recorded verdicts</h3>' + submitted + '</div>' : '') + '</section><div class="stack">' + milestone()
    + '<section class="panel"><h2>Reviewer screening</h2><p>Reviewer-facing artifacts use aliases. This demo screens the synthetic profiles for a declared affiliation conflict.</p><ul class="list">'
    + reviewers.map(item => '<li><div><h3>' + item.alias + '</h3><p>' + (item.conflict || item.specialty) + '</p></div><span class="badge ' + (item.conflict ? 'blocked' : 'ready') + '">' + (item.conflict ? 'Blocked' : 'Eligible') + '</span></li>').join("")
    + '</ul></section></div></div>';
}

const controls = [
  ["officers","Program officers",1,30,1,""],
  ["specialists","Specialist reviewers",10,500,5,""],
  ["weeklyMinutes","Minutes per reviewer per week",10,90,5," min"],
  ["officerHours","Officer time per Sluice grant",2,30,1," hrs"],
];
function capacityView() {
  return '<div class="layout"><section class="panel"><h2>Annual review capacity</h2><p>Change staffing and effort to see where the review queue would bottleneck.</p>'
    + controls.map(([key, label, min, max, step, unit]) => '<label class="control"><span><strong>' + label + '</strong><output data-value="' + key + '">' + assumptions[key] + unit + '</output></span><input type="range" data-model="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + assumptions[key] + '"></label>').join("")
    + '</section><section class="panel"><h2>Estimated grants reviewed</h2><div class="model-result" id="capacity-result" aria-live="polite"></div><p>Illustrative assumptions: 1,600 review hours per officer per year, 40 officer hours per baseline grant, and four claims per Sluice grant with two 10-minute reviews each over 46 weeks.</p></section></div>';
}
function renderCapacity() {
  const result = capacity(assumptions);
  const maximum = Math.max(result.baseline, result.sluice);
  document.querySelector("#capacity-result").innerHTML = '<div class="large">' + result.multiplier.toFixed(1) + '×</div>'
    + '<div>Baseline <strong>' + fmt(result.baseline) + '</strong></div><div class="bar baseline" aria-hidden="true"><span style="width:' + 100 * result.baseline / maximum + '%"></span></div>'
    + '<div>Sluice <strong>' + fmt(result.sluice) + '</strong></div><div class="bar" aria-hidden="true"><span style="width:' + 100 * result.sluice / maximum + '%"></span></div>'
    + '<p>Officer limit: ' + fmt(result.officerLimit) + ' · Specialist limit: ' + fmt(result.reviewerLimit) + '</p>';
}

function render() {
  const tab = ["proposal", "review", "capacity"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "proposal";
  document.querySelectorAll(".tabs a").forEach(link => {
    if (link.hash === "#" + tab) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector("#count").textContent = state.routed && state.reviews.length < 2 ? "1" : "";
  screen.innerHTML = { proposal, review: reviewQueue, capacity: capacityView }[tab]();
  if (tab === "capacity") renderCapacity();
}
screen.addEventListener("click", event => {
  const action = event.target.closest("button")?.dataset.action;
  if (action === "route") {
    update({ ...state, routed: true }, "Claim routed. Reviewer A was blocked due to a conflict.");
    location.hash = "review";
  }
  if (action === "approve" && status(state) === "ready") update({ ...state, approved: true }, "Simulated milestone approved.");
  if (action === "revise" && status(state) === "escalated") update({ ...empty(), routed: true }, "New review round started.");
});
screen.addEventListener("submit", event => {
  if (event.target.id !== "review-form") return;
  event.preventDefault();
  try {
    const next = record(state, Object.fromEntries(new FormData(event.target)));
    update(next, "Review recorded. " + labels[status(next)] + ".");
    const focus = document.querySelector("#review-form select") ?? screen.querySelector(".panel h2");
    if (focus.tagName === "H2") focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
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
  update(empty(), "Demo reset.");
  location.hash = "proposal";
});
window.addEventListener("hashchange", render);
render();
