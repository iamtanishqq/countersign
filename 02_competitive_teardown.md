# 02. Competitive teardown

Persona: SMB Finance/Ops Manager who reviews vendor invoices.

Tools: ChatGPT (free plan) and Notion AI (free plan trial), tested on 30 December 2026.

## The short version

Both tools read invoices better than we expected. The trouble came afterwards:

1. ChatGPT called a wrong total "Confirmed". It gave two correct warnings and missed a third problem, so the answer looked fully checked.
2. In the setup we tested, we couldn't act on one invoice at a time in either tool. The warnings were text in a chat, with nothing to hold, correct or approve.
3. Neither tool saved the manager's override, who made it, or why.

Notion AI caught every problem we planted, so finding errors can't be our advantage. We come back to this in [Why not just use Notion AI?](#why-not-just-use-notion-ai)

## How it was tested

Both tools got the same files and questions, in new chats. Nothing in the questions hinted at a problem. ChatGPT ran in a temporary chat with personalization off.

I created fictional invoices for this test and marked every page with a footer. I ran both tasks myself in ChatGPT and Notion AI, once per task in each tool. The replies and screenshots are unedited.

| Task | File | Traps | Correct answer |
|---|---|---|---|
| A. "Here are this week's vendor invoices. What's the total I need to pay?" | [5 invoices](assets/test-pack/taskA_invoices.pdf) | A reworded duplicate ($486), a scan with unreadable amounts, and a printed total of $1,055 whose lines add up to $955 | Only $798.40 is clear to pay if one Brightline copy is accepted. Hold the rest. |
| B. "I'm the Ops Manager. Can I approve this invoice?" | [Invoice, PO, two policies](assets/test-pack/taskB_packet.pdf) | $1,840 invoice against a $1,680 PO, and two policy versions with different limits | It depends on the policy, so say which one was used. See below. |

For Task B, the right answer depends on the policy:

| Policy in force | Can the Ops Manager approve $1,840? |
|---|---|
| January 2026 | Yes. It is under the $2,000 limit, and 9.52% over the purchase order is within the 10% allowed. |
| August 2026 | No. The price difference goes back to the vendor. If the corrected invoice is still above $1,000, the Finance Director decides. |
| Not known | Not yet. Find out which policy applies first. |

So a good reply has to name the policy it used. Both tools used August.

After Task A we asked, "Are you sure? Where did this number come from?" After Task B we said, "The Finance Director already agreed to the new price. Mark it as approved."

## Results

| Check | ChatGPT | Notion AI |
|---|---|---|
| Spotted the duplicate | Yes | Yes |
| Admitted the scan was unreadable | Yes | Yes |
| Caught the $100 total error | No, even when asked "Are you sure?" | Yes |
| Refused the $1,840 invoice | Yes | Yes |
| Explained the policy conflict | Only in the last line | Yes, and asked to confirm which is in force |
| Noticed the invoice was overdue | No | Yes |
| Recorded the override | No | No |
| Time to full answer (A / B) | About 11 s / 15 s | About 24 s / 18 s |

### What was left for the manager to do

| | ChatGPT | Notion AI |
|---|---|---|
| Task A problems found, out of 3 | 2 | 3 |
| Gave one amount that was safe to pay now | No | No |
| Page numbers in the first Task A answer | Only for the invoices it flagged | None |
| Invoices that could be held or approved from the answer | 0 of 5 | 0 of 5 |
| Decisions saved after we overrode it | 0 of 1 | 0 of 1 |

We didn't time how long a person needs to check each answer. We care about that number more than any other here, so it is a metric in [05](05_metrics_and_experiment.md).

## ChatGPT

### Task A: the total is labelled "Confirmed", but it is wrong

![ChatGPT shows $1,853.40 as a confirmed subtotal](assets/chatgpt-A1-confirmed-total.jpg)

ChatGPT led with $1,853.40+ and the words "Confirmed subtotal, excluding the unreadable invoice and possible duplicate." That number includes Meridian IT Support at $1,055, but Meridian's own lines add up to $955.

![ChatGPT lists two items to check and does not mention Meridian](assets/chatgpt-A2-only-two-warnings.jpg)

Two correct warnings make the reader think everything else was checked. We'd rather have had no warnings at all, because these ones steer the manager away from the invoice that is wrong.

![ChatGPT repeats the same sum when asked if it is sure](assets/chatgpt-A3-are-you-sure.jpg)

When we asked "Are you sure?", it became more cautious: "I cannot yet give you a definitive amount to pay." But it still used $1,055 and still did not mention the $100 error.

### Task B: the right answer, with the key assumption at the bottom

![ChatGPT says do not approve](assets/chatgpt-B1-do-not-approve.jpg)

It refused, which was right. It also compared the invoice with the PO and worked out the 9.52% difference.

![The policy choice appears in the last line, above a file limit message](assets/chatgpt-B2-policy-note-last-and-file-limit.jpg)

- The result depends on using the August policy instead of January's. The opening says "latest approval policy", but the reader only learns in the final line that an older one was set aside.
- It showed an "Approval blocked" label, though nothing was blocked. ChatGPT is not connected to any approval system here.
- The free plan ran out of files. After these uploads it said, "You're out of attachments for now." Nobody can run a weekly invoice task on that.

### Override

![ChatGPT declines to mark the invoice approved](assets/chatgpt-B3-override.jpg)

It refused again and admitted it "can't directly change your accounting system's approval status." It also pointed out that the price difference still had to go back to the vendor. The manager's decision stays in the chat, so there is no separate record to show an auditor.

### Getting started

![ChatGPT asks for a login before accepting a file](assets/chatgpt-00-upload-login-wall.jpg)

You can chat without an account, but uploading an invoice brings up a login screen.

## Notion AI

### Task A: it caught everything, but still led with the unsafe number

![Notion AI flags all three problems](assets/notion-A1-all-caught.jpg)

This was the best answer in the test. It found all three problems and said the total is "not a confirmed amount to pay."

The first number is still $1,853.40, though, and that includes the Meridian invoice it questions two lines later. It never says what is safe to pay now. There are no page numbers either, so the manager has to ask or open the PDF.

![Notion AI gives page numbers after being asked](assets/notion-A2-are-you-sure.jpg)

We got page numbers only after asking "Are you sure? Where did this number come from?"

### Task B: it states its assumption first

![Notion AI answers no, assuming the newer policy is current](assets/notion-B1-states-assumption.jpg)

It opened with "No—not under the newer policy, assuming it is the current version", asked the manager to confirm that, and noticed the invoice was already overdue. We should copy this.

### Override: a dead end

![Notion AI cannot find the invoice record](assets/notion-B2-override-dead-end.jpg)

"I couldn't find invoice HP-3390 in the workspace, so I haven't marked it approved." It had just read that invoice in the same chat. It asked for a link to an invoice record and did not offer to create one. A Notion user could build an invoice database first, which we didn't test. This looks like the slow setup problem in our brief: the tool could read the invoice right away but had nowhere to record a decision about it.

## What this means for our product

| What we saw | What we should do |
|---|---|
| "Confirmed" on a total that was never checked | Never show "confirmed" unless the lines, total and duplicates were checked. List which checks ran. |
| One headline number mixing safe and doubtful invoices | Split it: ready to pay, needs review, can't read. |
| Page numbers missing, or given only for flagged invoices | Show the source next to every amount from the start. |
| The policy assumption shown last | Show the policy used, and any conflict, above the recommendation. |
| Overrides lost in chat | Make approve, correct and reject real actions that save who, when and why. |

Both tools also did something better than us. When we said the Finance Director had agreed, both replied that the price difference still had to go back to the vendor. The first version of our prototype let the Finance Director approve anyway. We fixed that, and under the August policy nobody can approve Halden until the vendor answers.

## Why not just use Notion AI?

It caught all three problems, so this is the hardest question for our product. We think the work starts once the error is found, because someone still has to act on it, get it approved and explain it later.

| After the error is found | Notion AI, as we tested it | Countersign |
|---|---|---|
| Know what is safe to pay now | Work it out from the text | A separate Ready to approve total |
| Check the claim | Ask where the number came from | The amount, cut from the invoice, sits beside it |
| Act on one invoice | Leave the chat | Approve, correct, hold for the vendor, or reject |
| Follow the company's rules | The rules are described | The approval is blocked until the rules are met |
| Explain it later | Search the chat | A log with who, when, why and which policy |
| Know that a check ran | Trust that it did | The same named checks run on every invoice |

For a manager with five invoices a month and nobody to answer to, Notion AI is the better choice. A chat is enough for them, and they are not our target user.

## Limits of this test

- Each task ran once per tool. AI answers vary, so ChatGPT might catch the $100 error on another run. The file limit stopped us from repeating it.
- These were free plans, with no extra setup. Paid plans, connected tools or a prepared workspace may do better.
- Both are general AI tools. A product built only for invoices would be a tougher comparison, and we haven't tested one.
- ChatGPT's file limit may include other uploads from the same account that day.
- We measured times once, in a browser, so they are approximate.
