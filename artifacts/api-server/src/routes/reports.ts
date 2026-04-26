import { Router } from "express";
import { db } from "@workspace/db";
import { reportsTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  ListReportsQueryParams,
  CreateReportBody,
  UpdateReportBody,
  GetRecentReportsQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parsed = ListReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { limit, offset, type } = parsed.data;

  const conditions = [];
  if (type) {
    conditions.push(eq(reportsTable.incidentType, type as any));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(reportsTable)
      .where(whereClause)
      .orderBy(desc(reportsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reportsTable)
      .where(whereClause),
  ]);

  res.json({ reports: rows.map(formatReport), total: countResult[0]?.count ?? 0 });
});

router.post("/", async (req, res) => {
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }

  const { lat, lng, mediaUrls, ...rest } = parsed.data;
  const [report] = await db
    .insert(reportsTable)
    .values({
      ...rest,
      lat: String(lat),
      lng: String(lng),
      mediaUrls: mediaUrls ?? [],
    })
    .returning();

  res.status(201).json(formatReport(report));
});

router.get("/recent", async (req, res) => {
  const parsed = GetRecentReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { limit } = parsed.data;

  const rows = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt))
    .limit(limit);

  res.json({ reports: rows.map(formatReport), total: rows.length });
});

router.get("/heatmap", async (req, res) => {
  const rows = await db
    .select({
      lat: reportsTable.lat,
      lng: reportsTable.lng,
      incidentType: reportsTable.incidentType,
    })
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt))
    .limit(500);

  const points = rows.map((r) => ({
    lat: parseFloat(String(r.lat)),
    lng: parseFloat(String(r.lng)),
    weight: 1,
    incidentType: r.incidentType,
  }));

  res.json({ points });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [report] = await db.select().from(reportsTable).where(eq(reportsTable.id, id));
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.json(formatReport(report));
});

router.patch("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = UpdateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [updated] = await db
    .update(reportsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(reportsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.json(formatReport(updated));
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db.delete(reportsTable).where(eq(reportsTable.id, id));
  res.status(204).send();
});

function formatReport(r: typeof reportsTable.$inferSelect) {
  return {
    ...r,
    id: String(r.id),
    lat: parseFloat(String(r.lat)),
    lng: parseFloat(String(r.lng)),
    mediaUrls: r.mediaUrls ?? [],
  };
}

export default router;
