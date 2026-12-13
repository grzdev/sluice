# Sluice

**Conflict-screened atomic-claim review and evidence-gated milestone tranches for high-scale AI safety grantmaking.**

- **Live Prototype:** https://sluiice.netlify.app/
- **Event:** Mangrove Grantmaking 50x — Track B (*Evaluate*) with Track C (*Distribute*) milestone gating

---

## The Root Bottleneck (Why 50× Capital Breaks Today's Grantmaking)

If AI safety philanthropy grows 10×–50× over the next few years, a growing constraint may be the availability of qualified technical program officers.

Funders such as Open Philanthropy / Coefficient Giving, LTFF, and SFF already operate near capacity. Simply hiring more full-time technical grantmakers has a hard ceiling: it cannibalizes the exact pool of senior researchers already needed for frontier safety work and technical mentorship (e.g. MATS).

Yet most grantmaking still bundles two very different tasks onto one person:
1. **Strategic synthesis & portfolio judgment** (which only a program officer can do), and
2. **Atomic technical verification** (checking whether a baseline actually reproduces, whether held-out splits leaked, or whether a compute budget matches spot quotes).

Because those tasks stay bundled into monolithic ~40-hour upfront proposal reviews and lump-sum checks, program officers either spend weeks trying to reach 99% certainty before writing a check, or ship large grants with weak post-grant verification.

---

## The Sluice Intervention

Sluice unbundles grant evaluation into two coupled mechanisms:

1. **10-Minute Blinded Atomic-Claim Micro-Reviews:** Senior researchers will not leave labs to become full-time program officers, but hundreds of domain specialists *can* spend 10–30 minutes per week checking one narrow, falsifiable claim against a concrete artifact.
   - **Affiliation / COI Screening:** Conflicted reviewers (e.g. same lab as the applicant) are blocked before a verdict can be recorded.
   - **Sealed Independent Verdicts:** The first reviewer's verdict stays hidden until the second eligible reviewer submits, preventing anchoring.
2. **Evidence-Gated Milestone Tranches (`15% / 35% / 50%`):** Instead of betting 100% upfront after a 40-hour review, the funder issues a fast 15% seed tranche and gates larger tranches (e.g. `$227,500` at Month 3) on two independent verified verdicts. Any disagreement escalates to the program officer with both rationales preserved across rounds, and every decision can be exported as a structured JSON audit record.

---

## Where Sluice Fits Alongside Existing Tools

| Tool | Primary Focus | How Sluice Complements It |
| :--- | :--- | :--- |
| **Alma Grants** | Accelerating grantmaker reading and decision workflows. | Offloads narrow technical claim verification to external specialists rather than keeping it on the program officer. |
| **Manifund** | Regranting and crowd-informed grant distribution. | Focuses on structured, conflict-screened verification of technical milestones for larger grants. |
| **Grantmaking.ai** | Transparency into how much funding initiatives have received. | Operates upstream during milestone evidence checks before tranche release. |
| **Sluice** | **Conflict-screened atomic-claim review and evidence-gated milestone tranches.** | Keeps funding accountability with the program officer while distributing narrow technical checks. |

---

## Interactive Walkthrough (Try Both Outcomes)

Open **[sluiice.netlify.app](https://sluiice.netlify.app/)** (no login or backend required):

1. Click **Try the sample review**. Notice **Reviewer A** is automatically blocked because of a current affiliation with the applicant's lab.
2. Under **Inspect synthetic reproduction artifact**, click **Recalculate from counts**. The four held-out batches total `713 / 1,000 = 71.3%` — within the `2 pp` tolerance of the `72.0%` reference.
3. Expand **Inspect split provenance**. The applicant supplied no item IDs or split manifest, making overlap with development data impossible to rule out.
4. **Escalation path (Round 1):**
   - Submit **Reviewer B** → `Verified` (numbers match within `0.7 pp`). Notice the verdict is sealed until the second review arrives.
   - Submit **Reviewer C** → `Needs revision` (request the held-out item IDs / split manifest).
   - Both notes unseal for the program officer and the `$227,500` milestone moves to **Needs officer review** (`Hold`). You can click **Copy decision record** to export the structured JSON evidence log.
5. **Approval path (Round 2):**
   - Click **Start a new review round**. Round 1's objection stays preserved in collapsible history.
   - Submit two **Verified** verdicts from eligible reviewers → the milestone becomes **Ready for approval** → click **Approve simulated milestone** and copy the final JSON decision record.
6. Switch to **Capacity model** to test where the queue actually bottlenecks (officer hours vs. specialist minutes) across 10×–50× scaling scenarios.

---

## Capacity Math & Retrospective Pilot Design

The capacity tab models throughput conservatively as the minimum of officer capacity and specialist capacity:

```text
baseline       = floor((officers * 1,600) / 40)
officerLimit   = floor((officers * 1,600) / officerHours)
reviewerLimit  = floor((specialists * weeklyMinutes * 46) / (4 claims * 2 reviews * 10 min))
sluiceCapacity = min(officerLimit, reviewerLimit)
```

Under the illustrative assumptions (`1,600` officer review hours/yr, `40` officer hours per baseline grant, `4` claims × `2` reviews × `10` min per Sluice grant over `46` weeks, with `10` officers and `30 min/wk` per specialist):

| Scenario | Officer Limit | Specialist Limit | Sluice Reviews / Yr | Multiplier vs. 400 Baseline |
| :--- | :---: | :---: | :---: | :---: |
| Default (`100` specialists, `6` officer hrs) | `2,666` | `1,725` | **`1,725`** | **`4.3×`** (specialist-bound) |
| Larger bench (`500` specialists, `6` officer hrs) | `2,666` | `8,625` | **`2,666`** | **`6.7×`** (officer-bound) |
| Larger bench + leaner PO synthesis (`500` specialists, `4` officer hrs) | `4,000` | `8,625` | **`4,000`** | **`10.0×`** (officer-bound) |
| Simulator upper bound (`500` specialists, `2` officer hrs) | `8,000` | `8,625` | **`8,000`** | **`20.0×`** (officer-bound) |

These figures measure **grants reviewed**, not dollars awarded, and all time inputs (`40` hrs, `10` min) are illustrative assumptions to be calibrated empirically. Increasing specialist supply alone hits the officer-time ceiling (`6.7×` at `6` officer hrs); reaching `10×–20×` requires both a larger specialist bench and reducing per-grant officer synthesis hours.

### Economic Feasibility (Paid Specialist Network)
To reduce dependence on sustained volunteer participation, Sluice proposes paid specialist reviews. An illustrative micro-review stipend (for example, `$50–$100` per verified 10-minute check) costs `$400–$800` for an 8-review grant (`4` claims × `2` reviewers) — roughly `0.06%–0.12%` of a `$650,000` grant — allowing active researchers to contribute 20–30 minutes/week without leaving their research roles.

### How a Grantmaker Would Test This (Before Deploying Real Money)
A 4-week retrospective pilot:
1. Select **10 completed milestones** with known outcomes.
2. Have independent specialists review redacted evidence artifacts blind to the original funding decisions.
3. Measure actual **officer minutes saved**, **evidence gaps caught vs. missed**, **wall-clock wait time for the second verdict**, and **specialist recruitment / coordination overhead** before claiming real-world throughput gains.

---

## Run & Test Locally

Zero build step and zero external dependencies (native ES modules + Node's built-in test runner):

```bash
# Run unit tests (COI blocking, sealed-round invariants, storage tamper protection, capacity math)
npm test

# Serve locally
npm run serve
# or: python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Then open `http://127.0.0.1:8000`.

---

## Scope, Limitations & Transparency

- **Prototype scope:** All roles run in one browser tab with `localStorage` persistence; all evidence artifacts, reviewer identities, and `$227,500` payment actions are simulated.
- **Production requirements:** A live deployment would require authenticated reviewer accounts, private artifact storage with access logging, independently verified affiliation/co-author graphs, and audit-signed payout triggers.
- **AI-assisted build disclosure:** ChatGPT and Antigravity were used to assist with prototype development, interface design, capacity modelling, automated testing, documentation, and demo video production, and ElevenLabs was used for synthetic narration. The author (`@grzdev`) directed the project scope and iteratively refined the proposed intervention and its assumptions.
