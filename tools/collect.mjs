// Lit les pages publiques des groupes suivis et affiche les events à venir en JSON (stdout), les erreurs sur stderr.
// Aucun compte, aucune API interne. Usage : node tools/collect.mjs [jours]
import fs from 'fs';
const src = JSON.parse(fs.readFileSync(new URL('./sources.json', import.meta.url)));
const days = Number(process.argv[2]) || 60, now = Date.now(), end = now + days * 864e5;
const out = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
// Meetup répond parfois très lentement : 3 essais par page, sinon un groupe suivi passe inaperçu toute la semaine.
async function page(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    await wait(i === 1 ? 800 : 5000);
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const m = (await r.text()).match(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (!m) throw new Error('données absentes de la page');
      return JSON.parse(m[1]).props.pageProps;
    } catch (e) { console.error(i < tries ? 'nouvel essai' : 'ERREUR', url, e.message); }
  }
  return null;
}
// Toutes les heures sont converties en heure de Singapour, même pour un event en ligne en Europe.
const sgt = t => { const s = new Date(+new Date(t) + 8 * 36e5).toISOString(); return [s.slice(0, 10), s.slice(11, 16)]; };
function add(e) {
  const t = +new Date(e.start); if (!(t > now - 6 * 36e5 && t < end) || !e.title || !e.url) return;
  if (src.exclude.some(x => `${e.title} ${e.organizer}`.toLowerCase().includes(x.toLowerCase()))) return;
  const [date, time] = sgt(e.start), [endDate, endTime] = e.end ? sgt(e.end) : [date, ''];
  const { start, end: _, ...rest } = e;
  if (!out.has(e.url)) out.set(e.url, { date, time, ...(endDate !== date && { endDate }), ...(endTime && { endTime }), ...rest });
}
function meetup(p, from) {
  const a = p?.__APOLLO_STATE__; if (!a) return 0;
  const get = x => x?.__ref ? a[x.__ref] : x; let n = 0;
  for (const e of Object.values(a).filter(x => x?.__typename === 'Event' && x.title && x.eventUrl && x.status !== 'CANCELLED')) {
    n++; const g = get(e.group), v = get(e.venue);
    add({ start: e.dateTime, end: e.endTime, title: e.title, url: e.eventUrl.split('?')[0], online: e.eventType === 'ONLINE' || !!e.isOnline, venue: v && e.eventType !== 'ONLINE' ? [v.name, v.address, v.city].filter(Boolean).join(', ') : '', organizer: g?.name || from, fee: e.feeSettings ? get(e.feeSettings) : 'non indiqué', description: (e.description || '').slice(0, 500), source: 'meetup', from });
  }
  return n;
}
function luma(items, from, onlySG) {
  for (const it of items || []) {
    const e = it.event || {}, city = e.geo_address_info?.city_state || e.geo_address_info?.city || '', online = e.location_type !== 'offline';
    if (onlySG && e.timezone !== 'Asia/Singapore' && !online) continue;
    add({ start: e.start_at, end: e.end_at, title: e.name, url: 'https://luma.com/' + e.url, online, venue: online ? '' : e.geo_address_info?.address || city, organizer: it.calendar?.name === 'Personal' ? (it.hosts || []).map(h => h.name).filter(Boolean).join(', ') : it.calendar?.name || from, tickets: it.ticket_info || null, source: 'luma', from });
  }
}
for (const g of src.meetup) { const p = await page(`https://www.meetup.com/${g}/events/`); if (p) { const n = meetup(p, g); console.error(n ? 'meetup' : 'VIDE meetup', g, n, 'events sur la page'); } }
for (const q of src.meetupSearch) { const p = await page(`https://www.meetup.com/find/?keywords=${encodeURIComponent(q)}&location=sg--Singapore&source=EVENTS`); if (p) console.error('recherche', q, meetup(p, 'recherche ' + q)); }
async function lumaPage(c) {
  const p = await page('https://luma.com/' + c); if (!p) return;
  const d = p.initialData?.data || {}, items = [p.initialEvents, d.featured_items, d.events].find(Array.isArray);
  if (!items) return console.error('ERREUR luma', c, 'aucune liste trouvée sur la page');
  console.error('luma', c, items.length, 'events lus', d.place?.event_count ? 'sur ' + d.place.event_count : ''); luma(items, c, true);
}
for (const c of [...src.lumaCalendars, ...src.lumaPages]) await lumaPage(c);
console.log(JSON.stringify([...out.values()].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), null, 1));
