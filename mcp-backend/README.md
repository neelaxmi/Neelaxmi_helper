# Neelaxmi MCP Backend — Vercel

Standalone backend inside the existing repository, isolated under `/mcp-backend`. The Admin Portal, student quiz website, `auth.js`, `quiz.js`, root Vercel configuration and existing Firebase client files are not changed.

## Deploy
Vercel project: `neelaxmi-mcp`  
Branch: `mcp-backend-deploy`  
Root Directory: `mcp-backend`  
Endpoint: `https://neelaxmi-mcp.vercel.app/api/mcp`

## Required Vercel environment variables
- `FIREBASE_SERVICE_ACCOUNT_JSON`: service-account JSON for `quiznew-30700`.
- `GALLERY_FIREBASE_SERVICE_ACCOUNT_JSON`: service-account JSON for `gallery-83144`.
- `GALLERY_SUPER_ADMIN_EMAILS`: defaults to `sak06gupta@gmail.com`.
- `GALLERY_SUPER_ADMIN_UIDS`: defaults to no UID override; only the configured Super Admin email is privileged by default.
- `GALLERY_SUB_ADMIN_UIDS`: defaults to the Sub Admin UIDs from the supplied Gallery rules (the stale UID in the older client JS is intentionally not included).
- `QUIZ_BANK_ADMIN_UIDS`: approved Quiz Bank UIDs.
- `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`: read-only Drive service account; share the PDF folder with its client_email.
- `GOOGLE_DRIVE_FOLDER_ID`: optional folder restriction.
- `MCP_BEARER_SECRET`: optional legacy bearer protection.

Set secrets in Vercel only. Never commit service-account JSON or paste it into chat. Gallery Admin access requires the same email to exist as a Firebase Auth user in `gallery-83144`; the backend resolves its Gallery UID server-side. A matching email/password in two projects does not imply matching UIDs.

## Authentication and role mapping
The existing Claude OAuth 2.1 login remains the single login. After verifying the Quiz Bank OAuth identity, the backend resolves that verified email against Gallery Firebase Auth:
- `sak06gupta@gmail.com` is configured as Gallery Super Admin.
- Other Gallery admins must have UIDs in `GALLERY_SUB_ADMIN_UIDS` or `GALLERY_SUPER_ADMIN_UIDS`.
- The MCP backend uses Firebase Admin SDK on both projects; Admin SDK writes bypass client Firestore rules, so each MCP tool performs its own role/ownership checks.
- If the Gallery account is absent, Gallery service account is missing, or role is not allowlisted, MCP authentication is rejected rather than granting fallback access.

## MCP tools
### Existing Question Bank / Drive
- `get_mcp_identity`
- `list_drive_pdfs`, `read_drive_pdf`
- `save_questions_to_question_bank` (confirm=true)
- `sync_chapter_quiz` (confirm=true)
- `publish_quiz_to_catalog` (confirm=true)

### Gallery Admin Panel / Quiz Bank
- `list_admin_educators`
- `list_educator_content`, `get_educator_content`
- `save_educator_content` (confirm=true; Sub Admins may create/edit only their own pending items)
- `delete_educator_content` (Super Admin only; confirm=true)
- `list_pending_content_approvals`, `process_content_approval` (Super Admin only; confirm=true)
- `list_admin_quizzes`, `get_admin_quiz`, `save_admin_quiz`
- `update_admin_quiz_metadata` (metadata-only edit; does not read or rewrite questions, options, answers, explanations, images or question IDs)
- `create_quiz_and_link_to_educator` (one action creates Quiz Bank quiz + educator card with generated UID)
- `delete_admin_quiz` (Super Admin only; confirm=true)
- `set_admin_quiz_used`
- `set_quiz_custom_alias` (confirm=true)
- `set_published_quiz_status` (publish/unpublish; confirm=true)
- `get_paid_quiz_token_pool`, `top_up_paid_quiz_tokens` (Super Admin only; confirm=true; max 5,000 per call)

All destructive, publishing, approval, and token-generation actions require explicit `confirm=true`. The Admin SDK bypasses Firestore rules, so do not add tools without equivalent server-side checks. Question/quiz content must be reviewed for accuracy before publishing.

### Landing Admin Console — `modules/landing/index.html`
The MCP server also exposes the Landing Admin Console's `published_quizzes` workflow in `quiznew-30700`:
- `get_landing_admin_overview` — total/live/featured/question totals, subject/exam/difficulty breakdowns and recent quizzes.
- `list_landing_admin_quizzes` — search, exam/subject/status filters and default/title/updated sorting.
- `get_landing_admin_quiz` — fetch one catalogue entry by Firestore document ID.
- `create_landing_admin_quiz`, `update_landing_admin_quiz` — create and edit the same fields as the Admin Console form.
- `set_landing_admin_quiz_visibility` — publish or hide an entry.
- `set_landing_admin_quiz_featured` — toggle featured status.
- `duplicate_landing_admin_quiz` — create a copy as a hidden, unfeatured draft with a new unique quizId.
- `delete_landing_admin_quiz` — delete only the catalogue entry; Super Admin only.

Landing Admin access is restricted to the four Firebase UIDs present in the supplied Landing Admin Console source and to users who also pass the existing MCP Gallery Admin identity mapping. If `QUIZ_BANK_ADMIN_UIDS` is explicitly set in Vercel, ensure it includes every UID that should be allowed to authenticate to MCP. All writes require `confirm=true`; permanent deletion additionally requires Super Admin. Deleting a Landing Admin entry does not delete underlying quiz-bank questions.

## Unlimited-depth Quiz Folder System
The Folder Manager tools operate on the same Firestore schema used by the frontend folder service:
- Collection: `quiz_folders` (one flat document per folder).
- Parent relationship: `parentId`.
- Ancestry: `ancestorIds`, `path` (IDs only), and `depth`.
- Published quiz relationship: optional `folderId` on existing `published_quizzes` documents.

### Folder MCP tools
Read-only:
- `get_quiz_folder_tree` — recursive folder tree at any depth.
- `list_quiz_folder_children` — direct children for a parent or root.
- `get_quiz_folder` — exact folder metadata.
- `get_quizzes_in_folder` — direct or recursive published quiz listing.
- `search_quiz_folder_library` — search folders, paths and active quiz metadata.

Writes (all require `confirm=true`):
- `create_quiz_folder` — create a root folder or child at any depth.
- `update_quiz_folder` — rename or update description, active state and order.
- `reorder_quiz_folders` — reorder siblings under one parent.
- `assign_published_quiz_to_folder` — move one published quiz into a folder or to the uncategorized root.
- `bulk_assign_published_quizzes_to_folder` — move up to 400 published quizzes in one request.

Higher-impact writes:
- `move_quiz_folder` — moves a complete subtree and recomputes ancestry; Super Admin only.
- `delete_quiz_folder` — deletes only an empty folder by default. To delete a non-empty folder, explicitly set `moveContentsToParent=true`; child folders and quizzes are re-homed, never deleted. Super Admin only.
- `repair_folder_hierarchy` — repairs an interrupted multi-batch subtree move from actual parentId links. Super Admin only.

Folder tools are registered only for approved Landing Admin UIDs who also pass the existing MCP Quiz Bank and Gallery Admin identity checks. The MCP backend uses Firebase Admin SDK, so Firestore client rules do not grant or restrict MCP access; every tool applies server-side role checks. Folder and quiz writes are never performed without explicit confirmation. Quiz assignment updates only `folderId` and `folderUpdatedAt`; it does not rewrite quiz questions, answers, images, aliases or IDs.

The MCP does not automatically migrate legacy subject/tag records. First inspect the existing folder tree and published catalogue, then assign quizzes explicitly to avoid silently choosing a first tag or changing a multi-tag quiz's categorization.

## PDF limitation
Text extraction is not OCR. Scanned PDFs need OCR before extraction.
