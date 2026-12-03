const L = Logic, $ = id => document.getElementById(id);
const TYPES = { french:['French Tech','#2f5fd0','French Tech'], product:['Produit','#a8329a','Product'], startup:['Startup et VC','#c4781f','Startup and VC'], ai:['IA et tech','#2a93b8','AI and tech'], impact:['Durable et tech4good','#7a5230','Sustainability and tech4good'], mobility:['Mobilité et smart city','#c9a400','Mobility and smart city'], career:['Carrière','#6b55a8','Career'], conf:['Conférence','#c0394b','Conference'] };
const MONTHS_FR = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS_FR = ['dim','lun','mar','mer','jeu','ven','sam'], DAYS_EN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ICON = { cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', mark:'M6 4h12v16l-6-4-6 4z', filter:'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M10 15v4', search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4', back:'M19 12H5M11 6l-6 6 6 6', left:'M14 6l-6 6 6 6', right:'M10 6l6 6-6 6', close:'M6 6l12 12M18 6L6 18' };
const KEY = 'tech-events-sg-v1', LANG_KEY = 'tech-events-sg-lang';
// Langue : ?lang=, puis le choix enregistré, puis celle du navigateur (anglais si ce n'est pas le français).
let lang = new URLSearchParams(location.search).get('lang');
if (!['fr','en'].includes(lang)) { try { lang = localStorage.getItem(LANG_KEY); } catch {} }
if (!['fr','en'].includes(lang)) lang = (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
const T = (fr, en) => lang === 'en' ? en : fr;
const months = () => T(MONTHS_FR, MONTHS_EN), days = () => T(DAYS_FR, DAYS_EN);
const localize = e => lang === 'en' && e.en && typeof e.en === 'object' ? { ...e, ...e.en, id:e.id, date:e.date } : e;
let RAW = [];
const wide = matchMedia('(min-width:1000px)'); // ordinateur : trois colonnes, voir desktop()
function setLang(l) { lang = l; try { localStorage.setItem(LANG_KEY, l); } catch {} const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(history.state, '', u); S.events = RAW.map(localize); render(); }
const S = { tab:'home', id:null, day:L.today(), week:L.monday(L.today()), month:L.today().slice(0, 7), q:null, events:[], error:false, user:{ status:{}, notes:{}, off:[], price:'all', hideClosed:false } };
try { const u = JSON.parse(localStorage.getItem(KEY)); if (u) Object.assign(S.user, clean(u)); } catch {}

function clean(u) { // n'accepte que les champs attendus, y compris depuis une sauvegarde importée
  const strings = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => typeof v === 'string' && ok(v)));
  return { status:strings(u.status, v => ['follow','going','hide'].includes(v)), notes:strings(u.notes, v => v.length < 5000), off:Array.isArray(u.off) ? u.off.filter(k => k in TYPES) : [], price:['all','free','paid'].includes(u.price) ? u.price : 'all', hideClosed:u.hideClosed === true };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S.user)); } catch { toast(T("Impossible d'enregistrer sur ce téléphone.", "Couldn't save on this device.")); } }
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').hidden = true, 2800); }
function h(tag, p = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k === 'color' ? n.style.setProperty('--c', v) : n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat().filter(x => x != null && x !== false)); return n;
}
function icon(k, fill) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); if (fill) p.setAttribute('fill', 'currentColor'); s.append(p); return s; }
const btn = (k, label, fn) => h('button', { class:'icon', 'aria-label':label, onclick:fn }, icon(k));
const label = t => T(t[0], t[2]);
const type = e => TYPES[e.type] || TYPES.conf;
const short = s => { const d = L.parse(s); return `${d.getUTCDate()} ${months()[d.getUTCMonth()]}`; };
const dated = s => `${days()[L.parse(s).getUTCDay()]} ${short(s)}`;
const hours = e => e.time ? e.time + (e.endTime ? T(' à ', ' to ') + e.endTime : '') : '';
const when = e => [dated(e.date) + (e.endDate ? T(' au ', ' to ') + short(e.endDate) : ''), hours(e)].filter(Boolean).join(', ');
const price = e => e.priceKind === 'free' ? T('Gratuit', 'Free') : e.priceKind === 'paid' ? (e.price || T('Payant', 'Paid')) : T('Non précisé', 'Not stated');
function list() {
  const t = L.today(), q = (S.q || '').trim().toLowerCase(), u = S.user;
  return S.events.filter(e => !L.past(e, t) && u.status[e.id] !== 'hide' && !u.off.includes(e.type) && (u.price === 'all' || e.priceKind === u.price) && !(u.hideClosed && L.closed(e, t)) && (!q || [e.title, e.venue, e.organizer, e.notes].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
function card(e, full = true) {
  const t = L.today(), end = L.closed(e, t) ? T('Inscriptions closes', "Registration closed") : e.regDeadline ? T("S'inscrire avant le ", 'Register by ') + short(e.regDeadline) : '';
  const on = saved(e.id);
  return h('div', { class:`card event${wide.matches && S.id === e.id ? ' sel' : ''}` },
    h('button', { class:'body', 'data-k':'e-' + e.id, 'aria-current':wide.matches && S.id === e.id ? 'true' : null, onclick:() => open(e.id) },
      e.online && h('span', { class:'tag online' }, T('En ligne', 'Online')),
      h('span', { class:'meta small' }, h('i', { class:'dot', color:type(e)[1] }), h('span', { class:'grow' }, full ? when(e) : hours(e) || T('Toute la journée', "All day")), e.priceKind === 'paid' && h('span', { class:'tag' }, T('Payant', 'Paid'))),
      h('strong', {}, e.title), h('span', { class:'small' }, (e.online ? e.organizer : e.venue) || T('Lieu non précisé', "Venue not stated"), e.verified === false && T(' · date à confirmer', " \u00b7 date to be confirmed")), end && h('div', { class:'small red' }, end)),
    h('button', { class:'icon save', 'data-save':e.id, 'aria-pressed':String(on), 'aria-label':`${T('Enregistrer', 'Save')} : ${e.title}`, onclick:() => quickSave(e) }, icon('mark', on)));
}
// Signet des cartes : enregistre dans Suivis (« À décider ») sans ouvrir la fiche.
const saved = id => ['follow', 'going'].includes(S.user.status[id]);
function quickSave(e) {
  const was = saved(e.id); setStatus(e.id, was ? null : 'follow');
  document.querySelector(`[data-save="${CSS.escape(e.id)}"]`)?.focus({ preventScroll:true });
  toast(was ? T('Retiré des Suivis', 'Removed from Saved') : T('Ajouté aux Suivis', 'Added to Saved'));
}
function move(n) { S.week = L.add(S.week, 7 * n); S.day = L.add(S.day, 7 * n); render(); }
function home() {
  const ev = list(), d = L.parse(S.day), t = L.today(), out = [];
  out.push(h('div', { class:'row' }, h('h1', {}, months()[d.getUTCMonth()].replace(/^./, c => c.toUpperCase()) + (d.getUTCFullYear() !== L.parse(t).getUTCFullYear() ? ' ' + d.getUTCFullYear() : '')),
    h('div', { class:'row', style:'gap:0' }, S.day !== t && h('button', { class:'small', style:'min-height:44px;padding:0 6px', onclick:() => { S.day = t; S.week = L.monday(t); render(); } }, T("Aujourd'hui", "Today")), btn('left', T('Semaine précédente', "Previous week"), () => move(-1)), btn('right', T('Semaine suivante', "Next week"), () => move(1)), btn('search', T('Chercher', "Search"), () => { S.q = S.q === null ? '' : null; render(); $('q')?.focus(); }))));
  if (S.q !== null) out.push(h('input', { id:'q', type:'search', value:S.q, placeholder:T('Titre, lieu, organisateur', "Title, venue, organiser"), 'aria-label':T('Chercher', "Search"), oninput:e => { S.q = e.target.value; const p = e.target.selectionStart; render(); $('q').focus(); try { $('q').setSelectionRange(p, p); } catch {} } }));
  let x = null;
  out.push(h('div', { class:'week', ontouchstart:e => x = e.touches[0].clientX, ontouchend:e => { if (x === null) return; const dx = e.changedTouches[0].clientX - x; x = null; if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1); } }, [...Array(7)].map((_, i) => {
    const s = L.add(S.week, i), on = ev.filter(e => L.onDay(e, s));
    return h('button', { class:`day${s === S.day ? ' on' : ''}${s === t ? ' today' : ''}`, 'aria-pressed':String(s === S.day), 'aria-label':`${dated(s)}, ${on.length} event${on.length > 1 ? 's' : ''}`, onclick:() => { S.day = s; render(); } }, T('LMMJVSD', 'MTWTFSS')[i], h('b', {}, String(L.parse(s).getUTCDate())), h('span', { class:'dots' }, on.slice(0, 3).map(e => h('i', { color:type(e)[1] }))));
  })));
  if (S.error) out.push(h('p', { class:'empty' }, T('La liste des events ne se charge pas. Vérifie ta connexion puis rouvre l’app.', "The event list didn't load. Check your connection, then reopen the app.")));
  else if (S.q) { out.push(h('h2', {}, `${ev.length} ${T('résultat', 'result')}${ev.length > 1 ? 's' : ''}`), ...ev.map(e => card(e))); }
  else {
    const today = ev.filter(e => L.onDay(e, S.day)), next = ev.filter(e => e.date > S.day);
    out.push(...(today.length ? today.map(e => card(e, !!e.endDate)) : [h('p', { class:'empty' }, T('Aucun event ce jour.', "No events on this day."))]), next.length && h('h2', {}, T('Ensuite', "Coming up")), ...next.map(e => card(e)));
  }
  return out;
}
function setStatus(id, v) { if (v) S.user.status[id] = v; else delete S.user.status[id]; save(); render(); }
function detail() {
  const e = S.events.find(e => e.id === S.id); if (!e) return [h('p', { class:'empty' }, T('Event introuvable.', "Event not found.")), h('button', { class:'second', onclick:leave }, T('Retour', "Back"))];
  const st = S.user.status[e.id], t = L.today(), url = /^https:\/\//.test(e.url || '') && e.url;
  const info = (k, v, note, cls) => h('div', { class:'card' }, h('span', { class:'small' }, k), h('strong', { class:cls }, v), note && h('span', { class:'small' }, note));
  const mark = h('button', { class:'icon', 'aria-label':st === 'follow' || st === 'going' ? T('Ne plus suivre', "Stop following") : T('Suivre', "Follow"), style:st && st !== 'hide' ? 'color:var(--green)' : '', onclick:() => setStatus(e.id, st === 'follow' || st === 'going' ? null : 'follow') }, icon('mark', st && st !== 'hide'));
  return [h('div', { class:'row' }, wide.matches ? btn('close', T('Fermer', 'Close'), leave) : btn('back', T('Retour', "Back"), leave), mark),
    h('h1', { style:'margin:18px 0 8px;line-height:1.2' }, e.title), h('p', { class:'meta small' }, h('i', { class:'dot', color:type(e)[1] }), [label(type(e)), e.organizer].filter(Boolean).join(', ')),
    h('div', { class:'seg' }, [['follow',T('À décider', "To decide")],['going',T("J'y vais", "Going")],['hide',T('Masquer', "Hide")]].map(([k, l]) => h('button', { 'aria-pressed':String(st === k), onclick:() => setStatus(e.id, st === k ? null : k) }, l))),
    url && h('a', { class:'primary', style:'margin-bottom:16px', href:url, target:'_blank', rel:'noopener noreferrer' }, T('Voir le détail', "View details")),
    info(T('Quand', "When"), when(e), e.verified === false ? T('Date à confirmer', "Date to be confirmed") : ''), info(T('Où', "Where"), e.online ? T('En ligne', 'Online') : e.venue || T('Non précisé', 'Not stated')),
    h('div', { class:'two' }, info(T('Prix', "Price"), price(e), e.priceNote), info(T('Inscription', "Registration"), L.closed(e, t) ? T('Closes', "Closed") : e.regDeadline ? T('avant le ', 'by ') + short(e.regDeadline) : T('Date non précisée', "Deadline not stated"), e.regNote, (e.regDeadline || L.closed(e, t)) && 'red')),
    e.notes && h('div', { class:'card' }, e.notes),
    h('label', { class:'small', for:'note' }, T('Ma note', "My note")), h('textarea', { id:'note', rows:3, maxlength:4000, placeholder:T('Qui rencontrer ?', "Who to meet?"), style:'margin:6px 0 14px', oninput:ev => { S.user.notes[e.id] = ev.target.value; save(); } }, S.user.notes[e.id] || ''),
    h('button', { class:'second', onclick:() => agenda(e) }, T("Ajouter à l'agenda", "Add to calendar"))];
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
  const going = g('going'), dec = g('follow'), all = [part(T('À décider', "To decide"), dec.filter(e => !L.past(e, t))), part(T("J'y vais", "Going"), going.filter(e => !L.past(e, t))), part(T('Passés', "Past"), [...going, ...dec].filter(e => L.past(e, t))), part(T('Masqués', "Hidden"), g('hide'))].flat();
  return [h('h1', {}, T('Suivis', 'Saved')), ...(all.length ? all : [h('p', { class:'empty' }, T('Touche le signet d’un event pour le retrouver ici.', "Tap the bookmark on an event to find it here."))]),
    h('h2', {}, T('Tes données', "Your data")), h('p', { class:'small' }, T('Ton suivi et tes notes restent sur ce téléphone. Garde une copie de temps en temps.', "Your saved events and notes stay on this device. Keep a backup from time to time.")),
    h('button', { class:'second', onclick:() => give('tech-events-sg-sauvegarde.json', JSON.stringify(S.user, null, 1), 'application/json') }, T('Sauvegarder', "Back up")),
    h('button', { class:'second', onclick:() => $('file').click() }, T('Restaurer une sauvegarde', "Restore a backup")),
    h('input', { id:'file', type:'file', accept:'application/json,.json', hidden:true, onchange:async e => { try { const u = JSON.parse(await e.target.files[0].text()); if (!u || typeof u.status !== 'object' || !u.status) throw 0; S.user = clean(u); save(); render(); toast(T('Sauvegarde restaurée', "Backup restored")); } catch { toast(T("Ce fichier n'est pas une sauvegarde de Tech Events SG.", "This file isn't a Tech Events SG backup.")); } } })];
}
function filters() {
  const u = S.user, opt = (label, on, fn, c) => h('button', { class:'opt', 'aria-pressed':String(on), onclick:() => { fn(); save(); render(); } }, c && h('i', { class:'dot', color:c }), h('span', {}, label), h('span', { 'aria-hidden':'true' }, on ? '✓' : ''));
  return [h('h1', {}, 'Options'), h('h2', {}, T('Langue', 'Language')), h('div', { class:'seg', style:'grid-template-columns:1fr 1fr;margin-top:0' }, [['fr','Français'],['en','English']].map(([k, l]) => h('button', { lang:k, 'aria-pressed':String(lang === k), onclick:() => setLang(k) }, l))), h('h2', {}, 'Type'), ...Object.entries(TYPES).map(([k, t]) => opt(label(t), !u.off.includes(k), () => { u.off = u.off.includes(k) ? u.off.filter(x => x !== k) : [...u.off, k]; }, t[1])),
    h('h2', {}, T('Prix', "Price")), ...[['all',T('Tous', 'All')],['free',T('Gratuit', 'Free')],['paid',T('Payant', 'Paid')]].map(([k, l]) => opt(l, u.price === k, () => { u.price = k; })),
    h('h2', {}, T('Inscription', "Registration")), opt(T('Masquer les inscriptions closes', "Hide closed registration"), u.hideClosed, () => { u.hideClosed = !u.hideClosed; }),
    h('button', { class:'second', onclick:() => { u.off = []; u.price = 'all'; u.hideClosed = false; save(); render(); } }, T('Tout réafficher', "Show all again"))];
}
function leave() {
  if (!wide.matches) return history.back();
  const id = S.id; S.id = null; history.replaceState(null, '', location.pathname + location.search); render();
  document.querySelector(`[data-k="${CSS.escape('e-' + id)}"]`)?.focus({ preventScroll:true });
}
function monthGrid() {
  const first = S.month + '-01', d = L.parse(first), start = L.monday(first), t = L.today(), q = S.q; S.q = null; const ev = list(); S.q = q;
  const go = n => { S.month = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)).toISOString().slice(0, 7); render(); };
  const pick = s => { S.tab = 'home'; S.q = null; S.day = s; S.week = L.monday(s); S.month = s.slice(0, 7); render(); scrollTo(0, 0); };
  const rows = Math.ceil(((d - L.parse(start)) / 864e5 + new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()) / 7);
  return h('section', { class:'month' },
    h('div', { class:'row' }, h('h2', {}, `${months()[d.getUTCMonth()].replace(/^./, c => c.toUpperCase())} ${d.getUTCFullYear()}`), h('div', { class:'row', style:'gap:0' }, btn('left', T('Mois précédent', 'Previous month'), () => go(-1)), btn('right', T('Mois suivant', 'Next month'), () => go(1)))),
    h('div', { class:'grid' }, [...T('LMMJVSD', 'MTWTFSS')].map(c => h('span', { class:'small', 'aria-hidden':'true' }, c)), [...Array(rows * 7)].map((_, i) => {
      const s = L.add(start, i), on = ev.filter(e => L.onDay(e, s));
      return h('button', { 'data-k':'d-' + s, class:`cell${s === S.day && S.tab !== 'follows' ? ' on' : ''}${s === t ? ' today' : ''}${s.slice(0, 7) !== S.month ? ' out' : ''}`, 'aria-pressed':String(s === S.day), 'aria-label':`${dated(s)}, ${on.length} event${on.length > 1 ? 's' : ''}`, onclick:() => pick(s) }, String(L.parse(s).getUTCDate()), h('span', { class:'dots' }, on.slice(0, 3).map(e => h('i', { color:type(e)[1] }))));
    })),
    h('button', { class:'link', 'data-k':'today', onclick:() => pick(t) }, T("Revenir à aujourd'hui", 'Back to today')));
}
function side() {
  const u = S.user, opt = (l, on, fn, c, k) => h('button', { class:'opt', 'data-k':'f-' + k, 'aria-pressed':String(on), onclick:() => { fn(); save(); render(); } }, c && h('i', { class:'dot', color:c }), h('span', {}, l), h('span', { 'aria-hidden':'true' }, on ? '✓' : ''));
  const tab = (k, i, l) => h('button', { class:'tab', 'data-k':'t-' + k, 'aria-current':(S.tab === 'follows') === (k === 'follows') ? 'page' : null, onclick:() => { S.tab = k; render(); scrollTo(0, 0); } }, icon(i), l);
  const seg = (o, cur, k, fn) => h('div', { class:'seg', style:`grid-template-columns:repeat(${o.length},1fr)` }, o.map(([v, l]) => h('button', { 'data-k':k + v, 'aria-pressed':String(cur === v), onclick:() => fn(v) }, l)));
  const dirty = u.off.length || u.price !== 'all' || u.hideClosed;
  return h('aside', { id:'side' },
    h('div', { class:'brand' }, h('img', { src:'icons/lien-192.png', alt:'', width:40, height:40 }), h('strong', {}, 'Tech Events SG')),
    h('nav', { class:'tabs', 'aria-label':'Navigation' }, tab('home', 'cal', T('Agenda', 'Calendar')), tab('follows', 'mark', T('Suivis', 'Saved'))),
    monthGrid(),
    h('h2', {}, 'Type'), ...Object.entries(TYPES).map(([k, t]) => opt(label(t), !u.off.includes(k), () => { u.off = u.off.includes(k) ? u.off.filter(x => x !== k) : [...u.off, k]; }, t[1], k)),
    h('h2', {}, T('Prix', 'Price')), seg([['all', T('Tous', 'All')], ['free', T('Gratuit', 'Free')], ['paid', T('Payant', 'Paid')]], u.price, 'p-', v => { u.price = v; save(); render(); }),
    opt(T('Masquer les inscriptions closes', 'Hide closed registration'), u.hideClosed, () => { u.hideClosed = !u.hideClosed; }, null, 'closed'),
    dirty && h('button', { class:'link', 'data-k':'reset', onclick:() => { u.off = []; u.price = 'all'; u.hideClosed = false; save(); render(); } }, T('Tout réafficher', 'Show all again')),
    h('h2', {}, T('Langue', 'Language')), seg([['fr', 'Français'], ['en', 'English']], lang, 'l-', setLang));
}
function agendaWide() {
  const ev = list(), t = L.today(), out = [];
  out.push(h('div', { class:'find' }, icon('search'), h('input', { id:'q', type:'search', 'data-k':'q', value:S.q || '', placeholder:T('Chercher un titre, un lieu, un organisateur', 'Search title, venue or organiser'), 'aria-label':T('Chercher', 'Search'), oninput:e => { S.q = e.target.value; const p = e.target.selectionStart; render(); try { $('q').setSelectionRange(p, p); } catch {} } })));
  if (S.error) return [...out, h('p', { class:'empty' }, T('La liste des events ne se charge pas. Vérifie ta connexion puis recharge la page.', "The event list didn't load. Check your connection, then reload the page."))];
  if ((S.q || '').trim()) return [...out, h('h1', {}, `${ev.length} ${T('résultat', 'result')}${ev.length > 1 ? 's' : ''}`), ...ev.map(e => card(e))];
  const groups = new Map([[S.day, []]]);
  for (const e of ev) if ((e.endDate || e.date) >= S.day) { const k = e.date < S.day ? S.day : e.date; groups.has(k) ? groups.get(k).push(e) : groups.set(k, [e]); }
  for (const [k, l] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
    const title = dated(k).replace(/^./, c => c.toUpperCase()) + (k.slice(0, 4) !== t.slice(0, 4) ? ' ' + k.slice(0, 4) : '');
    out.push(h('div', { class:'dayhead' }, h(k === S.day ? 'h1' : 'h2', {}, k === t ? T("Aujourd'hui, ", 'Today, ') + dated(k) : title), h('span', { class:'small' }, l.length ? `${l.length} event${l.length > 1 ? 's' : ''}` : '')),
      ...(l.length ? l.map(e => card(e, !!e.endDate)) : [h('p', { class:'empty' }, T('Aucun event ce jour.', 'No events on this day.'))]));
  }
  return out;
}
function upcoming() {
  const t = L.today(), l = S.events.filter(e => saved(e.id) && !L.past(e, t)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return [h('h2', {}, T('Tes prochains events', 'Your next events')), ...(l.length ? l.map(e => card(e)) : [h('p', { class:'empty' }, T("Enregistre un event avec le signet, il s'affichera ici.", 'Save an event with the bookmark and it will show here.'))])];
}
function desktop() {
  return [side(), h('div', { id:'center' }, S.tab === 'follows' ? follows() : agendaWide()), h('aside', { id:'pane', 'aria-label':T("Détail de l'event", 'Event details') }, S.id ? detail() : upcoming())];
}
function open(id) {
  if (wide.matches) { history[S.id ? 'replaceState' : 'pushState']({ id }, '', '#' + encodeURIComponent(id)); S.id = id; render(); $('pane').scrollTop = 0; return; }
  history.pushState({ id }, '', '#' + encodeURIComponent(id)); S.id = id; render(); scrollTo(0, 0); }
function render() {
  document.documentElement.lang = lang;
  document.body.classList.toggle('wide', wide.matches);
  if (wide.matches) {
    const y = scrollY, k = document.activeElement?.dataset?.k, side = $('side')?.scrollTop || 0, pane = $('pane')?.scrollTop || 0;
    $('nav').hidden = true; $('view').replaceChildren(...desktop());
    $('side').scrollTop = side; $('pane').scrollTop = pane; scrollTo(0, y);
    if (k) document.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll:true });
    return;
  }
  $('view').replaceChildren(...(S.id ? detail() : { home, follows, filters }[S.tab]()).filter(Boolean));
  const f = S.user.off.length || S.user.price !== 'all' || S.user.hideClosed;
  $('nav').hidden = !!S.id;
  $('nav').replaceChildren(...[['home','cal',T('Agenda', 'Calendar')],['follows','mark',T('Suivis', 'Saved')],['filters','filter',f ? 'Options •' : 'Options']].map(([k, i, l]) => h('button', { 'aria-current':S.tab === k ? 'page' : null, onclick:() => { S.tab = k; render(); scrollTo(0, 0); } }, icon(i), l)));
}
addEventListener('popstate', () => { S.id = decodeURIComponent(location.hash.slice(1)) || null; render(); });
async function load() {
  try { const r = await fetch('events.json', { cache:'no-cache' }); if (!r.ok) throw 0; RAW = (await r.json()).filter(L.valid); S.events = RAW.map(localize); S.error = false; } catch { if (!S.events.length) S.error = true; }
  if (document.activeElement?.id !== 'note') render();
}
wide.addEventListener('change', () => { render(); scrollTo(0, 0); });
let seen = L.today();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; const t = L.today(); if (t !== seen) { if (S.day === seen) { S.day = t; S.week = L.monday(t); } seen = t; } load(); });
if (location.hash.length > 1) { S.id = decodeURIComponent(location.hash.slice(1)); history.replaceState(null, '', location.pathname + location.search); history.pushState({}, '', '#' + encodeURIComponent(S.id)); }
render(); load();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
