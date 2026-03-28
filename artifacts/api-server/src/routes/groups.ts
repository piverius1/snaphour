import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { groupsTable, groupMembersTable, snapsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function getGroupWithMembers(groupId: string) {
  const group = await db
    .select()
    .from(groupsTable)
    .where(eq(groupsTable.id, groupId))
    .limit(1);

  if (group.length === 0) return null;

  const members = await db
    .select()
    .from(groupMembersTable)
    .where(eq(groupMembersTable.groupId, groupId));

  return {
    id: group[0].id,
    name: group[0].name,
    code: group[0].code,
    createdBy: group[0].createdBy,
    createdAt: group[0].createdAt.toISOString(),
    members: members.map((m) => ({
      id: m.userId,
      name: m.name,
      username: m.username,
    })),
  };
}

// POST /api/groups — create a group
router.post("/groups", async (req, res) => {
  const { name, userId, userName, username } = req.body;
  if (!name || !userId || !userName || !username) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  let code = generateCode();
  // ensure unique code
  let existing = await db
    .select()
    .from(groupsTable)
    .where(eq(groupsTable.code, code))
    .limit(1);
  while (existing.length > 0) {
    code = generateCode();
    existing = await db
      .select()
      .from(groupsTable)
      .where(eq(groupsTable.code, code))
      .limit(1);
  }

  const id = randomUUID();
  await db.insert(groupsTable).values({ id, name, code, createdBy: userId });
  await db
    .insert(groupMembersTable)
    .values({ groupId: id, userId, name: userName, username });

  const group = await getGroupWithMembers(id);
  res.status(201).json(group);
});

// POST /api/groups/join — join by code
router.post("/groups/join", async (req, res) => {
  const { code, userId, userName, username } = req.body;
  if (!code || !userId || !userName || !username) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const found = await db
    .select()
    .from(groupsTable)
    .where(eq(groupsTable.code, code.toUpperCase()))
    .limit(1);

  if (found.length === 0) {
    res.status(404).json({ error: "Group not found. Check the code and try again." });
    return;
  }

  const groupId = found[0].id;

  // Check if already a member
  const alreadyMember = await db
    .select()
    .from(groupMembersTable)
    .where(
      and(
        eq(groupMembersTable.groupId, groupId),
        eq(groupMembersTable.userId, userId)
      )
    )
    .limit(1);

  if (alreadyMember.length === 0) {
    await db
      .insert(groupMembersTable)
      .values({ groupId, userId, name: userName, username });
  }

  const group = await getGroupWithMembers(groupId);
  res.status(200).json(group);
});

// GET /api/groups/user/:userId — get all groups for a user
router.get("/groups/user/:userId", async (req, res) => {
  const { userId } = req.params;

  const memberships = await db
    .select()
    .from(groupMembersTable)
    .where(eq(groupMembersTable.userId, userId));

  const groups = await Promise.all(
    memberships.map((m) => getGroupWithMembers(m.groupId))
  );

  res.json(groups.filter(Boolean));
});

// GET /api/groups/:id — get group details
router.get("/groups/:id", async (req, res) => {
  const group = await getGroupWithMembers(req.params.id);
  if (!group) {
    res.status(404).json({ error: "Group not found" });
    return;
  }
  res.json(group);
});

// GET /api/groups/:id/snaps — get snaps for a group
router.get("/groups/:id/snaps", async (req, res) => {
  const snaps = await db
    .select()
    .from(snapsTable)
    .where(eq(snapsTable.groupId, req.params.id));

  res.json(
    snaps.map((s) => ({
      id: s.id,
      groupId: s.groupId,
      userId: s.userId,
      userName: s.userName,
      imageData: s.imageData,
      caption: s.caption ?? undefined,
      hour: s.hour,
      createdAt: s.createdAt.toISOString(),
    }))
  );
});

// POST /api/groups/:id/snaps — post a snap
router.post("/groups/:id/snaps", async (req, res) => {
  const { userId, userName, imageData, caption, hour } = req.body;
  if (!userId || !userName || !imageData || hour === undefined) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const id = randomUUID();
  await db.insert(snapsTable).values({
    id,
    groupId: req.params.id,
    userId,
    userName,
    imageData,
    caption: caption || null,
    hour,
  });

  const snap = await db
    .select()
    .from(snapsTable)
    .where(eq(snapsTable.id, id))
    .limit(1);

  const s = snap[0];
  res.status(201).json({
    id: s.id,
    groupId: s.groupId,
    userId: s.userId,
    userName: s.userName,
    imageData: s.imageData,
    caption: s.caption ?? undefined,
    hour: s.hour,
    createdAt: s.createdAt.toISOString(),
  });
});

export default router;
