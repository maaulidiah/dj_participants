// Netlify Function: cek kode akses, lalu ambil data peserta SIMAKSI dari Supabase.
// Kunci database hanya ada di environment variable Netlify, tidak pernah dikirim ke browser.
import { timingSafeEqual } from "node:crypto";

const J = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const norm = (s) => String(s ?? "").trim().toUpperCase();
const same = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

async function sb(path) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key };
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
  const r = await fetch(process.env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + path, { headers });
  if (!r.ok) throw new Error("supabase " + r.status);
  return r.json();
}

const inList = (ids) =>
  "in." + encodeURIComponent("(" + ids.map((i) => '"' + String(i).replace(/"/g, "") + '"').join(",") + ")");

export default async (req) => {
  if (req.method !== "POST") return J({ error: "method" }, 405);
  const need = process.env.ACCESS_CODE;
  if (!need || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return J({ error: "config" }, 500);

  let body;
  try { body = await req.json(); } catch { return J({ error: "bad request" }, 400); }

  if (!same(norm(body.code), norm(need))) {
    await new Promise((r) => setTimeout(r, 700)); // perlambat tebak-tebakan kode
    return J({ error: "code" }, 401);
  }
  if (!body.date) return J({ ok: true, rows: [] }); // hanya cek kode
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return J({ error: "date" }, 400);

  try {
    const at = new Date().toISOString();
    const td = await sb("trip_dates?select=id&date=eq." + body.date);
    if (!td.length) return J({ rows: [], at });

    const bk = await sb(
      "bookings?select=id,bookingId&status=eq.SIMAKSI_SUKSES&tripDateId=" + inList(td.map((x) => x.id)) + "&order=bookingId.asc"
    );
    if (!bk.length) return J({ rows: [], at });

    const ps = await sb(
      "participants?select=bookingId,nama,meetingPointName,packageType,noId,noWa,noDarurat,alamat,kota,provinsi" +
        "&bookingId=" + inList(bk.map((x) => x.id)) + "&order=isPic.desc,createdAt.asc"
    );
    const by = {};
    for (const p of ps) (by[p.bookingId] ||= []).push([p.nama, p.meetingPointName, p.packageType, p.noId, p.noWa, p.noDarurat, p.alamat, p.kota, p.provinsi]);

    const rows = bk.filter((b) => by[b.id]).map((b) => [b.bookingId, by[b.id]]);
    return J({ rows, at });
  } catch (e) {
    return J({ error: "server" }, 502);
  }
};

export const config = { path: "/api/simaksi" };
