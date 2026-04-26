import { Router } from "express";
import { db } from "@workspace/db";
import { intelTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { ListIntelQueryParams, CreateIntelBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parsed = ListIntelQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { limit, offset, verified } = parsed.data;

  const rows = await db
    .select()
    .from(intelTable)
    .where(verified !== undefined ? eq(intelTable.verified, verified) : undefined)
    .orderBy(desc(intelTable.createdAt))
    .limit(limit)
    .offset(offset);

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(intelTable);

  res.json({ entries: rows.map(formatIntel), total: countResult[0]?.count ?? 0 });
});

router.post("/", async (req, res) => {
  const parsed = CreateIntelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }

  const [entry] = await db
    .insert(intelTable)
    .values({ ...parsed.data, tags: parsed.data.tags ?? [] })
    .returning();

  res.status(201).json(formatIntel(entry));
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [entry] = await db.select().from(intelTable).where(eq(intelTable.id, id));
  if (!entry) {
    res.status(404).json({ error: "Intel not found" });
    return;
  }

  res.json(formatIntel(entry));
});

function formatIntel(i: typeof intelTable.$inferSelect) {
  return {
    ...i,
    id: String(i.id),
    tags: i.tags ?? [],
  };
}

export default router;
