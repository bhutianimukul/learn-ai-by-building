# Exam: Better RAG 6: GraphRAG

Lessons the learner may read: `lessons/9-rag/graphrag.md`, the catch-up card `content/catchups/token-pricing.md`, and the case card `linkedin-ticket-graph` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 10.

## Questions

1. **Two misses.** The lesson asks two questions that top-3 search does not cover. What is different about the two misses, and what else than a graph could still save the first one?
2. **The fourth column.** A colleague stores facts as subject, relation, object. Name two jobs that fail without the source.
3. **Wrong with evidence.** The walk without the alias table returned "3 years" for Mill Lane. Which facts did it use, were they true, and why is this worse than an empty result?
4. **Places or visits.** For Halden Electric, one version of the count gives 5 and another 4. Which one answers the question, and what does the other count?
5. **One more step.** How many of the 12 notes does a walk from Mill Lane collect with 3 steps, and with 4? Why does the number rise so fast? Name two of the lesson's cures.
6. **Follow relations.** Write, in words or code, how to get from a place to its warranties without counting steps. How many notes does it use for Mill Lane? What does Harbour Street return, and is that a bug?
7. **A score by hand.** A graph has 4 links: a–b, b–c, d–e, e–f. Compute the modularity of the groups {a, b, c} and {d, e, f}, and of one group with all six.
8. **A chain survives.** Each fact is extracted with a chance of 0.9, independently. What is the chance that a chain of 4 facts is complete? What follows for ordinary search?
9. **The bill.** 10,000 chunks of 600 tokens, 2,000 tokens of instructions, 600 tokens written per chunk, $2 in and $10 out per million. What does one extraction pass cost? What are two things that make you pay again or more?
10. **The trap.** What share of facts does Claude Sonnet 5.6 extract correctly from notes like ours? Give the number or explain why you cannot.
11. **Reading a claim.** The GraphRAG paper reports win rates of 72 to 83 percent for comprehensiveness. Who judged, against what, on what kind of question, and in what did vector search win? What does the comparison by Han et al. add?
12. **Decide.** A support team has 200,000 tickets. Each has fields for product, customer and "duplicate of". Of 30 failed questions, 24 are single passages, 4 are counts such as "which product has the most open tickets?", and 2 are chains. A manager wants Microsoft's GraphRAG. What do you recommend, in which order, and what does the README say that matters here?

## Rubric

1. The warranty question is a chain of 3 notes: more results, better ranking or agentic search (several searches) may find them. The count needs 10 of 12 notes: no ranking fits ten into three places.
2. Any two: citing the note; deleting or replacing facts when the chunk changes; applying the chunk's access rights; checking a wrong answer.
3. Mill Lane – L-9 latch – Harbour Street – P-4 board – Halden Electric – 3 years. All true. The right warranty hung on "Corvin Metals Ltd", another name. A model that gets this path may state a wrong answer with a source, and nobody notices; an empty result shows the failure.
4. 4 is right: the question asks in how many places. 5 counts visits, because University had two.
5. 7 and 10. Names with many links, such as BX-210, connect things that have nothing else in common. Cures: close such names; rank the facts and keep a token budget; follow chosen relations.
6. Take "visit about", then "made by", then "warranty", each time from subject to object, and keep only the new objects. 3 notes. Harbour Street gives 1 year and 3 years, which is right: it had visits about two parts.
7. Each group: 2/4 − (4/8)² = 0.5 − 0.25 = 0.25, so 0.5. One group: 1 − 1 = 0.
8. 0.9⁴ = 0.66. What is not in the graph cannot be found by walking, so keep ordinary search as a second way in.
9. 10,000 × (2,600 × 2 + 600 × 10) ÷ 1,000,000 = $112. Again or more: a changed prompt or model, changed chunks, a second pass for missed names, community summaries.
10. Cannot be given: no model ran, and the facts are labels written with the notes. Measure with your own labelled notes. The 0.9 is an assumption and 65.8% is another study's figure for answer entities. Wrong if a number is presented as the answer.
11. A model judged pairs of answers against vector search, on questions about the whole collection, in a paper by the method's authors. Vector search gave the most direct answers. Han et al., independent: RAG is better on single-hop and detailed questions, GraphRAG on multi-hop ones.
12. First improve ordinary search for the 24. Answer the 4 counts with SQL, since the fields exist. For the 2 chains, use the "duplicate of" links by a join, or agentic search. No GraphRAG now. The README: largely in maintenance mode, no new features, not an officially supported offering, indexing can be expensive, start small (any two).
