import { z } from "zod";

const FOLDERS = "quiz_folders";
const QUIZZES = "published_quizzes";
const ASSIGNMENTS = "quiz_folder_assignments";
const BATCH_SIZE = 400;
const DEFAULT_LANDING_ADMINS = [
  "mN6M8SImQzXE8qEtJF2MJ2XV8SG3",
  "Fjoi3zeE3bNOO1eQDmIolZzjIs03",
  "soQBFdrszGg3UTvAQSgys0TIUTz2",
  "CTLJaK6d1rZLS2JHXhOquZ6Asek2"
];

const result = value => ({ content: [{ type: "text", text: JSON.stringify(value, null, 2) }] });
const clean = value => String(value ?? "").replace(/\s+/g, " ").trim();
const timestamp = admin => admin.firestore.FieldValue.serverTimestamp();
const shape = doc => ({ id: doc.id, ...doc.data() });
const chunks = (items, size = BATCH_SIZE) => {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

function isAdmin(user) {
  return ["super_admin", "sub_admin"].includes(user?.galleryRole);
}
function requireFolderAdmin(user) {
  const allowed = new Set(
    (process.env.FOLDER_ADMIN_UIDS || process.env.LANDING_ADMIN_UIDS || DEFAULT_LANDING_ADMINS.join(","))
      .split(",").map(v => v.trim()).filter(Boolean)
  );
  if (!user?.uid || !allowed.has(user.uid)) throw new Error("This account is not authorized for the NEELAXMI Folder Manager.");
  if (!isAdmin(user)) throw new Error("Gallery Admin access is required.");
}
function requireFolderSuper(user) {
  if (user?.galleryRole !== "super_admin") throw new Error("This action requires Gallery Super Admin permission.");
}
function folderName(value) {
  const name = clean(value);
  if (!name) throw new Error("Folder name is required.");
  if (name.length > 120) throw new Error("Folder name must be 120 characters or fewer.");
  return name;
}
function pathOf(ancestors, id) {
  return "/" + [...ancestors, id].join("/");
}
function byOrder(a, b) {
  return (Number(a.order ?? 0) - Number(b.order ?? 0)) || String(a.name || "").localeCompare(String(b.name || ""));
}
async function commitBatches(db, operations) {
  for (const part of chunks(operations)) {
    const batch = db.batch();
    for (const operation of part) operation(batch);
    await batch.commit();
  }
}
async function getFolder(db, id) {
  if (!id) return null;
  const snap = await db.collection(FOLDERS).doc(id).get();
  return snap.exists ? shape(snap) : null;
}
async function requireFolder(db, id, label = "Folder") {
  const folder = await getFolder(db, id);
  if (!folder) throw new Error(label + " not found: " + id);
  return folder;
}
async function getChildren(db, parentId, includeInactive = false) {
  const snap = await db.collection(FOLDERS).where("parentId", "==", parentId || null).get();
  return snap.docs.map(shape).filter(f => includeInactive || f.active !== false).sort(byOrder);
}
async function nextOrder(db, parentId) {
  const siblings = await getChildren(db, parentId, true);
  return siblings.length ? Math.max(...siblings.map(f => Number(f.order) || 0)) + 1 : 0;
}

function assignmentDocumentId(quizDocumentId, folderId) {
  return Buffer.from(quizDocumentId + "::" + folderId).toString("base64url");
}
function assignmentRef(db, quizDocumentId, folderId) {
  return db.collection(ASSIGNMENTS).doc(assignmentDocumentId(quizDocumentId, folderId));
}
async function getQuizAssignmentRows(db, quizDocumentId, quizData = {}) {
  const snap = await db.collection(ASSIGNMENTS).where("quizDocumentId", "==", quizDocumentId).get();
  const rows = new Map(snap.docs.map(d => [d.data().folderId, { assignmentDocumentId: d.id, ...d.data() }]));
  // Backward compatibility: a legacy folderId is still treated as an assignment until migrated.
  if (quizData.folderId) rows.set(quizData.folderId, {
    assignmentDocumentId: null, quizDocumentId, quizId: quizData.quizId || quizDocumentId,
    folderId: quizData.folderId, legacy: true
  });
  return [...rows.values()];
}
async function getAssignedQuizRows(db, folderIds, limit = 2000) {
  const ids = [...new Set(folderIds.filter(Boolean))];
  const byDocumentId = new Map();
  for (const group of chunks(ids, 10)) {
    const snap = await db.collection(ASSIGNMENTS).where("folderId", "in", group).limit(limit).get();
    for (const assignment of snap.docs) {
      const data = assignment.data();
      if (!data.quizDocumentId) continue;
      const quizSnap = await db.collection(QUIZZES).doc(data.quizDocumentId).get();
      if (quizSnap.exists) byDocumentId.set(quizSnap.id, { documentId: quizSnap.id, ...quizSnap.data() });
    }
    const legacy = await db.collection(QUIZZES).where("folderId", "in", group).limit(limit).get();
    for (const quiz of legacy.docs) byDocumentId.set(quiz.id, { documentId: quiz.id, ...quiz.data() });
  }
  return [...byDocumentId.values()];
}
async function getQuizAssignmentFolders(db, quizDocumentId, quizData = {}) {
  return (await getQuizAssignmentRows(db, quizDocumentId, quizData)).map(row => row.folderId).filter(Boolean);
}

async function resolvePublishedQuiz(db, reference) {
  const value = clean(reference);
  if (!value) throw new Error("A quiz document ID or quizId is required.");
  const direct = await db.collection(QUIZZES).doc(value).get();
  if (direct.exists) return direct;
  const matches = await db.collection(QUIZZES).where("quizId", "==", value).limit(2).get();
  if (!matches.empty && matches.size === 1) return matches.docs[0];
  if (matches.size > 1) throw new Error('More than one published quiz uses quizId "' + value + '". Supply its Firestore document ID.');
  throw new Error('Published quiz not found by document ID or quizId: "' + value + '".');
}

async function moveFolderCore(db, admin, folderId, newParentId) {
  const folder = await requireFolder(db, folderId);
  const destinationId = newParentId || null;
  if (destinationId === folderId) throw new Error("A folder cannot be its own parent.");
  if ((folder.parentId || null) === destinationId) return { moved: false, folderId };
  const parent = destinationId ? await requireFolder(db, destinationId, "Destination parent") : null;
  if (parent?.active === false) throw new Error("Cannot move a folder into an inactive parent.");
  if (parent && (parent.ancestorIds || []).includes(folderId)) throw new Error("Circular move blocked: destination is inside this folder's subtree.");

  const chainSeen = new Set();
  for (let cursor = parent; cursor; cursor = cursor.parentId ? await getFolder(db, cursor.parentId) : null) {
    if (cursor.id === folderId) throw new Error("Circular move blocked.");
    if (chainSeen.has(cursor.id)) throw new Error("Destination hierarchy already contains a cycle.");
    chainSeen.add(cursor.id);
  }

  const newAncestors = parent ? [...(parent.ancestorIds || []), parent.id] : [];
  const descendantsSnap = await db.collection(FOLDERS).where("ancestorIds", "array-contains", folderId).get();
  const descendants = descendantsSnap.docs.map(shape);
  const rootRef = db.collection(FOLDERS).doc(folderId);
  // Marker makes an interrupted multi-batch subtree rewrite detectable and repairable.
  await rootRef.update({ hierarchyUpdatePending: true, hierarchyUpdatedAt: timestamp(admin) });
  try {
    await rootRef.update({
      parentId: destinationId,
      ancestorIds: newAncestors,
      path: pathOf(newAncestors, folderId),
      depth: newAncestors.length,
      order: await nextOrder(db, destinationId),
      updatedAt: timestamp(admin)
    });
    const operations = descendants.map(descendant => batch => {
      const oldAncestors = Array.isArray(descendant.ancestorIds) ? descendant.ancestorIds : [];
      const index = oldAncestors.indexOf(folderId);
      if (index < 0) throw new Error("Corrupt descendant ancestry for folder " + descendant.id);
      const ancestors = [...newAncestors, ...oldAncestors.slice(index)];
      batch.update(db.collection(FOLDERS).doc(descendant.id), {
        ancestorIds: ancestors,
        path: pathOf(ancestors, descendant.id),
        depth: ancestors.length,
        updatedAt: timestamp(admin)
      });
    });
    await commitBatches(db, operations);
    await rootRef.update({ hierarchyUpdatePending: false, hierarchyUpdatedAt: timestamp(admin) });
    return { moved: true, folderId, newParentId: destinationId, descendantsUpdated: descendants.length };
  } catch (error) {
    // Leave the marker set; repair_folder_hierarchy can safely recompute the subtree.
    throw new Error("Folder move was interrupted. The root is marked hierarchyUpdatePending=true. Run repair_folder_hierarchy for folderId " + folderId + ". Original error: " + (error.message || error));
  }
}

function buildTree(flat, rootId = null) {
  const byId = new Map(flat.map(folder => [folder.id, { ...folder, children: [] }]));
  const roots = [];
  for (const folder of byId.values()) {
    if (rootId && folder.parentId === rootId) {
      roots.push(folder);
      continue;
    }
    const parent = folder.parentId ? byId.get(folder.parentId) : null;
    if (parent && parent.id !== folder.id) parent.children.push(folder);
    else if (!rootId && !folder.parentId) roots.push(folder);
    else if (!parent && !rootId) roots.push(folder);
  }
  for (const folder of byId.values()) folder.children.sort(byOrder);
  roots.sort(byOrder);
  return roots;
}

export function registerFolderAdminTools(server, user, { quizDb, admin }) {
  requireFolderAdmin(user);

  server.registerTool("get_quiz_folder_tree", {
    description: "Read the NEELAXMI quiz folder hierarchy from quiznew-30700/quiz_folders. Returns recursive folders at any depth. Read-only.",
    inputSchema: {
      includeInactive: z.boolean().optional(),
      rootId: z.string().nullable().optional()
    }
  }, async ({ includeInactive = false, rootId = null }) => {
    const snap = await quizDb.collection(FOLDERS).get();
    const flat = snap.docs.map(shape).filter(f => includeInactive || f.active !== false);
    return result({ collection: FOLDERS, folderCount: flat.length, folders: buildTree(flat, rootId) });
  });

  server.registerTool("list_quiz_folder_children", {
    description: "List direct child folders for a parent folder. Omit parentId or pass null for root folders.",
    inputSchema: { parentId: z.string().nullable().optional(), includeInactive: z.boolean().optional() }
  }, async ({ parentId = null, includeInactive = false }) => {
    const rows = await getChildren(quizDb, parentId, includeInactive);
    return result({ parentId, count: rows.length, folders: rows });
  });

  server.registerTool("get_quiz_folder", {
    description: "Fetch one folder by its stable folderId, including parentId, path, ancestorIds, depth and metadata.",
    inputSchema: { folderId: z.string().min(1) }
  }, async ({ folderId }) => result(await getFolder(quizDb, folderId)));

  server.registerTool("get_quizzes_in_folder", {
    description: "List existing published quizzes assigned to a folder through quiz_folder_assignments, while also reading legacy published_quizzes.folderId assignments. One quiz may appear in multiple folders. Set recursive=true to include descendants. Does not change quiz IDs or questions.",
    inputSchema: {
      folderId: z.string().nullable().optional(),
      recursive: z.boolean().optional(),
      includeInactive: z.boolean().optional(),
      limit: z.number().int().min(1).max(2000).optional()
    }
  }, async ({ folderId = null, recursive = false, includeInactive = false, limit = 500 }) => {
    if (folderId) await requireFolder(quizDb, folderId);
    let ids = folderId ? [folderId] : [];
    if (recursive && folderId) {
      const sub = await quizDb.collection(FOLDERS).where("ancestorIds", "array-contains", folderId).get();
      ids = ids.concat(sub.docs.map(d => d.id));
    }
    let rows;
    if (folderId) {
      rows = await getAssignedQuizRows(quizDb, ids, limit);
    } else {
      const snap = await quizDb.collection(QUIZZES).where("folderId", "==", null).limit(limit).get();
      rows = snap.docs.map(d => ({ documentId: d.id, ...d.data() }));
      // Root/uncategorized means no folder assignments of either kind.
      const assigned = await quizDb.collection(ASSIGNMENTS).get();
      const assignedIds = new Set(assigned.docs.map(d => d.data().quizDocumentId).filter(Boolean));
      rows = rows.filter(q => !assignedIds.has(q.documentId));
    }
    const filtered = rows.filter(q => includeInactive || q.active === true)
      .sort((a,b) => (Number(!!b.featured)-Number(!!a.featured)) ||
        (Number(a.sortOrder ?? 9999)-Number(b.sortOrder ?? 9999)) ||
        String(a.title || "").localeCompare(String(b.title || "")));
    return result({ collection: QUIZZES, assignmentCollection: ASSIGNMENTS, folderId, recursive, matched: filtered.length, returned: Math.min(filtered.length, limit), quizzes: filtered.slice(0, limit) });
  });

  server.registerTool("search_quiz_folder_library", {
    description: "Search nested folder names and published quiz metadata. Quiz search recognizes every independent folder assignment plus legacy folderId. Optional folderId limits results to that subtree.",
    inputSchema: { query: z.string().optional(), folderId: z.string().optional(), limit: z.number().int().min(1).max(500).optional() }
  }, async ({ query = "", folderId, limit = 100 }) => {
    const [folderSnap, quizSnap, assignmentSnap] = await Promise.all([
      quizDb.collection(FOLDERS).get(),
      quizDb.collection(QUIZZES).where("active", "==", true).get(),
      quizDb.collection(ASSIGNMENTS).get()
    ]);
    const folders = folderSnap.docs.map(shape).filter(f => f.active !== false);
    const byId = new Map(folders.map(f => [f.id, f]));
    const pathNames = id => {
      const names = [], seen = new Set();
      for (let f = byId.get(id); f && !seen.has(f.id); f = byId.get(f.parentId)) { seen.add(f.id); names.unshift(f.name); }
      return names;
    };
    const inScope = id => !folderId || id === folderId || (byId.get(id)?.ancestorIds || []).includes(folderId);
    if (folderId && !byId.has(folderId)) throw new Error("Search scope folder not found or inactive.");
    const term = clean(query).toLowerCase();
    const assignmentMap = new Map();
    for (const d of assignmentSnap.docs) {
      const row = d.data();
      if (!row.quizDocumentId || !row.folderId) continue;
      if (!assignmentMap.has(row.quizDocumentId)) assignmentMap.set(row.quizDocumentId, new Set());
      assignmentMap.get(row.quizDocumentId).add(row.folderId);
    }
    for (const d of quizSnap.docs) {
      const legacyId = d.data().folderId;
      if (legacyId) {
        if (!assignmentMap.has(d.id)) assignmentMap.set(d.id, new Set());
        assignmentMap.get(d.id).add(legacyId);
      }
    }
    const folderHits = folders.filter(f => f.id !== folderId && inScope(f.id) &&
      (!term || [f.name, f.description, ...pathNames(f.id)].join(" ").toLowerCase().includes(term)))
      .map(f => ({ ...f, pathNames: pathNames(f.id) })).slice(0, limit);
    const quizHits = quizSnap.docs.map(d => {
      const q = { documentId: d.id, ...d.data() };
      const ids = [...(assignmentMap.get(d.id) || [])].filter(inScope);
      return { ...q, assignedFolderIds: [...(assignmentMap.get(d.id) || [])], matchingFolderIds: ids,
        pathNames: ids.flatMap(pathNames) };
    }).filter(q =>
      (!folderId || q.matchingFolderIds.length > 0) &&
      (!term || [q.title,q.quizId,q.description,q.chapter,q.subject,q.exam,...(Array.isArray(q.tags)?q.tags:[]),...q.pathNames].join(" ").toLowerCase().includes(term)))
      .slice(0, limit);
    return result({ assignmentCollection: ASSIGNMENTS, folderCount: folderHits.length, quizCount: quizHits.length, folders: folderHits, quizzes: quizHits });
  });

  server.registerTool("create_quiz_folder", {
    description: "Create a folder at any depth in quiz_folders. Duplicate names are allowed under different parents. Explicit confirm=true required.",
    inputSchema: {
      confirm: z.boolean(), name: z.string().min(1).max(120), parentId: z.string().nullable().optional(),
      description: z.string().optional(), order: z.number().int().optional(), active: z.boolean().optional()
    }
  }, async ({ confirm, name, parentId = null, description = "", order, active = true }) => {
    if (!confirm) throw new Error("Folder creation cancelled. Set confirm=true after reviewing the name and parentId.");
    const normalized = folderName(name);
    const parent = parentId ? await requireFolder(quizDb, parentId, "Parent folder") : null;
    if (parent?.active === false) throw new Error("Cannot create a folder inside an inactive parent.");
    const ref = quizDb.collection(FOLDERS).doc();
    const ancestorIds = parent ? [...(parent.ancestorIds || []), parent.id] : [];
    const data = {
      folderId: ref.id, name: normalized, parentId: parent ? parent.id : null,
      path: pathOf(ancestorIds, ref.id), ancestorIds, depth: ancestorIds.length,
      order: order === undefined ? await nextOrder(quizDb, parentId) : order,
      description: clean(description), active: active !== false,
      createdAt: timestamp(admin), updatedAt: timestamp(admin)
    };
    await ref.set(data);
    return result({ created: true, ...data });
  });

  server.registerTool("update_quiz_folder", {
    description: "Rename a folder or update its description, active status or sibling order. Parent/path changes must use move_quiz_folder. Explicit confirm=true required.",
    inputSchema: {
      confirm: z.boolean(), folderId: z.string().min(1), name: z.string().max(120).optional(),
      description: z.string().optional(), active: z.boolean().optional(), order: z.number().int().optional()
    }
  }, async ({ confirm, folderId, ...patch }) => {
    if (!confirm) throw new Error("Folder update cancelled. Set confirm=true after reviewing the changes.");
    await requireFolder(quizDb, folderId);
    const update = {};
    if (patch.name !== undefined) update.name = folderName(patch.name);
    if (patch.description !== undefined) update.description = clean(patch.description);
    if (patch.active !== undefined) update.active = patch.active;
    if (patch.order !== undefined) update.order = patch.order;
    if (!Object.keys(update).length) throw new Error("No folder fields supplied to update.");
    update.updatedAt = timestamp(admin);
    await quizDb.collection(FOLDERS).doc(folderId).update(update);
    return result({ updated: true, folder: await getFolder(quizDb, folderId) });
  });

  server.registerTool("move_quiz_folder", {
    description: "Move an entire folder subtree under a new parent or to the root. Updates parentId, ancestorIds, path and depth for all descendants. Super Admin only; explicit confirm=true required.",
    inputSchema: { confirm: z.boolean(), folderId: z.string().min(1), newParentId: z.string().nullable() }
  }, async ({ confirm, folderId, newParentId }) => {
    requireFolderSuper(user);
    if (!confirm) throw new Error("Folder move cancelled. Set confirm=true after reviewing the destination.");
    return result(await moveFolderCore(quizDb, admin, folderId, newParentId));
  });

  server.registerTool("reorder_quiz_folders", {
    description: "Set sibling folder order under one parent. Every supplied folderId must be a direct child of parentId. Explicit confirm=true required.",
    inputSchema: { confirm: z.boolean(), parentId: z.string().nullable().optional(), orderedFolderIds: z.array(z.string()).min(1).max(400) }
  }, async ({ confirm, parentId = null, orderedFolderIds }) => {
    if (!confirm) throw new Error("Folder reorder cancelled. Set confirm=true after reviewing the order.");
    const siblings = await getChildren(quizDb, parentId, true);
    const ids = new Set(siblings.map(f => f.id));
    const requested = [...new Set(orderedFolderIds)];
    for (const id of requested) if (!ids.has(id)) throw new Error("Folder " + id + " is not a direct child of the selected parent.");
    const finalIds = [...requested, ...siblings.map(f => f.id).filter(id => !requested.includes(id))];
    await commitBatches(quizDb, finalIds.map((id, index) => batch =>
      batch.update(quizDb.collection(FOLDERS).doc(id), { order: index, updatedAt: timestamp(admin) })
    ));
    return result({ reordered: true, parentId, orderedFolderIds: finalIds });
  });

  server.registerTool("get_published_quiz_folder_assignments", {
    description: "List every folder assigned to one existing published quiz, including new independent assignments and any legacy folderId relationship.",
    inputSchema: { quizReference: z.string().min(1) }
  }, async ({ quizReference }) => {
    const doc = await resolvePublishedQuiz(quizDb, quizReference);
    const assignments = await getQuizAssignmentRows(quizDb, doc.id, doc.data());
    const folders = await Promise.all(assignments.map(async row => {
      const folder = await getFolder(quizDb, row.folderId);
      return { ...row, folderName: folder?.name || null, folderPath: folder?.path || null, folderExists: !!folder };
    }));
    return result({ quizDocumentId: doc.id, quizId: doc.data().quizId || doc.id, assignmentCount: folders.length, assignments: folders });
  });

  server.registerTool("assign_published_quiz_to_folder", {
    description: "Add an independent folder assignment for one existing published quiz. Does not replace or remove its other folder assignments and does not change legacy folderId, quiz UID, questions or content. Resolves Firestore document ID first, then a unique quizId. Explicit confirm=true required.",
    inputSchema: { confirm: z.boolean(), quizReference: z.string().min(1), folderId: z.string().min(1) }
  }, async ({ confirm, quizReference, folderId }) => {
    if (!confirm) throw new Error("Quiz assignment cancelled. Set confirm=true after reviewing quizReference and folderId.");
    const folder = await requireFolder(quizDb, folderId);
    if (folder.active === false) throw new Error("Cannot assign a quiz to an inactive folder.");
    const doc = await resolvePublishedQuiz(quizDb, quizReference);
    const ref = assignmentRef(quizDb, doc.id, folderId);
    const existing = await ref.get();
    if (!existing.exists) await ref.set({
      assignmentId: ref.id, quizDocumentId: doc.id, quizId: doc.data().quizId || doc.id,
      folderId, assignedBy: user.uid, assignedAt: timestamp(admin), updatedAt: timestamp(admin)
    });
    const folders = await getQuizAssignmentFolders(quizDb, doc.id, doc.data());
    return result({ assigned: true, alreadyAssigned: existing.exists, quizDocumentId: doc.id,
      quizId: doc.data().quizId || doc.id, folderId, assignedFolderIds: [...new Set([...folders, folderId])],
      assignmentCollection: ASSIGNMENTS });
  });

  server.registerTool("bulk_assign_published_quizzes_to_folder", {
    description: "Add one folder assignment to multiple existing published quizzes. Existing assignments in other folders are preserved. Does not modify quiz IDs, questions, content or legacy folderId. Explicit confirm=true required; max 400 quiz references per call.",
    inputSchema: { confirm: z.boolean(), quizReferences: z.array(z.string().min(1)).min(1).max(400), folderId: z.string().min(1) }
  }, async ({ confirm, quizReferences, folderId }) => {
    if (!confirm) throw new Error("Bulk quiz assignment cancelled. Set confirm=true after reviewing all quiz references.");
    const folder = await requireFolder(quizDb, folderId);
    if (folder.active === false) throw new Error("Cannot assign quizzes to an inactive folder.");
    const docs = [], seen = new Set();
    for (const reference of quizReferences) {
      const doc = await resolvePublishedQuiz(quizDb, reference);
      if (!seen.has(doc.id)) { seen.add(doc.id); docs.push(doc); }
    }
    let added = 0, alreadyAssigned = 0;
    const operations = [];
    for (const doc of docs) {
      const ref = assignmentRef(quizDb, doc.id, folderId);
      const existing = await ref.get();
      if (existing.exists) { alreadyAssigned++; continue; }
      added++;
      operations.push(batch => batch.set(ref, {
        assignmentId: ref.id, quizDocumentId: doc.id, quizId: doc.data().quizId || doc.id,
        folderId, assignedBy: user.uid, assignedAt: timestamp(admin), updatedAt: timestamp(admin)
      }));
    }
    await commitBatches(quizDb, operations);
    return result({ assigned: added, alreadyAssigned, totalRequested: docs.length,
      quizDocumentIds: docs.map(d => d.id), folderId, assignmentCollection: ASSIGNMENTS });
  });

  server.registerTool("remove_published_quiz_from_folder", {
    description: "Remove exactly one quiz-to-folder relationship. Other folder assignments and the published quiz/questions remain untouched. If the legacy folderId points to this same folder, only that legacy field is cleared. Explicit confirm=true required.",
    inputSchema: { confirm: z.boolean(), quizReference: z.string().min(1), folderId: z.string().min(1) }
  }, async ({ confirm, quizReference, folderId }) => {
    if (!confirm) throw new Error("Assignment removal cancelled. Set confirm=true after reviewing quizReference and folderId.");
    const doc = await resolvePublishedQuiz(quizDb, quizReference);
    const ref = assignmentRef(quizDb, doc.id, folderId);
    const existing = await ref.get();
    const patch = { folderUpdatedAt: timestamp(admin) };
    if (doc.data().folderId === folderId) patch.folderId = admin.firestore.FieldValue.delete();
    if (existing.exists) await ref.delete();
    if (Object.keys(patch).length > 1) await doc.ref.update(patch);
    const remaining = await getQuizAssignmentFolders(quizDb, doc.id, { ...doc.data(), ...(patch.folderId ? {} : {}) });
    return result({ removed: existing.exists || doc.data().folderId === folderId, quizDocumentId: doc.id,
      quizId: doc.data().quizId || doc.id, removedFolderId: folderId,
      remainingFolderIds: remaining.filter(id => id !== folderId), quizDeleted: false,
      assignmentCollection: ASSIGNMENTS });
  });

  server.registerTool("delete_quiz_folder", {
    description: "Delete one folder only. Empty folders can be deleted. Non-empty folders are blocked unless moveContentsToParent=true, which moves child folders and only this folder's quiz assignments to its parent (or uncategorized root). Other quiz-folder assignments and quiz content are preserved. Super Admin only; explicit confirm=true required.",
    inputSchema: {
      confirm: z.boolean(), folderId: z.string().min(1), moveContentsToParent: z.boolean().optional()
    }
  }, async ({ confirm, folderId, moveContentsToParent = false }) => {
    requireFolderSuper(user);
    if (!confirm) throw new Error("Folder deletion cancelled. Set confirm=true after reviewing folderId.");
    const folder = await requireFolder(quizDb, folderId);
    const [children, assignmentSnap, legacyQuizSnap] = await Promise.all([
      getChildren(quizDb, folderId, true),
      quizDb.collection(ASSIGNMENTS).where("folderId", "==", folderId).get(),
      quizDb.collection(QUIZZES).where("folderId", "==", folderId).get()
    ]);
    const assignedDocIds = new Set([
      ...assignmentSnap.docs.map(d => d.data().quizDocumentId).filter(Boolean),
      ...legacyQuizSnap.docs.map(d => d.id)
    ]);
    if ((children.length || assignedDocIds.size) && !moveContentsToParent) {
      throw new Error("Folder is not empty: " + children.length + " child folder(s), " + assignedDocIds.size +
        " quiz assignment(s). Set moveContentsToParent=true to re-home these contents to the parent.");
    }
    if (moveContentsToParent) {
      for (const child of children) await moveFolderCore(quizDb, admin, child.id, folder.parentId || null);
      const ops = [];
      for (const assignment of assignmentSnap.docs) {
        if (folder.parentId) {
          const data = assignment.data();
          const targetRef = assignmentRef(quizDb, data.quizDocumentId, folder.parentId);
          ops.push(batch => batch.set(targetRef, {
            assignmentId: targetRef.id, quizDocumentId: data.quizDocumentId,
            quizId: data.quizId || data.quizDocumentId, folderId: folder.parentId,
            assignedBy: user.uid, assignedAt: timestamp(admin), updatedAt: timestamp(admin),
            movedFromFolderId: folderId
          }, { merge: true }));
        }
        ops.push(batch => batch.delete(assignment.ref));
      }
      for (const quizDoc of legacyQuizSnap.docs) {
        if (folder.parentId) ops.push(batch => batch.update(quizDoc.ref, {
          folderId: folder.parentId, folderUpdatedAt: timestamp(admin)
        }));
        else ops.push(batch => batch.update(quizDoc.ref, {
          folderId: admin.firestore.FieldValue.delete(), folderUpdatedAt: timestamp(admin)
        }));
      }
      await commitBatches(quizDb, ops);
    }
    await quizDb.collection(FOLDERS).doc(folderId).delete();
    return result({ deleted: true, folderId, movedChildFolders: moveContentsToParent ? children.length : 0,
      movedQuizAssignments: moveContentsToParent ? assignedDocIds.size : 0, quizzesDeleted: 0,
      otherFolderAssignmentsPreserved: true, assignmentCollection: ASSIGNMENTS });
  });

  server.registerTool("repair_folder_hierarchy", {
    description: "Repair an interrupted folder subtree move. Recomputes ancestorIds/path/depth from actual parentId links, clears hierarchyUpdatePending after all descendants are repaired. Super Admin only; explicit confirm=true required.",
    inputSchema: { confirm: z.boolean(), folderId: z.string().min(1) }
  }, async ({ confirm, folderId }) => {
    requireFolderSuper(user);
    if (!confirm) throw new Error("Hierarchy repair cancelled. Set confirm=true after reviewing folderId.");
    const root = await requireFolder(quizDb, folderId);
    const allSnap = await quizDb.collection(FOLDERS).get();
    const all = new Map(allSnap.docs.map(doc => [doc.id, { id: doc.id, ...doc.data() }]));
    const parentChain = async id => {
      const chain = [], seen = new Set();
      let current = all.get(id);
      while (current?.parentId) {
        if (seen.has(current.id)) throw new Error("Cycle detected while repairing hierarchy at " + current.id);
        seen.add(current.id);
        const parent = all.get(current.parentId);
        if (!parent) throw new Error("Missing parent " + current.parentId + " for folder " + current.id);
        chain.unshift(parent.id);
        current = parent;
      }
      return chain;
    };
    const affected = [];
    for (const folder of all.values()) {
      if (folder.id === folderId || (folder.ancestorIds || []).includes(folderId)) {
        const ancestors = await parentChain(folder.id);
        affected.push({ id: folder.id, ancestors });
      }
    }
    await commitBatches(quizDb, affected.map(item => batch => batch.update(quizDb.collection(FOLDERS).doc(item.id), {
      ancestorIds: item.ancestors, path: pathOf(item.ancestors, item.id), depth: item.ancestors.length,
      ...(item.id === folderId ? { hierarchyUpdatePending: false, hierarchyUpdatedAt: timestamp(admin) } : {}),
      updatedAt: timestamp(admin)
    })));
    return result({ repaired: true, folderId, foldersUpdated: affected.length, previousPending: !!root.hierarchyUpdatePending });
  });
}
