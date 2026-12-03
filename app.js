const L = Logic, $ = id => document.getElementById(id);
const TYPES = { french:['French Tech','#2f5fd0'], product:['Produit','#a8329a'], startup:['Startup et VC','#c4781f'], ai:['IA et tech','#2a93b8'], impact:['Durable et tech4good','#7a5230'], mobility:['Mobilité et smart city','#c9a400'], career:['Carrière','#6b55a8'], conf:['Conférence','#c0394b'] };
const MONTHS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const DAYS = ['dim','lun','mar','mer','jeu','ven','sam'];
const ICON = { cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', mark:'M6 4h12v16l-6-4-6 4z', filter:'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M10 15v4', search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4', back:'M19 12H5M11 6l-6 6 6 6', left:'M14 6l-6 6 6 6', right:'M10 6l6 6-6 6' };
const KEY = 'tech-events-sg-v1';
const S = { tab:'home', id:null, day:L.today(), week:L.monday(L.today()), q:null, events:[], error:false, user:{ status:{}, notes:{}, off:[], price:'all', hideClosed:false } };
try { const u = JSON.parse(localStorage.getItem(KEY)); if (u) Object.assign(S.user, clean(u)); } catch {}

function clean(u) { // n'accepte que les champs attendus, y compris depuis une sauvegarde importée
  const strings = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => typeof v === 'string' && ok(v)));
  return { status:strings(u.status, v => ['follow','going','hide'].includes(v)), notes:strings(u.notes, v => v.length < 5000), off:Array.isArray(u.off) ? u.off.filter(k => k in TYPES) : [], price:['all','free','paid'].includes(u.price) ? u.price : 'all', hideClosed:u.hideClosed === true };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S.user)); } catch { toast("Impossible d'enregistrer sur ce téléphone."); } }
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').hidden = true, 2800); }
function h(tag, p = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k === 'color' ? n.style.setProperty('--c', v) : n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat().filter(x => x != null && x !== false)); return n;
}
function icon(k, fill) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); if (fill) p.setAttribute('fill', 'currentColor'); s.append(p); return s; }
const btn = (k, label, fn) => h('button', { class:'icon', 'aria-label':label, onclick:fn }, icon(k));
const type = e => TYPES[e.type] || TYPES.conf;
const short = s => { const d = L.parse(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const dated = s => `${DAYS[L.parse(s).getUTCDay()]} ${short(s)}`;
const hours = e => e.time ? e.time + (e.endTime ? ` à ${e.endTime}` : '') : '';
const when = e => [dated(e.date) + (e.endDate ? ` au ${short(e.endDate)}` : ''), hours(e)].filter(Boolean).join(', ');
const price = e => e.priceKind === 'free' ? 'Gratuit' : e.priceKind === 'paid' ? (e.price || 'Payant') : 'Non précisé';
function list() {
  const t = L.today(), q = (S.q || '').trim().toLowerCase(), u = S.user;
  return S.events.filter(e => !L.past(e, t) && u.status[e.id] !== 'hide' && !u.off.includes(e.type) && (u.price === 'all' || e.priceKind === u.price) && !(u.hideClosed && L.closed(e, t)) && (!q || [e.title, e.venue, e.organizer, e.notes].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
function card(e, full = true) {
  const t = L.today(), end = L.closed(e, t) ? 'Inscriptions closes' : e.regDeadline ? `S'inscrire avant le ${short(e.regDeadline)}` : '';
  return h('button', { class:'card', onclick:() => open(e.id) },
    h('span', { class:'meta small' }, h('i', { class:'dot', color:type(e)[1] }), h('span', { class:'grow' }, full ? when(e) : hours(e) || 'Toute la journée'), e.priceKind === 'paid' && h('span', { class:'tag' }, 'Payant')),
    h('strong', {}, e.title), h('span', { class:'small' }, e.venue || 'Lieu non précisé', e.verified === false && ' · date à confirmer'), end && h('div', { class:'small red' }, end));
}
function move(n) { S.week = L.add(S.week, 7 * n); S.day = L.add(S.day, 7 * n); render(); }
function home() {
  const ev = list(), d = L.parse(S.day), t = L.today(), out = [];
  out.push(h('div', { class:'row' }, h('h1', {}, MONTHS[d.getUTCMonth()].replace(/^./, c => c.toUpperCase()) + (d.getUTCFullYear() !== L.parse(t).getUTCFullYear() ? ' ' + d.getUTCFullYear() : '')),
    h('div', { class:'row', style:'gap:0' }, S.day !== t && h('button', { class:'small', style:'min-height:44px;padding:0 6px', onclick:() => { S.day = t; S.week = L.monday(t); render(); } }, "Aujourd'hui"), btn('left', 'Semaine précédente', () => move(-1)), btn('right', 'Semaine suivante', () => move(1)), btn('search', 'Chercher', () => { S.q = S.q === null ? '' : null; render(); $('q')?.focus(); }))));
  if (S.q !== null) out.push(h('input', { id:'q', type:'search', value:S.q, placeholder:'Titre, lieu, organisateur', 'aria-label':'Chercher', oninput:e => { S.q = e.target.value; const p = e.target.selectionStart; render(); $('q').focus(); try { $('q').setSelectionRange(p, p); } catch {} } }));
  let x = null;
  out.push(h('div', { class:'week', ontouchstart:e => x = e.touches[0].clientX, ontouchend:e => { if (x === null) return; const dx = e.changedTouches[0].clientX - x; x = null; if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1); } }, [...Array(7)].map((_, i) => {
    const s = L.add(S.week, i), on = ev.filter(e => L.onDay(e, s));
    return h('button', { class:`day${s === S.day ? ' on' : ''}${s === t ? ' today' : ''}`, 'aria-pressed':String(s === S.day), 'aria-label':`${dated(s)}, ${on.length} event${on.length > 1 ? 's' : ''}`, onclick:() => { S.day = s; render(); } }, 'LMMJVSD'[i], h('b', {}, String(L.parse(s).getUTCDate())), h('span', { class:'dots' }, on.slice(0, 3).map(e => h('i', { color:type(e)[1] }))));
  })));
  if (S.error) out.push(h('p', { class:'empty' }, 'La liste des events ne se charge pas. Vérifie ta connexion puis rouvre l’app.'));
  else if (S.q) { out.push(h('h2', {}, `${ev.length} résultat${ev.length > 1 ? 's' : ''}`), ...ev.map(e => card(e))); }
  else {
    const today = ev.filter(e => L.onDay(e, S.day)), next = ev.filter(e => e.date > S.day);
    out.push(...(today.length ? today.map(e => card(e, !!e.endDate)) : [h('p', { class:'empty' }, 'Aucun event ce jour.')]), next.length && h('h2', {}, 'Ensuite'), ...next.map(e => card(e)));
  }
  return out;
}
function setStatus(id, v) { if (v) S.user.status[id] = v; else delete S.user.status[id]; save(); render(); }
function detail() {
  const e = S.events.find(e => e.id === S.id); if (!e) return [h('p', { class:'empty' }, 'Event introuvable.'), h('button', { class:'second', onclick:() => history.back() }, 'Retour')];
  const st = S.user.status[e.id], t = L.today(), url = /^https:\/\//.test(e.url || '') && e.url;
  const info = (k, v, note, cls) => h('div', { class:'card' }, h('span', { class:'small' }, k), h('strong', { class:cls }, v), note && h('span', { class:'small' }, note));
  const mark = h('button', { class:'icon', 'aria-label':st === 'follow' || st === 'going' ? 'Ne plus suivre' : 'Suivre', style:st && st !== 'hide' ? 'color:var(--green)' : '', onclick:() => setStatus(e.id, st === 'follow' || st === 'going' ? null : 'follow') }, icon('mark', st && st !== 'hide'));
  return [h('div', { class:'row' }, btn('back', 'Retour', () => history.back()), mark),
    h('h1', { style:'margin:18px 0 8px;line-height:1.2' }, e.title), h('p', { class:'meta small' }, h('i', { class:'dot', color:type(e)[1] }), [type(e)[0], e.organizer].filter(Boolean).join(', ')),
    h('div', { class:'seg' }, [['follow','À décider'],['going',"J'y vais"],['hide','Masquer']].map(([k, l]) => h('button', { 'aria-pressed':String(st === k), onclick:() => setStatus(e.id, st === k ? null : k) }, l))),
    url && h('a', { class:'primary', style:'margin-bottom:16px', href:url, target:'_blank', rel:'noopener noreferrer' }, 'Voir le détail'),
    info('Quand', when(e), e.verified === false ? 'Date à confirmer' : ''), info('Où', e.venue || 'Non précisé'),
    h('div', { class:'two' }, info('Prix', price(e), e.priceNote), info('Inscription', L.closed(e, t) ? 'Closes' : e.regDeadline ? `avant le ${short(e.regDeadline)}` : 'Date non précisée', e.regNote, (e.regDeadline || L.closed(e, t)) && 'red')),
    e.notes && h('div', { class:'card' }, e.notes),
    h('label', { class:'small', for:'note' }, 'Ma note'), h('textarea', { id:'note', rows:3, maxlength:4000, placeholder:'Qui rencontrer ?', style:'margin:6px 0 14px', oninput:ev => { S.user.notes[e.id] = ev.target.value; save(); } }, S.user.notes[e.id] || ''),
    h('button', { class:'second', onclick:() => agenda(e) }, "Ajouter à l'agenda")];
}
async function give(name, text, mime) {
  const f = new File([text], name, { type:mime });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files:[f] })) { try { await navigator.share({ files:[f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = h('a', { href:URL.createObjectURL(f), download:name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
const agenda = e => give(`${e.id}.ics`, L.ics(e), 'text/calendar');
function follows() {
  const g = k => S.events.filter(e => S.user.status[e.id] === k).sort((a, b) => a.date.localeCompare(b.date)), t = L.today();
  const part = (title, l) => l.length ? [h('h2', {}, title), ...l.map(e => card(e))] : [];
  const going = g('going'), dec = g('follow'), all = [part('À décider', dec.filter(e => !L.past(e, t))), part("J'y vais", going.filter(e => !L.past(e, t))), part('Passés', [...going, ...dec].filter(e => L.past(e, t))), part('Masqués', g('hide'))].flat();
  return [h('h1', {}, 'Suivis'), ...(all.length ? all : [h('p', { class:'empty' }, 'Ouvre un event et touche le signet pour le retrouver ici.')]),
    h('h2', {}, 'Tes données'), h('p', { class:'small' }, 'Ton suivi et tes notes restent sur ce téléphone. Garde une copie de temps en temps.'),
    h('button', { class:'second', onclick:() => give('tech-events-sg-sauvegarde.json', JSON.stringify(S.user, null, 1), 'application/json') }, 'Sauvegarder'),
    h('button', { class:'second', onclick:() => $('file').click() }, 'Restaurer une sauvegarde'),
    h('input', { id:'file', type:'file', accept:'application/json,.json', hidden:true, onchange:async e => { try { const u = JSON.parse(await e.target.files[0].text()); if (!u || typeof u.status !== 'object' || !u.status) throw 0; S.user = clean(u); save(); render(); toast('Sauvegarde restaurée'); } catch { toast("Ce fichier n'est pas une sauvegarde de Tech Events SG."); } } })];
}
function filters() {
  const u = S.user, opt = (label, on, fn, c) => h('button', { class:'opt', 'aria-pressed':String(on), onclick:() => { fn(); save(); render(); } }, c && h('i', { class:'dot', color:c }), h('span', {}, label), h('span', { 'aria-hidden':'true' }, on ? '✓' : ''));
  return [h('h1', {}, 'Filtres'), h('h2', {}, 'Type'), ...Object.entries(TYPES).map(([k, [l, c]]) => opt(l, !u.off.includes(k), () => { u.off = u.off.includes(k) ? u.off.filter(x => x !== k) : [...u.off, k]; }, c)),
    h('h2', {}, 'Prix'), ...[['all','Tous'],['free','Gratuit'],['paid','Payant']].map(([k, l]) => opt(l, u.price === k, () => { u.price = k; })),
    h('h2', {}, 'Inscription'), opt('Masquer les inscriptions closes', u.hideClosed, () => { u.hideClosed = !u.hideClosed; }),
    h('button', { class:'second', onclick:() => { u.off = []; u.price = 'all'; u.hideClosed = false; save(); render(); } }, 'Tout réafficher')];
}
function open(id) { history.pushState({ id }, '', '#' + encodeURIComponent(id)); S.id = id; render(); scrollTo(0, 0); }
function render() {
  $('view').replaceChildren(...(S.id ? detail() : { home, follows, filters }[S.tab]()).filter(Boolean));
  const f = S.user.off.length || S.user.price !== 'all' || S.user.hideClosed;
  $('nav').hidden = !!S.id;
  $('nav').replaceChildren(...[['home','cal','Agenda'],['follows','mark','Suivis'],['filters','filter',f ? 'Filtres •' : 'Filtres']].map(([k, i, l]) => h('button', { 'aria-current':S.tab === k ? 'page' : null, onclick:() => { S.tab = k; render(); scrollTo(0, 0); } }, icon(i), l)));
}
addEventListener('popstate', () => { S.id = decodeURIComponent(location.hash.slice(1)) || null; render(); });
async function load() {
  try { const r = await fetch('events.json', { cache:'no-cache' }); if (!r.ok) throw 0; S.events = (await r.json()).filter(L.valid); S.error = false; } catch { if (!S.events.length) S.error = true; }
  if (document.activeElement?.id !== 'note') render();
}
let seen = L.today();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; const t = L.today(); if (t !== seen) { if (S.day === seen) { S.day = t; S.week = L.monday(t); } seen = t; } load(); });
if (location.hash.length > 1) { S.id = decodeURIComponent(location.hash.slice(1)); history.replaceState(null, '', location.pathname); history.pushState({}, '', '#' + encodeURIComponent(S.id)); }
render(); load();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
