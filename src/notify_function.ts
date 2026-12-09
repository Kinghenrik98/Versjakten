// Versjakten – Supabase Edge Function "notify": skickar web push-notiser.
// Hemligheter (Edge Functions → Secrets): VAPID_KEYS (JWK-par som JSON), NOTIFY_SECRET.
// "Verify JWT" ska vara AV – funktionen kontrollerar själv hemlighet eller personlig kod.
//   {type:"duel", code, secret}  – från databasen när någon blir utmanad
//   {type:"duel_done", code, to, secret} – duell utan tid: båda har spelat, notis till den som spelade först (to = "c" | "o")
//   {type:"duel_turn", code, secret}     – motståndaren har spelat före utmanaren: "din tur" till utmanaren
//   {type:"sketch", id, by, secret}      – Rita & gissa: någon (by) gissade rätt på en teckning → notis till tecknaren
//   {type:"daily", secret}       – från pg_cron varje morgon (bara de som inte spelat idag)
//   {type:"test", p_code}        – från appen: testnotis till mig själv
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const BASE = "./"; // relativt: service workern öppnar i sin egen version (vanlig eller beta)
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
let sk: Record<string, string> = {};
try { sk = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch (_) { /* äldre projekt */ }
const db = createClient(Deno.env.get("SUPABASE_URL")!, sk.default || Object.values(sk)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const vapidKeys = await webpush.importVapidKeys(JSON.parse(Deno.env.get("VAPID_KEYS")!), { extractable: false });
const appServer = await webpush.ApplicationServer.new({ contactInformation: "https://kinghenrik98.github.io/Versjakten/", vapidKeys });

type Sub = { id: number; endpoint: string; p256dh: string; auth: string };
async function send(subs: Sub[], msg: Record<string, string>) {
  let ok = 0, gone = 0, fail = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await appServer.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } })
        .pushTextMessage(JSON.stringify(msg), { ttl: 6 * 3600, urgency: webpush.Urgency.High });
      ok++;
    } catch (e) {
      if (e instanceof webpush.PushMessageError && (e.isGone() || e.response.status === 404)) {
        gone++; await db.from("push_subs").delete().eq("id", s.id);
      } else { fail++; console.error("push", String(e)); }
    }
  }));
  return { ok, gone, fail };
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
const nowHM = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  let b: Record<string, string> = {};
  try { b = await req.json(); } catch (_) { return json({ error: "bad json" }, 400); }
  const trusted = b.secret && b.secret === Deno.env.get("NOTIFY_SECRET");

  if (b.type === "test") {
    const { data: p } = await db.from("profiles").select("id,name").eq("code", String(b.p_code || "").trim().toUpperCase()).maybeSingle();
    if (!p) return json({ error: "Okänd kod" }, 403);
    const { data: subs } = await db.from("push_subs").select("id,endpoint,p256dh,auth").eq("profile_id", p.id);
    return json(await send(subs || [], { title: "Versjakten 🔔", body: "Hej " + p.name + "! Nu fungerar notiserna.", url: BASE, tag: "test" }));
  }
  if (!trusted) return json({ error: "nej" }, 403);

  if (b.type === "duel") {
    const { data: d } = await db.from("duels").select("code,challenger,opponent,status,kind").eq("code", b.code).maybeSingle();
    if (!d || !d.opponent || d.status !== "waiting") return json({ skipped: true });
    const { data: c } = await db.from("profiles").select("name,emoji").eq("id", d.challenger).maybeSingle();
    const { data: subs } = await db.from("push_subs").select("id,endpoint,p256dh,auth").eq("profile_id", d.opponent);
    return json(await send(subs || [], { title: "⚔️ " + (c?.name || "Någon") + " utmanar dig!", body: d.kind === "steg" ? "🔖 Blint bokmärke – minst missar vinner. Spela när du vill!" : d.kind === "fri" ? "♾️ Obegränsat – minst gissningar vinner. Spela när du vill!" : d.kind === "ord" ? "🌫️ Färre ord – gissa boken med så få ord som möjligt. Spela när du vill!" : d.kind === "karta" ? "🗺️ Var hände det? – tryck på kartan. Spela när du vill!" : d.kind === "vem" ? "🕵️ Vem är jag? – gissa bibelpersonen. Spela när du vill!" : d.kind === "tal" ? "🔢 Närmast vinner – gissa siffran. Spela när du vill!" : d.kind === "fem" ? "🏅 Femkampen – 5 lekar i rad. Spela när du vill!" : "Duell i Versjakten – samma vers, först rätt vinner. Tryck för att köra!", url: BASE + "?duell=" + d.code, tag: "duel-" + d.code }));
  }

  if (b.type === "duel_done" || b.type === "duel_turn") {
    const { data: d } = await db.from("duels").select("code,challenger,opponent,status,kind,c_done,o_done").eq("code", b.code).maybeSingle();
    if (!d || !d.opponent || d.kind === "live" || d.status === "cancelled") return json({ skipped: true });
    const turn = b.type === "duel_turn";
    if (turn ? (d.c_done || !d.o_done) : !(d.c_done && d.o_done)) return json({ skipped: true });
    const toC = turn || b.to === "c"; // mottagare: utmanaren eller motståndaren
    const { data: o } = await db.from("profiles").select("name").eq("id", toC ? d.opponent : d.challenger).maybeSingle();
    const { data: subs } = await db.from("push_subs").select("id,endpoint,p256dh,auth").eq("profile_id", toC ? d.challenger : d.opponent);
    const n = o?.name || "Motståndaren";
    return json(await send(subs || [], turn
      ? { title: "⚔️ Din tur mot " + n + "!", body: n + " har redan spelat er duell. Tryck för att köra!", url: BASE + "?duell=" + d.code, tag: "duel-" + d.code }
      : { title: "⚔️ " + n + " har spelat klart!", body: "Er duell är avgjord – tryck för att se vem som vann.", url: BASE + "?duell=" + d.code, tag: "duel-" + d.code }));
  }

  if (b.type === "sketch") {
    const { data: k } = await db.from("sketches").select("id,author,word,status").eq("id", b.id).maybeSingle();
    if (!k || k.status !== "ok" || k.author === b.by) return json({ skipped: true });
    const { data: pl } = await db.from("sketch_plays").select("ms,solved").eq("sketch_id", k.id).eq("profile_id", b.by).maybeSingle();
    if (!pl || !pl.solved) return json({ skipped: true });
    const { data: g } = await db.from("profiles").select("name").eq("id", b.by).maybeSingle();
    const { count } = await db.from("sketch_plays").select("profile_id", { count: "exact", head: true }).eq("sketch_id", k.id).eq("solved", true);
    const { data: subs } = await db.from("push_subs").select("id,endpoint,p256dh,auth").eq("profile_id", k.author);
    const sec = Math.max(1, Math.round((pl.ms || 0) / 1000));
    return json(await send(subs || [], { title: "🎨 " + (g?.name || "Någon") + " gissade din teckning!",
      body: k.word + " på " + sec + " s" + ((count || 0) > 1 ? " – " + count + " har klarat den nu." : "."), url: BASE, tag: "sk-" + k.id }));
  }

  if (b.type === "daily") { // körs var 15:e min; skickar till dem vars valda tid har passerats idag
    const t = today(), hm = nowHM();
    const { data: subs } = await db.from("push_subs").select("id,profile_id,endpoint,p256dh,auth,last_daily")
      .eq("daily", true).lte("notify_time", hm).or("last_daily.is.null,last_daily.lt." + t);
    if (!subs || !subs.length) return json({ ok: 0, due: 0 });
    await db.from("push_subs").update({ last_daily: t }).in("id", subs.map((s) => s.id));
    const { data: played } = await db.from("beta_scores").select("profile_id").eq("day", t);
    const done = new Set((played || []).map((x) => x.profile_id));
    return json(await send(subs.filter((s) => !done.has(s.profile_id)), { title: "📖 Dagens vers är här!", body: "Vet du var den står? Håll elden vid liv 🔥", url: BASE, tag: "daily" }));
  }
  return json({ error: "okänd typ" }, 400);
});
