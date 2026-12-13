# Sluice

Would you sign off on a $227,500 grant milestone? This interactive prototype for Mangrove Grantmaking 50x lets a program officer delegate a reproducibility check to two specialists, compare their evidence, and decide whether to approve a simulated payment.

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and open [Sluice](http://127.0.0.1:8000). The app uses browser modules and has no build step.

## Try both outcomes

1. Choose **Try the sample review**. Reviewer A is excluded because they work at the applicant’s lab.
2. Recalculate the four batches. The sample scored 713 out of 1,000, within two percentage points of the 72% reference.
3. Inspect split provenance. The sample lacks the item list needed to check for overlap with development data.
4. As B, record **Verified** with the numerical result. As C, choose **Needs revision** and request the list. The officer sees both notes and the milestone stays on hold.
5. Start a new round. Expand the prior round to see the original objection. For the alternative scenario, enter two verified verdicts and approve the simulated milestone. The sample evidence stays fixed across rounds.

## Capacity and limits

The capacity model takes the smaller of officer and specialist throughput. Under the illustrative defaults, ten officers could handle 2,666 grants a year and 100 specialists could cover 1,725. The comparison baseline is 400. These are estimates. A retrospective pilot would measure officer time, reviewer delays and missed evidence gaps.

All roles run in one browser. Local storage retains review notes until reset. The interface hides the first current verdict until the second arrives. A production system would need authenticated reviewers, private submissions and independently verified affiliations. All funding actions are simulated.
