# 01. User research

We wanted to know why people stop trusting an AI tool, and what makes them keep using it after a mistake.

## Who we spoke to

| Participant | Role | Repetitive work | Interview |
|---|---|---|---|
| P1 | Spring Fest event coordinator | Collecting contributions, tracking expenses and calculating individual shares | Call, 18 min 27 sec |
| P2 | Technology consulting intern at EY | Checking data and AI output, spotting duplicates and validating fields | Call, 22 min 30 sec |
| P3 | Engineering student who builds AI tools | Tracking applications, deadlines and submissions, maintaining spreadsheets and project documentation | Call, 24 min 57 sec |

The calls were unrecorded. Afterwards I asked each participant to send their answers by text. The quotes below reproduce their written replies word for word. P3 used AI to put her answers into writing and agreed to anonymous quotation.

All three use AI regularly. None reviews vendor invoices for a living. Their experiences help explain how people decide what to check. We'd still need to test the workflow with finance managers.

## P1 — Spring Fest event coordinator

P1 coordinates student events and also handles shared expenses in a student residence. P1 described tracking contributions and expenses for about 120 people, involving roughly ₹1.5 lakh. ChatGPT helps work out each person's share. If an entry is unclear, P1 asks the person involved before charging them.

**Pain points**
- An expense that gets mentioned twice can be counted twice, and the total still looks right.
- AI gives P1 the breakdown in a couple of minutes, then checking it takes another 5 to 10. Doing the whole job without AI takes 20 to 30.
- P1 does not check every entry when in a hurry.

**From P1's written answers**
> "The issue is that the final calculation can still look perfectly reasonable."

> "I continued using ChatGPT because the time it saves is significant."

> "I'd rather ask the person directly than let AI make an assumption that could result in someone being charged incorrectly."

P1 mostly stopped using Gemini about three months ago. No single error caused it. Gemini made assumptions partway through an answer and did not say so.

P1 also described a mistake that couldn't be undone. AI-generated references went into a viva presentation unchecked, and P1 was asked about one and could not support it.

## P2 — Technology consulting intern at EY

P2 works with data and AI-generated results. A routine part of the work is deciding whether two similar records describe the same thing. P2 checks the underlying records before accepting a match and reviews automated corrections for new errors.

**Pain points**
- A first output comes quickly. The time goes into checking it, and into making sure automated fixes haven't added new errors.
- During an internship, P2 worked on an AI system that processed reimbursement vouchers. It made decisions even when the supporting information wasn't clear, and the output still looked convincing. P2 noticed by comparing the output with the original information. P2 has no record of a specific voucher or amount.
- AI cut some of the processing work on that project, but someone still had to go back to the original submission to check the result.
- Two records with matching text aren't always duplicates. P2 found repeated transcripts that belonged to different recordings.
- With a new AI tool, learning what can safely be left to it takes the longest.

**From P2's written answers**
> "I didn't stop using the system, but I became more careful about trusting its output."

> "The biggest slowdown is usually learning what I can safely delegate to it and what I still need to do myself."

> "I would flag it and check the underlying record first."

> "If I can't reliably verify an output, I don't want to automate that decision completely."

P2 would stop using a tool when checking its output takes almost as much work as doing the task by hand. That is P2's general rule and didn't come from a specific tool.

P2 would never hand over important financial decisions, permanent deletion of data, or anything with serious consequences for someone.

P2 hasn't completely stopped using an AI tool because of one incident, had no example of a team dropping one, and gave no exact times. Most of what P2 described comes from data and AI projects, not from reviewing invoices.

## P3 — Engineering student who builds AI tools

P3 is a final-year engineering student who tracks applications, deadlines and project submissions almost daily. She uses ChatGPT for writing, research and debugging. Her experience building a scam detection tool led her to consider when a warning should prompt someone to look more closely.

**Pain points**
- A suggested configuration change sounded convincing but assumed the wrong project setup. P3 checked the error message, the actual configuration and the framework documentation to find the mismatch.
- Trying an unsuitable fix could mean investigating a second error. Going straight to the documentation could be faster. P3 had no reliable timings for a specific case.
- P3 gives an email rewrite a quick read, but tests higher-risk code much more carefully. She now supplies the error details and asks ChatGPT to explain its reasoning before acting on a suggestion.

**From P3's written answers**
> "I continued using ChatGPT, but I changed how I approached debugging."

> "It depends on the consequences of getting something wrong."

> "I would want the AI to show me the actual calculations rather than just saying that the invoice is correct."

> "I would never allow AI to independently approve a payment or transfer money."

P3's bill example describes what she would want. She did not report a specific payment error. She also described how a legitimate message could trigger a scam warning, without reporting a measured false alarm rate.

## What happened after a mistake

| | What happened | Cause |
|---|---|---|
| P1 and Gemini | Mostly stopped using it, about three months ago | It made hidden assumptions |
| P1 and ChatGPT | Still uses it after mistakes | It saves enough time to be worth checking |
| P2 and the voucher system | Continued, checking against the original submission | Even weak evidence could produce a convincing decision |
| P2 and other AI tools | Hasn't completely stopped using one, but is more careful about letting AI make final decisions | Correcting and checking can use up the time saved |
| P3 and ChatGPT | Continued debugging with it, relied less on generated code for complex work | A plausible fix could fail under the actual conditions |

P1's reduced use of Gemini was the closest example to leaving. None of the three described a team quitting in Week 3. We use these interviews to choose what to test, and measure retention separately in [the experiment](05_metrics_and_experiment.md).

## Comparing the three interviews

| Question | P1 | P2 | P3 | Decision for Countersign |
|---|---|---|---|---|
| What makes an error hard to spot? | A repeated expense can leave a believable total | A voucher decision looks certain despite weak evidence | A suggested fix assumes the wrong setup | Show the source, calculation and limits of each check |
| When does a flag need judgement? | The same expense can be mentioned twice | Identical text can belong to different records | A legitimate message could look suspicious. No duplicate invoice example | Show both records and let the reviewer override the flag |
| What does checking cost? | 5 to 10 minutes after about 2 minutes of AI work, versus 20 to 30 manually | Would stop if checking consumed the savings | Trying a wrong fix can add work. No timed comparison | Measure active review time through the final decision |
| Who should control money? | Ask the person before charging them | Keep financial decisions with a person | Would check the maths and retain payment authority | Show the calculation and require human approval |

## Assumptions Invalidated

| What we believed before | What we heard | How it changed our direction |
|---|---|---|
| One confident AI mistake would make people quit the tool. | P1 stayed with ChatGPT, P2 kept checking vouchers and P3 changed how she asked for help. P1's move away from Gemini followed repeated hidden assumptions. | We prioritised helping people check an answer. The invoice card shows the source and each check, and a reviewer can correct one amount and keep going. |
| A faster AI answer would always save time overall. | P1 still saved time, but checking took longer than generating the answer. P3 sometimes found it quicker to consult the source directly. P2 would stop when checking took away the savings. | We put doubtful invoices in a separate queue and placed source amounts beside the results. We measure time to a decision, including corrections, so a fast first answer alone cannot count as success. |
