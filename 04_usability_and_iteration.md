# 04. Usability testing and iteration

**Two people tried the prototype in informal sessions.** My brother (Tester 1) found an amount entry problem. A friend (Tester 2) flagged an approval problem in an early prototype. The three [research interviews](01_user_research.md) were separate.

I used automated Chrome checks with the guide hidden (append `?guide=off` to the [live prototype URL](README.md#try-the-prototype)) to verify the fixes and capture the screenshots below. The mobile checks at 390 × 844 pixels also uncovered a problem with Undo.

## 1. Tester 1 found that a comma could change the amount

**Tester report** — My brother entered `7,90` and saw **$790.00**. The browser test reproduced this on Kestrel's unreadable invoice.

**Before** — The parser removed every comma. It saved $790.00 and offered to approve that amount. If the reviewer meant $7.90, the recorded amount was 100 times too high.

**Change** — Check the placement of commas before removing them. Keep the typed value on screen and ask for a decimal point for cents. Leave the invoice out of the totals until the amount is valid.

**Automated retest** — `7,90` stayed in the field with a correction prompt. The form also rejected zero, a negative value, malformed thousands separators and more than two decimal places. It accepted `$1,234.50`.

| Before | After |
|---|---|
| ![The app offers to approve 790 dollars after the ambiguous entry](assets/amount-mobile-before.png) | ![The original entry stays visible with instructions to use a decimal point](assets/amount-mobile-after.png) |

## 2. Tester 2 flagged a way to skip vendor review

**Tester report** — In an early version, my friend noticed that a Finance Director could approve an invoice while a price mismatch still needed a vendor response. That meant a decision about spending authority could also clear a question about the price.

**Change** — I routed every approval through [the same check](prototype/app.js#L86). The Finance Director can clear the Ops Manager's amount limit only. An unresolved purchase order mismatch blocks both the handoff and approval.

**Evidence** — The earliest saved version of the project already includes this check. The original behaviour is based on the tester's report. No screenshot of the earlier version is available in the project.

**Automated retest** — Halden's $1,840 invoice was 9.5% above the $1,680 purchase order. Under the August policy, this exceeded both the 2% tolerance and the Ops Manager's $1,000 limit. Switching to Finance Director offered no way to approve it. After the simulated vendor supplied a corrected $1,680 invoice, the Ops Manager could send it to the Finance Director for approval. The log recorded the decision against the replacement invoice.

Both screenshots show the fixed prototype at different steps of the same review.

| Price mismatch open | Price corrected, amount still above the limit |
|---|---|
| [![Halden requires a vendor response under the August policy](assets/halden-vendor-review.png)](assets/halden-vendor-review.png) | [![The Finance Director can review Halden's corrected invoice](assets/halden-director-review.png)](assets/halden-director-review.png) |

## 3. A mobile browser check found that Undo was out of view

**Task** — Approve Northgate Courier for $312.40, open the decision log and undo the approval.

**Before** — Undo was in the last column of a wide table. Its left edge was 904 pixels from the left of a 390-pixel screen. The reviewer had to scroll sideways to find it.

**Change** — The log now shows the last decision, invoice number, vendor and amount above the table. The reviewer can see which decision the button will undo.

**Automated retest** — The button spans pixels 33 to 357 on the same screen. Clicking it restored the previous state and left the reversal in the log.

| Before | After |
|---|---|
| ![The log table extends beyond the right edge and Undo is off screen](assets/log-mobile-before.png) | ![The Northgate approval and Undo last decision appear above the checks](assets/log-mobile-after.png) |

## Limits of the tests

These informal sessions exposed specific errors. We still need to see how finance managers handle ambiguous amounts and conflicting rules in their own work.
