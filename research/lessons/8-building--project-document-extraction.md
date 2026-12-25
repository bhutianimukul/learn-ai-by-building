# Claims: Project: document extraction (opened 2026-12-26)

## Outside claims
- Invoice arithmetic. Peppol BIS Billing 3.0, https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/ : BR-CO-15 "Invoice total amount with VAT (BT-112) = Invoice total amount without VAT (BT-109) + Invoice total VAT amount (BT-110)." BR-CO-10 "Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131)." BR-CO-16 "Amount due for payment (BT-115) = Invoice total amount with VAT (BT-112) -Paid amount (BT-113) +Rounding amount (BT-114)."
- Schema limits. https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules : "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)" and "Array constraints beyond `minItems` of 0 or 1" are listed under features that "return a 400 error"; formats include `date`; "it's good practice to make each property required and to allow `null` for a value that your input might lack".
- Prices. https://platform.claude.com/docs/en/about-claude/pricing : Claude Haiku 5.5 up to 100,000 tokens $0.10 in, $0.50 out per MTok; Batch API "50 percent discount". https://developers.openai.com/api/docs/models/gpt-6-luna : $0.10 and $0.50 per 1M; Batch is half the Standard rate.
- Alan: quotes taken from the existing card `alan-ocr-text-plus-image`, not opened again today.

## Ours
- The twelve invoices, their written answers and the scripted replies: `code/_lib/invoices.py`. Not a recording and not a model.
- Counts (right, wrong, review, calls): 5/6/1/12, 8/3/1/19, 8/2/2/20, 9/0/3/20; ten attempts 8/2/2/34. Asserted by `code/8-building/project-document-extraction.py`.
- 1 - 0.05^(1/n): 22.1% for 12, 3.0% for 100, 299 for 1%.

## Could not confirm
- How any real model behaves on these pages. The optional cell was never run with a key.
- That real models adjust a number to satisfy a complaint. The lesson says that we scripted it.

## Browser list
1. `<invoice-desk>` loads its data by `fetch` of `code/_lib/invoices.py`; check that all twelve buttons appear and the counts start at 6 right, 6 wrong, 0 for a person, 13 calls.
2. Arithmetic on: 8, 3, 1, 19 calls. All three rules on: 9, 0, 3, 20 calls.
3. The player follows the chosen invoice: QC-0907, SP-4120 (two rules), DV-209 with ten attempts, LW-7750 with "Supplier and dates".
4. 390 px: page and replies stack, the page text scrolls inside its own box, the player's narrow layout has no overlap between the two exits and the checks.
5. The six checked cells pass with their solutions in the page. Cell m1-live says that there is no key.
