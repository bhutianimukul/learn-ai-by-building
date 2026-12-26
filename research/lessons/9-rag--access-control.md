# Claims sheet: 9-rag/access-control

Written 2026-12-26. All pages opened with the fetch tool on that day, unless a row says otherwise.

## Our own numbers

All computed by `code/9-rag/access-control.py`, which asserts them, over 35 documents (25 of `handbook.py`, 10 private ones in `code/_lib/access.py`), 5 users and BM25. The private documents, their readers and the hand-written policy were fixed before any search was run on them. The probes of `two_worlds` were not changed after the first run. The counts of the recorded replies (7, 9, 4, 0 of 10) come from `code/_lib/attack_runs.py`, first set; the held-out set gave 4, 3, 2 of 8 and is not shown.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| OWASP names the risk and asks for permission-aware stores | "Implement fine-grained access controls and permission-aware vector and embedding stores." | https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/ (extract) |
| Azure returns only permitted documents | "Returns only documents whose synchronized permission metadata grants the caller access." | https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview (page updated 2026-12-17) |
| With your own filter it is your job | "Your application must authenticate users, obtain trusted principal and grant values, apply filters to every query, and prevent bypasses." | https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search |
| Refresh is not immediate | "Permission refresh doesn't provide immediate revocation or a corpus-wide freshness SLA." and "roughly daily automatic refresh" for ADLS ACLs | the document-level access page |
| Scores move with hidden documents | "can change when other documents are added, updated, or deleted, even if the caller can't access those documents" | https://learn.microsoft.com/en-us/azure/search/index-similarity-and-scoring (page updated 2026-11-26) |
| Separate index for one audience | "store that content in a separate index" | same |
| Elastic: scores ignore the role query | "Document level security doesn't affect global index statistics that relevancy scoring uses." "Documents that don't match the role query are never returned." | https://www.elastic.co/docs/deploy-manage/users-roles/cluster-or-deployment-auth/controlling-access-at-document-field-level (extract) |
| Postgres: default deny, owners bypass | "If no policy exists for the table, a default-deny policy is used"; "Superusers and roles with the BYPASSRLS attribute always bypass"; "Table owners normally bypass row security as well" | https://www.postgresql.org/docs/current/ddl-rowsecurity.html (page of version 19) |
| pgvector before 1.0 filters after the scan | "With approximate indexes, filtering is applied *after* the index is scanned. If a condition matches 10% of rows, with HNSW and the default `hnsw.ef_search` of 40, only 4 rows will match on average." | README at tag v0.8.7, raw text read |
| pgvector 1.0 | "pgvector 1.0 enables iterative index scans by default for HNSW." | README on the default branch, raw text read |
| Slack: rights of the asker | "Slack AI only operates on the data that the user can already see."; "by using the requesting user's Access Control List (ACLs) when fetching the data to summarize or search" | https://slack.engineering/how-we-built-slack-ai-to-be-secure-and-private/ (extract; 18 April 2024, updated 17 July 2025) |
| Slack: only the asker sees the output, answers not stored | "point-in-time responses that are not stored on disk"; "any summaries derived from that message are invalidated" | same. "only the user who invokes Slack AI can see the AI-generated output" (page text) |

## Could not confirm, or our own judgement

- "(extract)" means that the page was first seen as a model-written extract with quotations. On 2026-12-26 the OWASP, Elastic and Slack quotes were checked against the page text, and they match word for word.
- That applications often connect to Postgres as the owner of the tables: general experience, no source. The lesson says "often".
- That the "raise k" repair is usual, and the advice table "Where the text goes next": our judgement.
- No timing of filtered search is claimed anywhere.

## Browser list

1. `<acl-box>`: loads both files. Omar + "What is my salary?" with each of the three filters: 3 leaked letters, nothing, three documents. "Test all 5 users" says 59, 0 and 0 leaks.
2. 390 px: the two columns stack, the example buttons are full width, no sideways scroll. Long labels in the flow's boxes stay inside.
3. The flow, wide and narrow, for Omar, Kit and Dan: boxes travel from the ranking to the prompt, struck documents are readable in both themes, the two questions accept 1 and 0 for Omar's salary.
4. The flow when the question matches nothing ("zzz") shows the quiet line, and works again after a normal question.
5. The cells that use `attack_runs` (m1) and the three `two_worlds` cells finish within a few seconds in Pyodide.
