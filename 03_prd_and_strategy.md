# 03. PRD and strategy

We're betting that people will keep using an AI that sometimes gets things wrong, as long as they can see what it checked and know where to look.

We based this choice on [three interviews](01_user_research.md) and [tests of ChatGPT and Notion AI](02_competitive_teardown.md). All three participants kept using an AI tool after a mistake. What changed was how they checked its answers.

## 1. Focus

### Target segment

Our user is an Ops or Finance Manager at a small company who reviews vendor invoices alone. If a wrong invoice gets paid, they have to explain it.

| | Who we mean | Status |
|---|---|---|
| Company | 20 to 100 people, no accounts payable team | Our guess |
| Volume | 50 to 150 vendor invoices a month | Our guess |
| Documents | PDFs and scans that arrive by email, some with a purchase order | Our guess |
| Tools today | A shared inbox, a spreadsheet and accounting software | Our guess |
| Approval | One manager with a limit, then one Finance Director | Our guess |
| Pain | Checking can consume the time saved by a quick answer | P1 estimated the checking time. P2 and P3 described the cost of verifying and correcting results in other tasks. |

We'd check these guesses in the next interviews. Volume comes first, because it decides whether the product is worth paying for.

For now we're leaving out companies with an accounts payable team, companies whose invoices already arrive as structured data, and anyone with only a handful of invoices a month.

### Job to be done

> When a batch of vendor invoices arrives, I want to know which ones are safe to approve and which need me, so I can clear them quickly without paying a wrong amount.

### Which cause we fix first

| Cause in the brief | Priority | Why |
|---|---|---|
| Nobody knows when to check | 1. Main focus | P1 spends 5 to 10 minutes checking what AI produces in about 2. P2 says the slowest part of a new AI tool is learning what can safely be left to it. In our test, ChatGPT called a wrong total "Confirmed", so the manager had no reason to look. |
| Trust collapses after a mistake | 2. Follows from the first | P3 started asking for the reasoning behind a fix and checking it against the source. P1 reduced use of a tool that made hidden assumptions. That makes a visible explanation and a way to correct a result worth testing. |
| Value comes too slowly | 3. Keep it simple | Reading a PDF already works on day 1. We protect that by requiring no integrations. |

### How we'll know the bet is right

The median time a manager spends reviewing an invoice should fall by 30% within 4 weeks of Assisted Review, compared with the same company's time in Shadow Mode, while silent errors stay below 1%. If people see the checks and still recheck everything, we were wrong. The full set of metrics is in [05](05_metrics_and_experiment.md).

## 2. Sprint scope: 3 features

The first release accepts PDFs and images, in English, in one currency, with one purchase order per invoice. The policy has two fields: the approval limit and the allowed price difference. AI fills them in from the document and the manager confirms them. Anything else goes to "Can't read".

### Feature 1: Checked invoice card

Every invoice shows its key amounts, where each one came from, and which checks ran.

| Check | How it works |
|---|---|
| Lines add up to the total | Plain arithmetic |
| Not a duplicate | Flags two invoices from a similar vendor name if at least two of these match: invoice number, total, items |
| Matches the purchase order | Compares quantity, unit price and total separately, so 200 at $8.40 doesn't pass for 400 at $4.20 |
| Within approval limit | Compares the total with the limit in the uploaded policy |

- AI reads the documents and ordinary code does the checks, so the sums don't depend on a model's guess.
- Each check shows **Passed**, **Needs you**, **Overridden** or **Couldn't check**. We don't show a confidence percentage.
- If a manager accepts a problem, it still doesn't count as a pass. Say the invoice shows $1,055, the lines add up to $955 and the manager accepts $999. The card says so and keeps showing the $44 difference.
- Every amount has a small picture beside it, cut from the invoice, so the manager can compare the two without opening the file.
- Done when: clicking any amount shows its place on the source page, and the card counts only the checks that passed. Northgate shows "3 checks passed" and "No PO to compare", never "All checks passed".

ChatGPT missed a $100 error while showing two correct warnings. P3 said she would want to see the calculation before trusting a bill. On Meridian, the manager can compare $640 + $220 + $95 with the printed $1,055 and see the $100 gap.

### Feature 2: Sorted review queue

Invoices land in three groups: **Ready to approve**, **Needs you** and **Can't read**. Each group has its own total.

- With our 6 test invoices, Ready is $312.40 (1 invoice), Needs you holds the Brightline pair, Meridian and Halden, and Can't read holds Kestrel. Once the manager picks the real Brightline invoice, Ready becomes $798.40.
- Invoices approved against a flag sit in their own group, **Ready, with an exception**, and never in the Ready total.
- Two more groups hold invoices that depend on someone else: **Waiting for vendor** and **Waiting for Finance Director**.
- Inside each group, the earliest due date comes first, and overdue invoices are labelled.
- Day 1 starts with "Upload invoices" or "Try 6 sample invoices". There is nothing to set up or connect.
- Done when: a new user reaches a sorted queue in under 2 minutes, and no total mixes safe and doubtful invoices.

Both tools we tested led with $1,853.40, a number that included a doubtful invoice.

### Feature 3: Decide and record

The manager can **approve**, **correct**, **hold for the vendor** or **reject** each invoice. Every decision is saved with who, when, what changed and why. Approvals also save the policy in force and the result of each check at that moment.

- Nobody can skip a rule. Under the August policy, a price difference above 2% goes back to the vendor. The Finance Director can clear the approval limit, but not that rule.
- Copying a message is logged as copied. It counts as sent only when the manager says they sent it.
- A track record shows how each check is doing, for example: "Duplicate check: you agreed with 9 of 10 flags."
- When nothing is left to decide, a summary shows how much was approved, kept out of payment and still on hold.
- Undoing a decision adds a new entry, so nothing is erased.
- Approving does not pay the vendor.
- Done when: every decision appears in the log immediately, and the log can be downloaded as a CSV.

When we overrode ChatGPT and Notion AI, neither saved the decision.

### Who can say which policy applies

The policy decides what a manager is allowed to approve, so the manager shouldn't be the only person choosing it.

| Situation | What the product does |
|---|---|
| Two policies disagree | Invoices affected by the difference are held until someone chooses. The rest carry on. |
| The manager picks the newer policy | It applies to every undecided invoice in the batch, after a screen that says so |
| The manager picks an older policy | The Finance Director has to confirm it, because an older policy may allow more |
| Nobody knows | The stricter rules apply, and the log says the policy wasn't confirmed |
| The policy changes later | Decisions already made keep the policy they were made under |

In the prototype, the manager can pick January without that confirmation, so reviewers can try both paths. The screen says the real product would need it, and the log records January as the older policy.

### Can two engineers build this in 4 weeks?

Two people for 4 weeks is 40 working days. These are our own planning estimates and an engineer should review them.

They assume a hosted service to read documents (so we don't train a model), a hosted database and file storage, and the Copilot's existing sign-up and login. If any of these is missing, the plan doesn't fit.

| Work | AI Engineer | Full-Stack Engineer |
|---|---|---|
| Feature 1: read documents, run checks, show sources | 10 | 4 |
| Feature 2: queue, upload, samples | 1 | 6 |
| Feature 3: decisions, vendor hold, log, track record | 1 | 6 |
| Test set of labelled invoices, Shadow Mode | 5 | 1 |
| Buffer | 3 | 3 |
| Total | 20 | 20 |

| Week | AI Engineer | Full-Stack Engineer | They depend on each other for |
|---|---|---|---|
| 1 | Read supported documents | Upload, samples, queue | One agreed invoice format, fixed by day 2 |
| 2 | Sum, duplicate and PO checks | Invoice card with sources | The position of each amount on the page |
| 3 | Unreadable cases, policy fields | Decisions, vendor hold, log | The list of check results the log must save |
| 4 | Labelled test set, error review | Shadow Mode, fixes, release | A working version by day 16 |

The Full-Stack Engineer works with fixed sample data until week 2, so a delay in reading documents doesn't stop the screens.

If we fall behind, we cut the batch summary first, then the track record display, then CSV download, then the PO check. The source links, the arithmetic check and the log stay whatever happens.

## 3. Anti-roadmap: 4 things we cut

| Attractive feature | Why it's tempting | Why we cut it | When we'd reconsider |
|---|---|---|---|
| Automatic approval or payment | The biggest time saving | A wrong payment is hard to reverse. All three participants wanted a person to control financial decisions. P3 explicitly ruled out AI approving or transferring money. | Revisit approval only after the safety pilot and explicit agreement from finance managers. Payment stays outside Countersign. |
| Accounting software integrations | Removes retyping | Effort. Every system needs its own login, field mapping and support. It also slows down day 1. CSV download covers the basics. | When users stay but say retyping is their main complaint |
| Chat assistant | Looks impressive in a demo | User evidence. In our tests, warnings got buried in long replies and decisions were lost in the chat. | If users often ask questions the card can't answer |
| AI that changes its own rules from corrections | "It learns from you" | Risk. One wrong correction could quietly weaken a check. P1 left a tool that made hidden assumptions. | When we can show a proposed rule and ask before using it |

## 4. AI failure matrix

| Situation | UX pattern | Exact microcopy | Fallback | Feedback signal |
|---|---|---|---|---|
| **Low confidence or unclear input.** Kestrel's scan is half unreadable. | The amount stays blank, never guessed. The blurred area is shown beside an empty box. The invoice is left out of every total. | **"We can't read the total on this invoice."** "It isn't included in any total. Type the amount from the original, or ask Kestrel for a clearer copy." `Enter amount` `Ask for a clearer copy` | The manager types the amount, or holds the invoice until the vendor replies. A typed amount is labelled "Entered by you", and the approval is saved as an exception because the lines couldn't be checked. | Which field was unreadable, the amount entered, and the file type |
| **Sources conflict.** The January policy allows $2,000. The August policy allows $1,000. | Both rules appear side by side above the recommendation, with dates and the effect on this invoice. | **"Your two policies disagree."** "This invoice is $1,840.00, 9.5% over the purchase order. Which policy is in force?" Each policy card says what it allows, for example "You can approve up to $1,000." `Use August 2026` `Use January 2026` `I'm not sure` Then: "Apply the August 2026 policy to this batch?" `Apply to this batch` | "I'm not sure" keeps the invoice on hold and applies the stricter limit. | Which policy was chosen, by whom, and how often policies conflict |
| **User overrides the AI.** The manager says a flagged duplicate is a real second order. | One click to override, then one short reason. The AI doesn't argue. The original flag stays visible as "Overridden". | **"What did we get wrong?"** "We'll treat these as two separate invoices. Your answer won't change future checks automatically." `Separate orders` `Wrong vendor match` `Other` or `Skip this`. Then: "Got it. We'll treat these as two separate invoices." | The manager can undo it from the log. If they skip the reason, the override still works. | Override reason, which check was wrong, and time taken to decide |
| **High-stakes action that can't be undone.** Approving Halden's $1,840 invoice, the last step before it is paid. | No one-click or bulk approval above $1,000. Each rule is a separate step, and no role can skip one. The final button repeats the amount and the vendor. | **"This must go back to the vendor first."** "$1,840.00 is $160.00 (9.5%) over PO-1187. It is also above your $1,000 limit." "Nobody can approve it before step 1, including the Finance Director." `Ask the vendor` `Reject` | The invoice waits for the vendor. A corrected invoice is checked again, then goes to the Finance Director if it is still above the limit. | Time spent waiting, whether the vendor changed the amount, and the final decision |
| **Response slower than 8 seconds** *(Stretch)* | Finished invoices appear one by one. After 8 seconds a message says what is still running, and the rest of the queue stays usable. | **"This one is taking longer than usual."** "We're still reading Kestrel Cleaning Services. You can carry on with the other 5, and we'll add it when it's ready." `Try again` `Enter it myself` | After 60 seconds we stop, move the invoice to "Can't read" and keep the file. A late result never overwrites an amount the manager typed. | Reading time, file type and size, retries, and whether the manager left or typed it in |
| **Missing data** *(Stretch)*. For example, an invoice with no number. | The empty field is marked on the card. Checks that need it say "Couldn't check". We never fill the gap with a guess. | **"This invoice has no invoice number."** "We can't fully check it for duplicates without one. Add the number, or ask the vendor for a corrected invoice." `Add number` `Ask the vendor` `There is no number` | "There is no number" lets the manager go on, but the approval is saved as an exception. The duplicate check still compares vendor, total and items. | Which field was missing, which vendor, and how it was solved |

You can try the first four situations in the [prototype](prototype/index.html). The two Stretch cases are designed here but not built, because the samples load instantly and none of them has a missing field.

### Which feedback signals exist today

| Signal | Prototype | 4-week sprint | Later |
|---|---|---|---|
| Decision, reason, amount before and after | Yes | Yes | |
| Invoice version, policy and check results at approval | Yes | Yes | |
| How often managers agree with each check | Yes | Yes | |
| Which policy was chosen | Yes | Yes | |
| Time to decide, time waiting for a vendor | Only the time stamps in the log | Yes | |
| File type, reading time, retries, unreadable or missing fields | No, reading is simulated | Yes | |
| Patterns across companies, such as how often policies conflict | No | No | Needs analytics across many companies |

One problem counts as one flag, however many steps it takes to settle, and we use the last answer.

### Where "can't be undone" really begins

| Step | Where it happens | Can it be undone? |
|---|---|---|
| Approve | In Countersign | Yes, from the log. Both entries stay. |
| Hand over for payment | The manager enters it in their accounting software | Yes, if they catch it before the payment runs |
| Pay | The company's bank | No. Getting money back depends on the vendor. |

Countersign never reaches the third step, but its approval is the last check before it. That's why the final screen says: "Once it's paid from your bank, undoing it here won't bring the money back." If someone undoes an approval that was already handed over, they also have to stop the payment themselves. If we ever connect to accounting software, a warning about that is the first thing we'd add.

## 5. Trade-offs we'd defend

| We chose | Over | What it costs us |
|---|---|---|
| More false alarms | Missing real errors | Some good invoices will wait for a person. If too many do, users will start rechecking everything again, so we track it. |
| Named checks | A confidence score | It looks less clever. But a manager can act on "Total doesn't match lines", and can't do much with "82% confident". |
| Fast first result | Deep integration | Users still copy approved invoices into their accounting system. |
| A person approves everything | Full automation | We save checking time, not all of the work. |

## 6. What could prove us wrong

- Our interviewees are comfortable with AI. Less technical managers may quit after one mistake, and then preventing the first error would matter more than showing the checks.
- Checking may still take too long. P2 would drop a tool if checking it took almost as much work as doing the job by hand. If our "Needs you" group is too big, we fail this test.
- None of the three participants reviews invoices full time. P3's experience concerns debugging and her comments about bills describe a preference. We still need to test this workflow with finance managers.
- Notion AI caught all three problems in our test. If general AI tools keep improving, finding errors stops being special, and we'd depend on the queue, the approval rules and the log.
- We tested each tool once per task. ChatGPT might catch the $100 error on another try. Our case for showing which checks ran holds either way.
- The prototype's matching is simple. It compares the first word of the vendor name and only looks inside one batch. Real invoices need better matching against past ones.

We cover how to measure success in [05_metrics_and_experiment.md](05_metrics_and_experiment.md).
