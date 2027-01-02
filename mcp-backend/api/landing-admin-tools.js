import { z } from "zod";

const COLLECTION = "published_quizzes";
const LANDING_ADMIN_UIDS = new Set([
  "mN6M8SImQzXE8qEtJF2MJ2XV8SG3",
  "Fjoi3zeE3bNOO1eQDmIolZzjIs03",
  "soQBFdrszGg3UTvAQSgys0TIUTz2",
  "CTLJaK6d1rZLS2JHXhOquZ6Asek2"
]);
const EXAMS = ["NEET", "JEE Main", "JEE Advanced", "Board", "Other"];
const SUBJECTS = ["Physics", "Chemistry", "Biology", "Mathematics", "Physical Chemistry", "Organic Chemistry", "Inorganic Chemistry", "Other"];
const LEVELS = ["Beginner", "Moderate", "Advanced", "Mixed"];
const result = value => ({ content: [{ type: "text", text: JSON.stringify(value, null, 2) }] });
const clean = value => String(value ?? "").trim();
const FIELDS = ["title", "quizId", "questionCount", "exam", "subject", "chapter", "difficulty", "description", "thumbnail", "tags", "sortOrder", "active", "featured"];

function requireLandingAdmin(user) {
  const allowed = new Set((process.env.LANDING_ADMIN_UIDS || [...LANDING_ADMIN_UIDS].join(",")).split(",").map(v => v.trim()).filter(Boolean));
  if (!user?.uid || !allowed.has(user.uid)) throw new Error("This Firebase account is not authorized for the NEELAXMI Landing Admin Console.");
  if (!["super_admin", "sub_admin"].includes(user.galleryRole)) throw new Error("Gallery Admin access is required.");
}
function requireLandingSuper(user) {
  if (user.galleryRole !== "super_admin") throw new Error("This action requires Gallery Super Admin permission.");
}
function millis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.toDate === "function") return value.toDate().getTime();
  const n = Number(value);
  return Number.isFinite(n) ? n : new Date(value).getTime() || 0;
}
function normalizePayload(input, { partial = false } = {}) {
  const out = {};
  for (const key of FIELDS) {
    if (input[key] === undefined) continue;
    const value = input[key];
    if (key === "title" || key === "quizId" || key === "chapter" || key === "description") out[key] = clean(value);
    else if (key === "thumbnail") {
      const url = clean(value);
      if (url) {
        let parsed;
        try { parsed = new URL(url); } catch { throw new Error("Thumbnail must be a valid HTTP(S) URL."); }
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Thumbnail must be a valid HTTP(S) URL.");
      }
      out[key] = url;
    } else if (key === "tags") {
      if (!Array.isArray(value)) throw new Error("tags must be an array of strings.");
      out.tags = value.map(clean).filter(Boolean).slice(0, 15);
    } else if (key === "questionCount" || key === "sortOrder") {
      if (value === null || value === "") out[key] = null;
      else if (!Number.isInteger(Number(value)) || Number(value) < 0) throw new Error(key + " must be a non-negative whole number.");
      else out[key] = Number(value);
    } else if (key === "exam") {
      if (!EXAMS.includes(value)) throw new Error("Unsupported exam. Use: " + EXAMS.join(", "));
      out[key] = value;
    } else if (key === "subject") {
      if (!SUBJECTS.includes(value)) throw new Error("Unsupported subject. Use: " + SUBJECTS.join(", "));
      out[key] = value;
    } else if (key === "difficulty") {
      if (!LEVELS.includes(value)) throw new Error("Unsupported difficulty. Use: " + LEVELS.join(", "));
      out[key] = value;
    } else if (key === "active" || key === "featured") {
      if (typeof value !== "boolean") throw new Error(key + " must be true or false.");
      out[key] = value;
    }
  }
  if (!partial) {
    if (!out.title) throw new Error("Quiz title is required.");
    if (!out.quizId) throw new Error("Quiz ID is required.");
    if (!/^[A-Za-z0-9_-]+$/.test(out.quizId)) throw new Error("Quiz ID can only contain letters, numbers, hyphens and underscores.");
    if (out.questionCount === undefined) out.questionCount = null;
    if (out.exam === undefined) out.exam = "NEET";
    if (out.subject === undefined) out.subject = "Physics";
    if (out.difficulty === undefined) out.difficulty = "Mixed";
    if (out.chapter === undefined) out.chapter = "";
    if (out.description === undefined) out.description = "";
    if (out.thumbnail === undefined) out.thumbnail = "";
    if (out.tags === undefined) out.tags = [];
    if (out.sortOrder === undefined) out.sortOrder = null;
    if (out.active === undefined) out.active = false;
    if (out.featured === undefined) out.featured = false;
  }
  if (Object.prototype.hasOwnProperty.call(out, "title") && !out.title) throw new Error("Quiz title cannot be empty.");
  if (Object.prototype.hasOwnProperty.call(out, "quizId") && !out.quizId) throw new Error("Quiz ID cannot be empty.");
  if (out.quizId && !/^[A-Za-z0-9_-]+$/.test(out.quizId)) throw new Error("Quiz ID can only contain letters, numbers, hyphens and underscores.");
  return out;
}
async function assertUniqueQuizId(db, quizId, exceptDocId = null) {
  const snap = await db.collection(COLLECTION).where("quizId", "==", quizId).get();
  if (snap.docs.some(doc => doc.id !== exceptDocId)) throw new Error('Another entry already uses quiz ID "' + quizId + '".');
}
function toRow(doc) { return { id: doc.id, ...doc.data() }; }

export function registerLandingAdminTools(server, user, { quizDb, admin }) {
  requireLandingAdmin(user);
  const F = admin.firestore.FieldValue;
  const collection = () => quizDb.collection(COLLECTION);

  server.registerTool("get_landing_admin_overview", {
    description: "Read the exact Landing Admin Console overview: total/live/featured quiz counts, total question count, subject/exam/difficulty breakdowns and six most recently updated quizzes.",
    inputSchema: {}
  }, async () => {
    const snap = await collection().get();
    const rows = snap.docs.map(toRow);
    const countBy = key => rows.reduce((acc, row) => {
      const label = clean(row[key]) || "Unspecified";
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});
    const recent = [...rows].sort((a,b) => millis(b.updatedAt) - millis(a.updatedAt)).slice(0,6);
    return result({
      totalQuizzes: rows.length,
      liveQuizzes: rows.filter(q => !!q.active).length,
      featuredQuizzes: rows.filter(q => !!q.featured).length,
      totalQuestions: rows.reduce((n,q) => n + (Number(q.questionCount) || 0), 0),
      bySubject: countBy("subject"),
      byExam: countBy("exam"),
      byDifficulty: countBy("difficulty"),
      recent
    });
  });

  server.registerTool("list_landing_admin_quizzes", {
    description: "Search and list entries from the Landing Admin Console's published_quizzes collection. Supports the same text, exam, subject, status and sort filters as its Quiz Library.",
    inputSchema: {
      query: z.string().optional(),
      exam: z.enum(["NEET","JEE Main","JEE Advanced","Board","Other"]).optional(),
      subject: z.enum(["Physics","Chemistry","Biology","Mathematics","Physical Chemistry","Organic Chemistry","Inorganic Chemistry","Other"]).optional(),
      status: z.enum(["all","live","draft","featured"]).optional(),
      sort: z.enum(["default","title","updated"]).optional(),
      limit: z.number().int().min(1).max(2000).optional()
    }
  }, async ({ query = "", exam, subject, status = "all", sort = "default", limit = 500 }) => {
    const snap = await collection().get();
    const term = clean(query).toLowerCase();
    let rows = snap.docs.map(toRow).filter(q => {
      const haystack = [q.title,q.quizId,q.description,q.chapter,q.subject,q.exam,...(Array.isArray(q.tags)?q.tags:[])].join(" ").toLowerCase();
      return (!term || haystack.includes(term)) && (!exam || q.exam === exam) && (!subject || q.subject === subject) &&
        (status === "all" || (status === "live" && !!q.active) || (status === "draft" && !q.active) || (status === "featured" && !!q.featured));
    });
    const matched = rows.length;
    if (sort === "title") rows.sort((a,b) => String(a.title || "").localeCompare(String(b.title || "")));
    else if (sort === "updated") rows.sort((a,b) => millis(b.updatedAt) - millis(a.updatedAt));
    else rows.sort((a,b) => (Number(!!b.featured)-Number(!!a.featured)) || (Number(a.sortOrder ?? 9999)-Number(b.sortOrder ?? 9999)) || String(a.title || "").localeCompare(String(b.title || "")));
    return result({ matched, returned: Math.min(matched,limit), truncated: matched > limit, quizzes: rows.slice(0,limit) });
  });

  server.registerTool("get_landing_admin_quiz", {
    description: "Fetch one Landing Admin Console quiz by its Firestore document ID.",
    inputSchema: { documentId: z.string().min(1) }
  }, async ({ documentId }) => {
    const doc = await collection().doc(documentId).get();
    return result(doc.exists ? toRow(doc) : null);
  });

  server.registerTool("create_landing_admin_quiz", {
    description: "Create a quiz catalogue entry exactly as the Landing Admin Console New Quiz form does. Explicit confirm=true is required.",
    inputSchema: {
      confirm: z.boolean(), data: z.object({
        title: z.string(), quizId: z.string(), questionCount: z.number().int().nonnegative().nullable().optional(),
        exam: z.enum(["NEET","JEE Main","JEE Advanced","Board","Other"]).optional(),
        subject: z.enum(["Physics","Chemistry","Biology","Mathematics","Physical Chemistry","Organic Chemistry","Inorganic Chemistry","Other"]).optional(),
        chapter: z.string().optional(), difficulty: z.enum(["Beginner","Moderate","Advanced","Mixed"]).optional(),
        description: z.string().optional(), thumbnail: z.string().optional(), tags: z.array(z.string()).max(15).optional(),
        sortOrder: z.number().int().nonnegative().nullable().optional(), active: z.boolean().optional(), featured: z.boolean().optional()
      })
    }
  }, async ({ confirm, data }) => {
    if (!confirm) throw new Error("Create cancelled. Review all fields and set confirm=true.");
    const payload = normalizePayload(data);
    await assertUniqueQuizId(quizDb, payload.quizId);
    const now = F.serverTimestamp();
    const ref = await collection().add({ ...payload, createdAt: now, updatedAt: now, updatedBy: user.email || null });
    return result({ created: true, documentId: ref.id, ...payload });
  });

  server.registerTool("update_landing_admin_quiz", {
    description: "Edit an existing Landing Admin Console quiz. Only supplied fields change. Explicit confirm=true is required.",
    inputSchema: {
      confirm: z.boolean(), documentId: z.string().min(1),
      data: z.object({
        title: z.string().optional(), quizId: z.string().optional(), questionCount: z.number().int().nonnegative().nullable().optional(),
        exam: z.enum(["NEET","JEE Main","JEE Advanced","Board","Other"]).optional(),
        subject: z.enum(["Physics","Chemistry","Biology","Mathematics","Physical Chemistry","Organic Chemistry","Inorganic Chemistry","Other"]).optional(),
        chapter: z.string().optional(), difficulty: z.enum(["Beginner","Moderate","Advanced","Mixed"]).optional(),
        description: z.string().optional(), thumbnail: z.string().optional(), tags: z.array(z.string()).max(15).optional(),
        sortOrder: z.number().int().nonnegative().nullable().optional(), active: z.boolean().optional(), featured: z.boolean().optional()
      })
    }
  }, async ({ confirm, documentId, data }) => {
    if (!confirm) throw new Error("Update cancelled. Review the changes and set confirm=true.");
    const ref = collection().doc(documentId), existing = await ref.get();
    if (!existing.exists) throw new Error("Landing Admin quiz not found.");
    const patch = normalizePayload(data, { partial: true });
    if (!Object.keys(patch).length) throw new Error("No editable fields were supplied.");
    if (patch.quizId) await assertUniqueQuizId(quizDb, patch.quizId, documentId);
    await ref.update({ ...patch, updatedAt: F.serverTimestamp(), updatedBy: user.email || null });
    return result({ updated: true, documentId, changedFields: Object.keys(patch), ...patch });
  });

  server.registerTool("set_landing_admin_quiz_visibility", {
    description: "Publish or hide a Landing Admin Console quiz by setting active. Explicit confirm=true is required.",
    inputSchema: { confirm: z.boolean(), documentId: z.string().min(1), active: z.boolean() }
  }, async ({ confirm, documentId, active }) => {
    if (!confirm) throw new Error("Visibility change cancelled. Set confirm=true after review.");
    const ref = collection().doc(documentId);
    const snap = await ref.get();
    if (!snap.exists) throw new Error("Landing Admin quiz not found.");
    await ref.update({ active, updatedAt: F.serverTimestamp(), updatedBy: user.email || null });
    return result({ updated: true, documentId, active });
  });

  server.registerTool("set_landing_admin_quiz_featured", {
    description: "Mark or unmark a Landing Admin Console quiz as featured. Explicit confirm=true is required.",
    inputSchema: { confirm: z.boolean(), documentId: z.string().min(1), featured: z.boolean() }
  }, async ({ confirm, documentId, featured }) => {
    if (!confirm) throw new Error("Featured change cancelled. Set confirm=true after review.");
    const ref = collection().doc(documentId);
    const snap = await ref.get();
    if (!snap.exists) throw new Error("Landing Admin quiz not found.");
    await ref.update({ featured, updatedAt: F.serverTimestamp(), updatedBy: user.email || null });
    return result({ updated: true, documentId, featured });
  });

  server.registerTool("duplicate_landing_admin_quiz", {
    description: "Duplicate a Landing Admin Console quiz as a new draft. A unique new quizId is required. Explicit confirm=true is required.",
    inputSchema: { confirm: z.boolean(), documentId: z.string().min(1), newQuizId: z.string().min(1) }
  }, async ({ confirm, documentId, newQuizId }) => {
    if (!confirm) throw new Error("Duplicate cancelled. Set confirm=true after reviewing the source and new quiz ID.");
    const source = await collection().doc(documentId).get();
    if (!source.exists) throw new Error("Source Landing Admin quiz not found.");
    const payload = normalizePayload({ ...source.data(), quizId: newQuizId, active: false, featured: false });
    await assertUniqueQuizId(quizDb, payload.quizId);
    const now = F.serverTimestamp();
    const ref = await collection().add({ ...payload, createdAt: now, updatedAt: now, updatedBy: user.email || null, duplicatedFrom: documentId });
    return result({ duplicated: true, sourceDocumentId: documentId, documentId: ref.id, ...payload });
  });

  server.registerTool("delete_landing_admin_quiz", {
    description: "Permanently delete one Landing Admin Console catalogue entry from published_quizzes. Super Admin only; explicit confirm=true is required. This does not delete the underlying quiz questions or quiz-bank document.",
    inputSchema: { confirm: z.boolean(), documentId: z.string().min(1) }
  }, async ({ confirm, documentId }) => {
    requireLandingSuper(user);
    if (!confirm) throw new Error("Delete cancelled. Review the exact document ID and set confirm=true.");
    const ref = collection().doc(documentId), snap = await ref.get();
    if (!snap.exists) throw new Error("Landing Admin quiz not found.");
    const deleted = { documentId, title: snap.data().title || null, quizId: snap.data().quizId || null };
    await ref.delete();
    return result({ deleted: true, ...deleted, note: "Only the published_quizzes catalogue entry was deleted; underlying quiz questions were not changed." });
  });
}
