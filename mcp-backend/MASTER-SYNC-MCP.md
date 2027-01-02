# NEELAXMI MCP — Master Sync Tools

This MCP extension consumes the same Firestore schema as the upgraded Admin Panel. It is registered in `api/mcp.js` and uses the already verified Question Bank admin identity plus the existing `quiznew-30700` Firebase Admin connection.

## Important safety rules

- Only configured/registered question sources are read. Firestore does not expose a general collection-discovery scan.
- Generated chapter quizzes and copied question items are excluded from source scans to prevent circular sync.
- Original source documents are not moved, rewritten or deleted by assignment or chapter sync.
- Assignment IDs are deterministic: one source question + one target quiz = one assignment.
- Import appends to existing quizzes; it does not replace their question arrays or quiz IDs.
- Master-managed chapter quizzes must be synced with `run_global_chapter_sync`. The legacy `sync_chapter_quiz` now refuses to overwrite a master-managed chapter quiz.
- MCP uses Firebase Admin SDK. Firestore client security rules are still required for Admin Panel client access; this MCP does not change those rules.

## Tool groups

### Master chapters
- `list_master_chapters`
- `save_master_chapter`
- `delete_master_chapter`
- `reorder_master_chapters`
- `list_master_unmapped_chapters`
- `map_unmapped_chapter`

### Question sources
- `list_question_sources`
- `save_question_source`
- `inspect_question_source`
- `count_question_source`

### Global Chapter Sync
- `preview_global_chapter_sync` — read-only preview.
- `run_global_chapter_sync` — requires `confirm=true`.
- `get_chapter_sync_history`

### Multi-quiz assignment
- `list_quizzes_for_master_sync`
- `assign_question_to_quizzes`
- `get_question_quiz_assignments`
- `remove_question_from_quiz`

### Bulk import
- `bulk_import_questions_to_quizzes` — max 400 questions per call; use ordered batches for larger files.
- `get_question_import_job`

## Recommended initial setup

1. In the Admin Panel, sign in with the authorised Question Bank admin.
2. Open **Master Chapters** and click **Add starter chapters** (79 NEET Biology/Physics/Chemistry chapters).
3. Open **Question Sources** → **Load sources** → **Inspect schema**.
4. Link the existing INFINITY QUESTIONS and LINE BY LINE NCERT quiz document IDs to their source entries. Do not guess IDs.
5. Enable only sources whose schema inspection confirms the question array and chapter/subject mappings.
6. In MCP, call `list_master_chapters` and `list_question_sources` to verify the same records are visible.

## Safe Claude test sequence

1. Call `get_mcp_identity`; verify expected admin UID and `quiznew-30700`.
2. Call `list_master_chapters`; confirm starter chapters exist.
3. Call `list_question_sources`; confirm the expected sources are enabled and the two linked quiz source entries have real `docId` values.
4. Call `inspect_question_source` on each enabled source. Stop if the chapter, question, options or answer mapping is missing.
5. Call `list_quizzes_for_master_sync` with query `INFINITY` and `LINE BY LINE`; record their actual Firestore quiz IDs and counts.
6. Choose one low-risk chapter and call `preview_global_chapter_sync` in `indexed` mode. Check source counts, included questions, duplicate count, fuzzy-review and ambiguous counts.
7. Do not run sync if ambiguous or fuzzy-review questions remain. Add aliases through Admin Panel or `map_unmapped_chapter`, then preview again.
8. Run `run_global_chapter_sync` for that one chapter with `confirm=true`; verify returned `missingAfterVerify: 0`.
9. Test a one-question manual assignment to a test quiz, list its assignments, remove it from that one quiz, and confirm the original source remains.
10. For bulk import, first use a 5–10 question test JSON and one test quiz. Check the job report and retry the same payload to confirm no duplicates. Only then test the 476-question file in ordered batches (maximum 400 questions per call).

## Bulk import behavior

- Accepts question objects with `question` (or `questionText` / `text`), `options` as A-D object or array, and `answer` (A-D, 1-4, or zero-based numeric 0-3).
- Preserves optional chapter, subject, class, explanation, tag, stream, exam level, topic, difficulty, PYQ, year and image URL fields.
- Registered master chapter exact/alias matches canonicalise chapter name and add `chapterId`.
- Ambiguous/fuzzy chapter names stop the batch unless an explicit fuzzy approval is supplied; unmapped names remain unassigned to a master chapter.
- Deterministic bank IDs plus content-hash checks make retries idempotent.
- Each target quiz receives the same ordered question payload. Existing quiz questions are retained.
- A Firestore quiz document is limited to 1 MiB; the importer refuses an append that would exceed the 850 KB safety threshold.

## Known constraints

- The Admin Panel source registry must be configured first. Unlinked Infinity/LINE BY LINE source entries are intentionally disabled by default.
- Embedded source collections are scanned as whole documents and can consume Firestore reads. Use linked quiz docs for the two named target quizzes.
- This MCP does not enumerate arbitrary Firestore collections. Add a source registry entry for each real question source.
- A source question embedded inside a quiz needs a stable item ID suffix in its `sourceKey`; do not fabricate source keys.
