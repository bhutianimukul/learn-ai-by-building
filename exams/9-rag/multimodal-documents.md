# Exam: Better RAG 8: multimodal documents

Lessons the learner may read: `lessons/9-rag/multimodal-documents.md` and the catch-up cards `content/catchups/vectors.md` and `content/catchups/dot-product.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Perfect OCR.** A teammate says: "Our OCR is 100% correct on these pages, so text search cannot miss anything." Use the lesson's two chart pages to answer.
2. **By hand.** A question has three words. On page A their scores against the page's four patches are [0.2, 0.9, 0.1, 0.0], [0.7, 0.3, 0.6, 0.1] and [0.1, 0.2, 0.2, 0.4]. On page B the best scores are 0.8, 0.8 and 0.3. Compute both MaxSim scores. Which page is first?
3. **Empty paper.** Why does `encode` take the average off the pixels, and what would go wrong without it?
4. **Two totals.** Someone reports: "Text 11 of 14, images 12 of 14. Images win, we drop the OCR." What in the lesson's own comparison argues against this? Name the questions or kinds of questions each way lost, and why.
5. **The part number.** A customer asks about code E19, which is in no document. What does each search return, with the lesson's number, and what do you build?
6. **One vector.** Your vector database accepts one vector for each page. You average the patches. What happened in the lesson on clean and on dirty pages, why, and what did the ColPali authors measure for the same change?
7. **The bill.** Work out the storage for two million ColPali pages, from vectors, numbers and bytes. Then give it for one bit a number. Which warnings does the lesson attach to the savings?
8. **Fusion.** You stretch both lists to 0 to 1 and add half of each. A page has BM25 score 2, where the list runs from 1 to 3, and MaxSim 2.5, where the list runs from 1.5 to 2.5. What is its fused score? Did fusion always help in the lesson?
9. **The trap.** How many of the 14 questions did the real ColPali model get right on these nine pages, and how much slower was it than the OCR route?
10. **Which paper?** Your manager found a paper that says page images beat text, and a colleague found one that says the reverse. Explain with the lesson how both can be right, and what you do next.
11. **Found, then wrong.** The search returns the right page with the chart, and the answer ignores the chart. Name the likely cause and the check. Then name one other place where a page image makes work that text did not.
12. **Cumulative trace.** Trace "Where are late parcels rising?" through both routes, from the picture of page 2 to the ranking, with the numbers. Then say how you would search a million such pages.

## Rubric

1. Pages 2 and 3 both hold LATE and PARCELS, and the direction of the bars is only in the drawing. With every letter right, both get the same score (0.99) and tie. The loss happens before the search, and a reranker on the same text cannot repair it.
2. A: 0.9 + 0.7 + 0.4 = 2.0. B: 1.9. Page A is first. Wrong if it sums all patches or takes one maximum.
3. Without it, two empty patches look like a perfect match, or paper dominates the score. With it, empty paper becomes zeros and matches nothing. Dividing by the length is the other step: a bold word must not win for more ink.
4. The misses do not overlap: text lost q3, q4, q12 (facts in drawings), images lost q13 and q14 (running text whose words do not start on a patch edge). Dropping OCR loses two questions that worked. Together 13 were found on the clean pages. Also: the authors of the lesson chose pages, questions and sketches, so 12 to 11 proves nothing in general.
5. Images: page 4 (E17) with 1.81 of 2, because E19 looks like E17 (0.81). Text search for E19: an empty list. Build an exact search for codes beside the image search and treat an empty result as an answer.
6. Clean 11 of 14, 8% dirt 2 of 14. Every patch counts the same in the average, so noise from empty patches drowns the one that matters. ColPali paper: 58.8 with one averaged vector, 81.3 with one for each patch. A good answer says that the paper's fall is much smaller, because a trained model learns what matters.
7. 1,030 × 128 × 2 = 263,680 bytes a page, about 527 GB for two million (264 GB a million). One bit: about 33 GB. Warnings: our patches are black and white, so one bit loses little there and more in trained vectors; empty paper is easy to find only on clean pages. Accept 257.5 KB × 2 million = 515 GB.
8. (2 − 1) / 2 = 0.5 and (2.5 − 1.5) / 1 = 1. Half of each: 0.75. No: 13 on the clean pages and two dirty scans, but 11 on the third, below images alone with 12.
9. Neither can be answered. No ColPali or other page-image model was run on these pages; the 12 of 14 belongs to a pixel comparison with four hand-drawn sketches. The only speeds are the paper's own: 0.39 s against 7.22 s to prepare a page, where ColPali is the faster one. Wrong if it gives a hit count for ColPali.
10. Different pages. ViDoRe V3: visually rich pages, visual retrievers win. ArXivDoc: research papers, text wins even for questions about figures, because captions and nearby text describe them. IRPAPERS: 46% text, 43% images, 49% both. Next: take own questions, mark where the answer sits, run both and compare the misses.
11. The answering model got only the OCR text. Log exactly what was sent, and send the page as a picture. Other work: personal data must be removed from the picture too; picture, vectors and text must be deleted together; citations name a page and not a sentence. One is enough.
12. Text: OCR reads LATE PARCELS NORTH, `.61HE` where the chart is, JAN TO JUNE; BM25 gives pages 2 and 3 0.99 each, a tie. Image: 24 patches, each a vector of 384 numbers; three word vectors; best patches 1.00, 1.00, 0.57; 2.57 for page 2 against 2.25 and 2.18; page 2 first. "rising" matches because a sketch was added to the printed word, which a real model would have learned. A million pages: a cheap first round finds some hundred candidates, MaxSim sorts them, and the recall of the first round is measured alone.
