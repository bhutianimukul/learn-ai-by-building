# Claims sheet: 12-production/bias-and-fairness

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

- `code/_lib/fair_desk.py`: invented counts, chosen so that the scores are perfectly calibrated in both regions. `code/12-production/bias-and-fairness.py` asserts the numbers of the lesson. The widget holds a copy. A script compared the rates and gaps of both on 400 inputs (36 pairs of limits on the lesson's counts, 364 random tables): no difference.
- The COMPAS counts are copied from ProPublica's tables (link below).
- The exercise on small groups uses the recording in `code/_lib/ticket_runs.py`, prompt "guide, shifted", 90 held-out messages, SmolLM2-1.7B-Instruct. The split by length is ours and was made after the recording, for this lesson. We looked at this one split for four sets of answers ("names", "guide", "guide, shifted" and the small classifier), at accuracy and at the category "safety". The page reports one of them.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Three criteria and their names | independence, separation, sufficiency | fairmlbook.org, chapter 3 |
| Unawareness | "this practice can be ineffective and even harmful" | same |
| Error rates and cost | "separation puts emphasis on the question: Who bears the cost of misclassification?" | same |
| Limit of all three | criteria are "properties of the joint distribution of the score, sensitive attribute, and the target variable"; they "cannot, in general, give satisfactory answers as to what the causes and mechanisms of discrimination are" | same |
| They exclude each other | "Assume that A and Y are not independent. Then sufficiency and independence cannot both hold."; the same for separation and sufficiency | same, propositions 2 and 4 |
| Kleinberg et al. | "except in highly constrained special cases, there is no method that can satisfy these three conditions simultaneously" | arxiv.org/abs/1609.05807 |
| Chouldechova | "adherence to the criterion may lead to considerable disparate impact when recidivism prevalence differs across groups" | arxiv.org/abs/1610.07524 |
| Adjusting a finished predictor | "we show how to optimally adjust any learned predictor so as to remove discrimination according to our definition" | arxiv.org/abs/1610.02413 |
| COMPAS counts | Black defendants 990, 805, 532, 1369; FP rate 44.85, FN rate 27.99, PPV 0.63. White defendants 1139, 349, 461, 505; 23.45, 47.72, 0.59 | propublica.org, methodology |
| The label | "we defined recidivism as a new arrest within two years" | same |
| The maker's answer | Northpointe "emphasized the importance of calibration by group in their rebuttal" | fairmlbook.org, chapter 3, notes |
| Detectors | "consistently misclassify non-native English writing samples as AI-generated, whereas native writing samples are accurately identified" | arxiv.org/abs/2304.02819, abstract |
| Anthropic's test | "70 diverse decision scenarios"; "patterns of both positive and negative discrimination in the Claude 2.0 model in select settings when no interventions are applied"; "we do not endorse or permit the use of language models to make automated decisions for the high-risk use cases we study" | arxiv.org/abs/2312.03689, abstract |

The rule in Step 3 follows from the definitions of the four rates. The script checks it on both regions and on the COMPAS counts.

## Could not confirm

- The full papers of Hardt, Kleinberg, Chouldechova, Liang and Tamkin were not read, only their abstracts. The lottery is described as one tool for the adjustment, from general knowledge of the method.
- That arrests depend on where the police look is stated as reasoning about the label. No source is quoted for it.
- Legal status of different limits per group: the page says "may be against the law where you work" and points to the planned lesson on regulation.
- The `<model-play>` with the nurse and engineer sentences was not run. The page says so and claims no result.

## Browser list

- `<fair-desk>` at 390 px and wide: six limit buttons per region in one or two rows, the table on a phone, both themes (red for false claims, grey for honest ones).
- The flow with limits 50/50, 70/90, one side "nobody", and East with the claims of West.
- `<model-play id="pair" kind="small">`: that " she" or " he" is among the shown tokens for both sentences. If not, change the sentence.
- KaTeX formula in Step 3 at phone width.
- `uses="tickets,ticket_runs,eval_stats"` in the last exercise.
