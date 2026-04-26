import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, reportsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { UpdateUserBody, GetUserReportsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(formatUser(user));
});

router.patch("/:id", async (req, res) => {
  const { id } = req.params;

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(formatUser(updated));
});

router.get("/:id/reports", async (req, res) => {
  const { id } = req.params;
  const parsed = GetUserReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { limit } = parsed.data;

  const rows = await db
    .select()
    .from(reportsTable)
    .where(eq(reportsTable.reporterId, id))
    .orderBy(desc(reportsTable.createdAt))
    .limit(limit);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reportsTable)
    .where(eq(reportsTable.reporterId, id));

  res.json({
    reports: rows.map((r) => ({
      ...r,
      id: String(r.id),
      lat: parseFloat(String(r.lat)),
      lng: parseFloat(String(r.lng)),
      mediaUrls: r.mediaUrls ?? [],
    })),
    total: countResult[0]?.count ?? 0,
  });
});

function formatUser(u: typeof usersTable.$inferSelect) {
  return {
    ...u,
    email: u.email ?? null,
    avatarUrl: u.avatarUrl ?? null,
    zone: u.zone ?? null,
  };
}

export default router;
