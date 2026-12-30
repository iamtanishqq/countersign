# Countersign: an invoice checker that shows its work

**By Tanishq Arya**

AntBox Product Intern Assignment — The Week-3 AI Trust Cliff

Persona: SMB Finance and Ops Managers who review vendor invoices.

## The idea

AI invoice tools can sound sure about a wrong total. People then either trust them blindly or go back to rechecking everything.

We think people will put up with an AI that sometimes gets things wrong, as long as they can see what it checked and know where to look themselves.

Countersign sorts a batch of invoices into **Ready to approve**, **Needs you** and **Can't read**. You can see where every amount came from, and each decision goes into a log.

The trade-off is more false alarms, which we accept so that we miss fewer real errors. A person still approves every invoice, so checking gets faster but doesn't go away.

![Countersign showing that Meridian's lines add up to $955 while its total says $1,055](assets/countersign-invoice-review.png)

## Try the prototype

[Open the live prototype](https://iamtanishqq.github.io/countersign/prototype/)

To run a downloaded copy, open `prototype/index.html` in a browser. No installation is needed.

It takes about 5 minutes. After step 1, a yellow guide at the top of the app links to the main screens.

1. Click **Try 6 sample invoices** to see the sorted queue.
2. Open **Northgate Courier**. Three checks pass, and the fourth says there is no purchase order to compare. Each amount has a picture next to it, cut from the invoice. Select one to see it on the page.
3. Open **Kestrel**, a scan we can't read. Type the amount, or ask for a clearer copy.
4. Open **Brightline**, where two invoices look like the same order. Keep one, or say they are separate.
5. Open **Halden**, where two policies disagree. Your choice applies to the whole batch, and the app says so. If you pick January, the Ops Manager can approve it. If you pick August, it goes back to the vendor and then to the Finance Director. You can play both roles.
6. If you played the Finance Director, switch back to **Ops Manager**. Open **Meridian**, correct $1,055.00 to $955.00 and approve it. Open the **Decision log** to see the correction and approval. You can undo the last decision from the top of the log.
7. Decide the rest to see the batch summary, with what you approved and what you kept out of payment.

**Start over** in the yellow bar resets everything.

If you want to try to break it, enter $999.00 on Meridian and keep it. The app lets you, but it keeps showing the mismatch.

The invoices are made up. The AI reading and the vendor's replies are simulated, while the checks, totals and log respond to what you click.

## Files

| | File | What's inside |
|---|---|---|
| A | [01_user_research.md](01_user_research.md) | Three calls, quotes from written follow-ups and two assumptions that changed |
| B | [02_competitive_teardown.md](02_competitive_teardown.md) | ChatGPT and Notion AI tested on the same two invoice tasks |
| C | [03_prd_and_strategy.md](03_prd_and_strategy.md) | 3 features, 4 cuts, the failure matrix (with 2 Stretch cases) and trade-offs |
| D | [prototype/](prototype/) | The web app. It needs no install. |
| D | [04_usability_and_iteration.md](04_usability_and_iteration.md) | Two testers' findings, before-and-after screenshots and verification of the approval rules |
| E | [05_metrics_and_experiment.md](05_metrics_and_experiment.md) | Metrics, the ship-or-kill rule and the full staged rollout (Stretch) |

The stretch work covers two extra failure cases, a staged rollout and two informal usability tests. Screenshots and test invoices are in [assets/](assets/).

## How AI was used

I conducted the interviews and personally tested ChatGPT and Notion AI on both tasks. I used AI to help build and test the prototype and edit the submission. [Research notes](01_user_research.md) explain how the participants provided their written quotes.
