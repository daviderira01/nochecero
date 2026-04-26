import { Router } from "express";
import { db } from "@workspace/db";
import { reportsTable, usersTable } from "@workspace/db";
import { sql, eq, gte } from "drizzle-orm";
import { GetStatsByTypeQueryParams, GetStatsTrendQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/summary", async (req, res) => {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [total, recent24h, recent7d, verified, pending, users] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(reportsTable),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reportsTable)
      .where(gte(reportsTable.createdAt, last24h)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reportsTable)
      .where(gte(reportsTable.createdAt, last7d)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reportsTable)
      .where(eq(reportsTable.status, "verified")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reportsTable)
      .where(eq(reportsTable.status, "pending")),
    db.select({ count: sql<number>`count(*)::int` }).from(usersTable),
  ]);

  const activeZonesResult = await db
    .select({ zone: reportsTable.locationName })
    .from(reportsTable)
    .groupBy(reportsTable.locationName)
    .where(sql`location_name is not null`);

  res.json({
    totalReports: total[0]?.count ?? 0,
    last24h: recent24h[0]?.count ?? 0,
    last7d: recent7d[0]?.count ?? 0,
    verifiedReports: verified[0]?.count ?? 0,
    activeZones: activeZonesResult.length,
    totalUsers: users[0]?.count ?? 0,
    pendingModeration: pending[0]?.count ?? 0,
  });
});

router.get("/by-type", async (req, res) => {
  const parsed = GetStatsByTypeQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { days } = parsed.data;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      type: reportsTable.incidentType,
      count: sql<number>`count(*)::int`,
    })
    .from(reportsTable)
    .where(gte(reportsTable.createdAt, since))
    .groupBy(reportsTable.incidentType);

  res.json({ counts: rows.map((r) => ({ type: r.type, count: r.count })) });
});

router.get("/trend", async (req, res) => {
  const parsed = GetStatsTrendQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { days } = parsed.data;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      date: sql<string>`date_trunc('day', created_at)::date::text`,
      count: sql<number>`count(*)::int`,
    })
    .from(reportsTable)
    .where(gte(reportsTable.createdAt, since))
    .groupBy(sql`date_trunc('day', created_at)`)
    .orderBy(sql`date_trunc('day', created_at)`);

  res.json({ trend: rows });
});

export default router;
