import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  limit as fsLimit,
  startAfter,
  Timestamp,
  serverTimestamp,
  QueryDocumentSnapshot,
  DocumentData,
  onSnapshot,
  runTransaction,
  increment,
} from "firebase/firestore";
import { useEffect, useState, useCallback } from "react";
import { db } from "./firebase";

export interface Report {
  id: string;
  title: string;
  description: string;
  incidentType: string;
  lat: number;
  lng: number;
  locationName: string;
  reporterName: string;
  reporterId: string | null;
  reporterRank?: string;
  zone?: string;
  verified: boolean;
  mediaUrls: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  authorRank: string;
  text: string;
  photoUrl: string | null;
  parentId: string | null;
  mentions: string[];
  reactions: { confirm: number; dispute: number; share: number };
  reactedBy: Record<string, "confirm" | "dispute" | "share">;
  createdAt: string;
}

export interface IntelEntry {
  id: string;
  title: string;
  content: string;
  source: string;
  verified: boolean;
  credibilityScore: number;
  submitterName: string;
  tags: string[];
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  displayName: string;
  points: number;
  rank: string;
  zone: string;
  totalReports: number;
  verifiedReports: number;
}

// ─── Rank system ─────────────────────────────────────────────────────────────

export const RANKS = [
  { name: "Observador",     min: 0,    color: "text-slate-400",   bg: "bg-slate-800/60" },
  { name: "Vigía",          min: 100,  color: "text-blue-400",    bg: "bg-blue-900/60" },
  { name: "Centinela",      min: 500,  color: "text-green-400",   bg: "bg-green-900/60" },
  { name: "Guardián",       min: 1500, color: "text-yellow-400",  bg: "bg-yellow-900/60" },
  { name: "Elite Nocturno", min: 5000, color: "text-primary",     bg: "bg-primary/20" },
] as const;

export type RankName = typeof RANKS[number]["name"];

export function calculateRank(points: number): RankName {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (points >= RANKS[i].min) return RANKS[i].name;
  }
  return "Observador";
}

export function getRankInfo(rankName: RankName) {
  return RANKS.find((r) => r.name === rankName) ?? RANKS[0];
}

export function getNextRank(points: number) {
  for (let i = 0; i < RANKS.length; i++) {
    if (points < RANKS[i].min) return RANKS[i];
  }
  return null;
}

export async function awardPoints(uid: string, amount: number, _reason?: string) {
  try {
    const userRef = doc(db, "users", uid);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) return;
      if (snap.data().suspiciousDevice === true) return;
      const current = (snap.data().points as number) ?? 0;
      const newPoints = Math.max(0, current + amount);
      const newRank = calculateRank(newPoints);
      tx.update(userRef, {
        points: newPoints,
        rank: newRank,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    console.warn("[awardPoints] failed:", err);
  }
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

export function useLeaderboard(zone?: string) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    let q = query(
      collection(db, "users"),
      orderBy("points", "desc"),
      fsLimit(20)
    );
    if (zone) {
      q = query(
        collection(db, "users"),
        where("zone", "==", zone),
        orderBy("points", "desc"),
        fsLimit(20)
      );
    }
    const unsub = onSnapshot(q, (snap) => {
      setEntries(
        snap.docs.map((d) => ({
          id: d.id,
          displayName: (d.data().displayName as string) ?? "Ciudadano",
          points: (d.data().points as number) ?? 0,
          rank: (d.data().rank as string) ?? "Observador",
          zone: (d.data().zone as string) ?? "",
          totalReports: (d.data().totalReports as number) ?? 0,
          verifiedReports: (d.data().verifiedReports as number) ?? 0,
        }))
      );
      setLoading(false);
    });
    return unsub;
  }, [zone]);

  return { entries, loading };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function docToReport(d: QueryDocumentSnapshot<DocumentData>): Report {
  const data = d.data();
  return {
    id: d.id,
    title: data.title ?? "",
    description: data.description ?? "",
    incidentType: data.incidentType ?? "homicide",
    lat: data.lat ?? 0,
    lng: data.lng ?? 0,
    locationName: data.locationName ?? "",
    reporterName: data.reporterName ?? "Anónimo",
    reporterId: data.reporterId ?? null,
    reporterRank: data.reporterRank ?? undefined,
    zone: data.zone ?? undefined,
    verified: data.verified ?? false,
    mediaUrls: data.mediaUrls ?? [],
    createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
  };
}

function docToIntel(d: QueryDocumentSnapshot<DocumentData>): IntelEntry {
  const data = d.data();
  return {
    id: d.id,
    title: data.title ?? "",
    content: data.content ?? "",
    source: data.source ?? "",
    verified: data.verified ?? false,
    credibilityScore: data.credibilityScore ?? 0,
    submitterName: data.submitterName ?? "Anónimo",
    tags: data.tags ?? [],
    createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
  };
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useReports(opts?: { type?: string; pageSize?: number }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    const col = collection(db, "reports");
    let q = query(col, orderBy("createdAt", "desc"), fsLimit(opts?.pageSize ?? 100));
    if (opts?.type) {
      q = query(col, where("incidentType", "==", opts.type), orderBy("createdAt", "desc"), fsLimit(opts?.pageSize ?? 100));
    }
    const unsub = onSnapshot(
      q,
      (snap) => {
        setReports(snap.docs.map(docToReport));
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
    return unsub;
  }, [opts?.type, opts?.pageSize]);

  return { reports, loading, error };
}

export function useRecentReports(count = 5) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"), fsLimit(count));
    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(docToReport));
      setLoading(false);
    });
    return unsub;
  }, [count]);

  return { reports, loading };
}

export function useAllReportsForMap() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"), fsLimit(500));
    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(docToReport));
      setLoading(false);
    });
    return unsub;
  }, []);

  return { reports, loading };
}

export function useStats() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalReports: 0,
    last24h: 0,
    last7d: 0,
    verifiedReports: 0,
    activeZones: 0,
    pendingModeration: 0,
  });
  const [byType, setByType] = useState<{ type: string; count: number }[]>([]);
  const [trend, setTrend] = useState<{ date: string; count: number }[]>([]);

  useEffect(() => {
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"), fsLimit(500));
    const unsub = onSnapshot(q, (snap) => {
      const all = snap.docs.map(docToReport);
      const now = Date.now();
      const h24 = now - 86400000;
      const d7 = now - 7 * 86400000;

      const typeCounts: Record<string, number> = {};
      const dayCounts: Record<string, number> = {};
      const zones = new Set<string>();

      for (const r of all) {
        const ts = new Date(r.createdAt).getTime();
        typeCounts[r.incidentType] = (typeCounts[r.incidentType] ?? 0) + 1;
        if (r.locationName) zones.add(r.locationName);
        const day = r.createdAt.slice(0, 10);
        dayCounts[day] = (dayCounts[day] ?? 0) + 1;
      }

      const counts = Object.entries(typeCounts)
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count);

      const trendArr = Object.entries(dayCounts)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));

      setSummary({
        totalReports: all.length,
        last24h: all.filter((r) => new Date(r.createdAt).getTime() > h24).length,
        last7d: all.filter((r) => new Date(r.createdAt).getTime() > d7).length,
        verifiedReports: all.filter((r) => r.verified).length,
        activeZones: zones.size,
        pendingModeration: all.filter((r) => !r.verified).length,
      });
      setByType(counts);
      setTrend(trendArr);
      setLoading(false);
    });
    return unsub;
  }, []);

  return { loading, summary, byType, trend };
}

export function useIntel(onlyVerified = false) {
  const [entries, setEntries] = useState<IntelEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q;
    if (onlyVerified) {
      q = query(collection(db, "intel"), where("verified", "==", true), orderBy("createdAt", "desc"), fsLimit(50));
    } else {
      q = query(collection(db, "intel"), orderBy("createdAt", "desc"), fsLimit(50));
    }
    const unsub = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map(docToIntel));
      setLoading(false);
    });
    return unsub;
  }, [onlyVerified]);

  return { entries, loading };
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function createReport(data: Omit<Report, "id" | "createdAt" | "updatedAt" | "verified">) {
  const docRef = await addDoc(collection(db, "reports"), {
    ...data,
    verified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function createIntel(data: Omit<IntelEntry, "id" | "createdAt">) {
  const docRef = await addDoc(collection(db, "intel"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getUserProfile(uid: string) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getReportById(id: string): Promise<Report | null> {
  const snap = await getDoc(doc(db, "reports", id));
  if (!snap.exists()) return null;
  return docToReport(snap as QueryDocumentSnapshot<DocumentData>);
}

export async function setUserProfile(uid: string, data: Record<string, unknown>) {
  await updateDoc(doc(db, "users", uid), { ...data, updatedAt: serverTimestamp() });
}

function hashToCode(seed: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return "VIGIA-" + (hash >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}

async function generateUniqueReferralCode(uid: string): Promise<string> {
  let code = hashToCode(uid);
  for (let attempt = 1; attempt <= 5; attempt++) {
    const q = query(collection(db, "users"), where("referralCode", "==", code), fsLimit(1));
    const snap = await getDocs(q);
    if (snap.empty || snap.docs[0].id === uid) break;
    code = hashToCode(uid + `_v${attempt}_` + uid.slice(-4));
  }
  return code;
}

export async function createUserProfile(uid: string, data: Record<string, unknown>) {
  const referralCode = await generateUniqueReferralCode(uid);
  await setDoc(doc(db, "users", uid), {
    ...data,
    referralCode,
    referralProcessed: false,
    suspiciousDevice: false,
    phoneVerified: false,
    points: 0,
    rank: "Observador",
    reputationScore: 0,
    totalReports: 0,
    verifiedReports: 0,
    verificationLevel: "anonymous",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ─── Comments ─────────────────────────────────────────────────────────────────

function docToComment(d: QueryDocumentSnapshot<DocumentData>): Comment {
  const data = d.data();
  return {
    id: d.id,
    authorId: data.authorId ?? "",
    authorName: data.authorName ?? "Anónimo",
    authorRank: data.authorRank ?? "Observador",
    text: data.text ?? "",
    photoUrl: data.photoUrl ?? null,
    parentId: data.parentId ?? null,
    mentions: data.mentions ?? [],
    reactions: {
      confirm: data.reactions?.confirm ?? 0,
      dispute: data.reactions?.dispute ?? 0,
      share: data.reactions?.share ?? 0,
    },
    reactedBy: data.reactedBy ?? {},
    createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
  };
}

export function useComments(reportId: string, pageSize = 20) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(pageSize);

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    const q = query(
      collection(db, "reports", reportId, "comments"),
      orderBy("createdAt", "asc"),
      fsLimit(page + 1)
    );
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.slice(0, page);
      setComments(docs.map(docToComment));
      setHasMore(snap.docs.length > page);
      setLoading(false);
    });
    return unsub;
  }, [reportId, page]);

  const loadMore = () => setPage((p) => p + pageSize);

  return { comments, loading, hasMore, loadMore };
}

export function newCommentId(reportId: string): string {
  return doc(collection(db, "reports", reportId, "comments")).id;
}

async function persistMentionNotifications(
  text: string,
  mentionUids: string[],
  fromName: string,
  reportId: string
): Promise<void> {
  if (!mentionUids.length) return;
  await Promise.all(
    mentionUids.slice(0, 10).map((uid) =>
      setDoc(doc(db, "notifications", uid, "pending", `${Date.now()}_${Math.random().toString(36).slice(2)}`), {
        type: "mention",
        fromName,
        reportId,
        textSnippet: text.slice(0, 100),
        read: false,
        createdAt: serverTimestamp(),
      })
    )
  );
}

export async function addComment(
  reportId: string,
  data: {
    authorId: string;
    authorName: string;
    authorRank: string;
    text: string;
    photoUrl?: string | null;
    mentions?: string[];
    commentId?: string;
  }
): Promise<string> {
  const commentRef = data.commentId
    ? doc(db, "reports", reportId, "comments", data.commentId)
    : doc(collection(db, "reports", reportId, "comments"));

  const mentionUids = Array.from(new Set(data.mentions ?? []));

  await setDoc(commentRef, {
    authorId: data.authorId,
    authorName: data.authorName,
    authorRank: data.authorRank,
    text: data.text,
    photoUrl: data.photoUrl ?? null,
    parentId: null,
    mentions: mentionUids,
    reactions: { confirm: 0, dispute: 0, share: 0 },
    reactedBy: {},
    createdAt: serverTimestamp(),
  });

  if (mentionUids.length > 0) {
    void persistMentionNotifications(data.text, mentionUids, data.authorName, reportId);
  }

  return commentRef.id;
}

export async function addReply(
  reportId: string,
  parentId: string,
  data: {
    authorId: string;
    authorName: string;
    authorRank: string;
    text: string;
    photoUrl?: string | null;
    mentions?: string[];
    commentId?: string;
  }
): Promise<string> {
  const commentRef = data.commentId
    ? doc(db, "reports", reportId, "comments", data.commentId)
    : doc(collection(db, "reports", reportId, "comments"));

  const mentionUids = Array.from(new Set(data.mentions ?? []));

  await setDoc(commentRef, {
    authorId: data.authorId,
    authorName: data.authorName,
    authorRank: data.authorRank,
    text: data.text,
    photoUrl: data.photoUrl ?? null,
    parentId,
    mentions: mentionUids,
    reactions: { confirm: 0, dispute: 0, share: 0 },
    reactedBy: {},
    createdAt: serverTimestamp(),
  });

  if (mentionUids.length > 0) {
    void persistMentionNotifications(data.text, mentionUids, data.authorName, reportId);
  }

  return commentRef.id;
}


export async function toggleReaction(
  reportId: string,
  commentId: string,
  uid: string,
  reaction: "confirm" | "dispute" | "share"
): Promise<void> {
  const commentRef = doc(db, "reports", reportId, "comments", commentId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(commentRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const reactedBy: Record<string, "confirm" | "dispute" | "share"> = data.reactedBy ?? {};
    const reactions = {
      confirm: data.reactions?.confirm ?? 0,
      dispute: data.reactions?.dispute ?? 0,
      share: data.reactions?.share ?? 0,
    };
    const prev = reactedBy[uid];

    if (prev === reaction) {
      delete reactedBy[uid];
      reactions[reaction] = Math.max(0, reactions[reaction] - 1);
    } else {
      if (prev) reactions[prev] = Math.max(0, reactions[prev] - 1);
      reactedBy[uid] = reaction;
      reactions[reaction] = (reactions[reaction] ?? 0) + 1;
    }
    tx.update(commentRef, { reactions, reactedBy });
  });
}

export async function searchUsersByName(
  prefix: string,
  zone?: string,
  maxResults = 5
): Promise<Array<{ id: string; displayName: string; rank: string }>> {
  if (!prefix || prefix.length < 2) return [];
  let q;
  if (zone) {
    q = query(
      collection(db, "users"),
      where("zone", "==", zone),
      where("displayName", ">=", prefix),
      where("displayName", "<=", prefix + "\uf8ff"),
      fsLimit(maxResults)
    );
  } else {
    q = query(
      collection(db, "users"),
      where("displayName", ">=", prefix),
      where("displayName", "<=", prefix + "\uf8ff"),
      fsLimit(maxResults)
    );
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    displayName: d.data().displayName ?? "Usuario",
    rank: d.data().rank ?? "Observador",
  }));
}

export async function consumeMentionNotifications(uid: string): Promise<Array<{ fromName: string; reportId: string; textSnippet: string }>> {
  const q = query(
    collection(db, "notifications", uid, "pending"),
    where("read", "==", false),
    where("type", "==", "mention"),
    fsLimit(10)
  );
  const snap = await getDocs(q);
  if (snap.empty) return [];
  await Promise.all(snap.docs.map((d) => setDoc(d.ref, { read: true }, { merge: true })));
  return snap.docs.map((d) => ({
    fromName: d.data().fromName ?? "Alguien",
    reportId: d.data().reportId ?? "",
    textSnippet: d.data().textSnippet ?? "",
  }));
}

export async function seedFirestore() {
  const snap = await getDocs(query(collection(db, "reports"), fsLimit(1)));
  if (!snap.empty) return;

  const seedReports = [
    { title: "Enfrentamiento armado en zona rural", description: "Grupos armados sostuvieron combate durante 3 horas en vereda Los Pinos.", incidentType: "armed_confrontation", lat: 5.853, lng: -75.123, locationName: "Urrao, Antioquia", reporterName: "Periodista Verificado", reporterId: null, mediaUrls: [], verified: true },
    { title: "Masacre en municipio fronterizo", description: "Cuatro personas fueron asesinadas en zona rural del municipio de Tumaco.", incidentType: "massacre", lat: 1.8, lng: -78.8, locationName: "Tumaco, Nariño", reporterName: "Policía Nacional", reporterId: null, mediaUrls: [], verified: true },
    { title: "Artefacto explosivo en vía principal", description: "Cilindro bomba explotó en la vía que comunica San Vicente del Caguán con Florencia.", incidentType: "explosive", lat: 2.1, lng: -74.8, locationName: "San Vicente del Caguán, Caquetá", reporterName: "Ciudadano Verificado", reporterId: null, mediaUrls: [], verified: true },
    { title: "Secuestro de comerciante en zona cafetera", description: "Hombre de 52 años fue retenido por grupo armado en carretera entre Manizales y Riosucio.", incidentType: "kidnapping", lat: 5.07, lng: -75.5, locationName: "Manizales, Caldas", reporterName: "Familia de la víctima", reporterId: null, mediaUrls: [], verified: false },
    { title: "Ataque con drones a instalación militar", description: "Drones cargados con explosivos atacaron base militar en el Catatumbo.", incidentType: "drone_attack", lat: 8.0, lng: -73.3, locationName: "Norte de Santander", reporterName: "Fuerzas Militares", reporterId: null, mediaUrls: [], verified: true },
    { title: "Homicidio selectivo de líder social", description: "Líder comunitario fue asesinado frente a su residencia en municipio del Cauca.", incidentType: "homicide", lat: 2.44, lng: -76.6, locationName: "Toribío, Cauca", reporterName: "Defensoría del Pueblo", reporterId: null, mediaUrls: [], verified: true },
    { title: "Extorsión sistemática a transportadores", description: "Red de extorsión cobra vacunas semanales a transportadores de carga en corredor vial.", incidentType: "extortion", lat: 10.9, lng: -74.8, locationName: "Barranquilla, Atlántico", reporterName: "Asociación de Transportadores", reporterId: null, mediaUrls: [], verified: false },
    { title: "Ataque a torre de energía eléctrica", description: "Infraestructura eléctrica fue dinamitada dejando sin servicio a tres municipios.", incidentType: "infrastructure_attack", lat: 6.25, lng: -75.6, locationName: "Medellín, Antioquia", reporterName: "EPM", reporterId: null, mediaUrls: [], verified: true },
    { title: "Paro armado en región del Pacífico", description: "Grupo armado decretó paro de 72 horas paralizando actividades en tres municipios del Chocó.", incidentType: "armed_strike", lat: 5.7, lng: -76.7, locationName: "Quibdó, Chocó", reporterName: "Ciudadano Verificado", reporterId: null, mediaUrls: [], verified: false },
    { title: "Desplazamiento masivo por combates", description: "Más de 200 familias abandonaron sus viviendas tras combates entre grupos armados.", incidentType: "displacement", lat: 7.9, lng: -76.6, locationName: "Apartadó, Antioquia", reporterName: "ACNUR", reporterId: null, mediaUrls: [], verified: true },
  ];

  const seedIntel = [
    { title: "Grupo armado refuerza presencia en corredor", content: "Fuentes en la región confirman movimiento de tropas de grupo armado ilegal hacia zonas de interés estratégico en el corredor montañoso.", source: "Red de fuentes locales", verified: true, credibilityScore: 82, submitterName: "Ana Torres", tags: ["grupos-armados", "corredor", "estrategia"] },
    { title: "Alerta por posible operación de drogas en puerto", content: "Inteligencia señala posible envío de cargamento ilícito a través de puerto marítimo en los próximos días.", source: "Fuente confidencial", verified: false, credibilityScore: 55, submitterName: "Ciudadano verificado", tags: ["narcotráfico", "puerto", "alerta"] },
    { title: "Reclutamiento forzado de menores en zona rural", content: "Testimonios de familiares confirman reclutamiento sistemático de jóvenes entre 14 y 17 años en veredas del municipio.", source: "CICR - Cruz Roja", verified: true, credibilityScore: 91, submitterName: "Policía Nacional", tags: ["reclutamiento", "menores", "derechos-humanos"] },
    { title: "Amenazas a líderes sociales en norte del país", content: "Al menos 5 líderes comunitarios han recibido amenazas de muerte en la última semana. Algunos ya se desplazaron.", source: "Defensoría del Pueblo", verified: true, credibilityScore: 88, submitterName: "Ana Torres", tags: ["líderes-sociales", "amenazas", "desplazamiento"] },
  ];

  await Promise.all(
    seedReports.map((r) => addDoc(collection(db, "reports"), { ...r, createdAt: Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 86400000)), updatedAt: serverTimestamp() }))
  );
  await Promise.all(
    seedIntel.map((i) => addDoc(collection(db, "intel"), { ...i, createdAt: serverTimestamp() }))
  );
}

// ─── Referral system ──────────────────────────────────────────────────────────

export async function getReferralCodeOwner(code: string): Promise<string | null> {
  if (!code || code.trim().length < 3) return null;
  const q = query(
    collection(db, "users"),
    where("referralCode", "==", code.trim().toUpperCase()),
    fsLimit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].id;
}

export async function processReferralReward(newUid: string, referrerUid: string): Promise<void> {
  if (!newUid || !referrerUid || newUid === referrerUid) return;
  const newUserRef = doc(db, "users", newUid);
  const referrerRef = doc(db, "users", referrerUid);
  await runTransaction(db, async (tx) => {
    const newSnap = await tx.get(newUserRef);
    if (!newSnap.exists()) return;
    if (newSnap.data().referralProcessed === true) return;
    if (newSnap.data().suspiciousDevice === true) return;

    const newPoints = ((newSnap.data().points as number) ?? 0) + 50;
    tx.update(newUserRef, {
      points: newPoints,
      rank: calculateRank(newPoints),
      referralProcessed: true,
      updatedAt: serverTimestamp(),
    });

    const refSnap = await tx.get(referrerRef);
    if (refSnap.exists() && refSnap.data().suspiciousDevice !== true) {
      const refPoints = ((refSnap.data().points as number) ?? 0) + 180;
      tx.update(referrerRef, {
        points: refPoints,
        rank: calculateRank(refPoints),
        updatedAt: serverTimestamp(),
      });
    }
  });
}

export async function updateDeviceFingerprint(uid: string, fingerprint: string): Promise<void> {
  if (!uid || !fingerprint) return;
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return;
  if (snap.data().deviceFingerprint) return;

  const q = query(
    collection(db, "users"),
    where("deviceFingerprint", "==", fingerprint),
    fsLimit(2)
  );
  const existing = await getDocs(q);
  const isSuspicious = existing.docs.some((d) => d.id !== uid);

  await updateDoc(userRef, {
    deviceFingerprint: fingerprint,
    suspiciousDevice: isSuspicious,
    updatedAt: serverTimestamp(),
  });
}

export async function getReferredUsers(
  uid: string
): Promise<Array<{ id: string; displayName: string; createdAt: string }>> {
  const q = query(
    collection(db, "users"),
    where("referredBy", "==", uid),
    orderBy("createdAt", "desc"),
    fsLimit(50)
  );
  const snap = await getDocs(q);
  return snap.docs
    .filter((d) => d.data().referralProcessed === true)
    .map((d) => ({
      id: d.id,
      displayName: (d.data().displayName as string) ?? "Ciudadano",
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
    }));
}

export async function processPendingReferral(uid: string): Promise<void> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return;
  const data = snap.data();
  if (!data.referredBy || data.referralProcessed === true) return;
  if (data.suspiciousDevice === true) return;
  await processReferralReward(uid, data.referredBy as string);
}
