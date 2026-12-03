const a = require('assert'), L = require('../logic.js'), ev = require('../events.json');
a.equal(L.today(new Date('2026-12-03T16:30:00Z')), '2026-12-04');
a.equal(L.monday('2026-12-06'), '2026-11-30'); a.equal(L.add('2026-12-31', 1), '2027-01-01');
a(L.onDay({ date:'2026-12-02', endDate:'2026-12-04' }, '2026-12-03'));
a(!L.closed({ regDeadline:'2027-01-26' }, '2027-01-26')); a(L.closed({ regDeadline:'2027-01-26' }, '2027-01-27'));
a(L.ics({ id:'x', title:'A, B', date:'2026-12-10', time:'09:00', endTime:'17:00' }).includes('DTSTART:20261210T010000Z'));
a(L.ics({ id:'x', title:'A', date:'2026-12-02', endDate:'2026-12-04' }).includes('DTEND;VALUE=DATE:20261205'));
a(ev.every(L.valid)); a.equal(new Set(ev.map(e => e.id)).size, ev.length);
console.log('OK', ev.length, 'events');
require('assert')(ev.every(e => e.en && (!e.notes || e.en.notes) && (!e.priceNote || e.en.priceNote) && (!e.regNote || e.en.regNote)));
// Garde-fous avant chaque mise à jour automatique de events.json
const day = /^\d{4}-\d\d-\d\d$/, hour = /^([01]\d|2[0-3]):[0-5]\d$/;
const types = ['french', 'product', 'startup', 'ai', 'impact', 'mobility', 'career', 'conf'];
const real = s => day.test(s) && L.add(s, 0) === s;
for (const e of ev) {
  a(/^[a-z0-9-]+$/.test(e.id), 'id ' + e.id);
  a(types.includes(e.type), 'type ' + e.id);
  a(['free', 'paid', 'unknown'].includes(e.priceKind), 'priceKind ' + e.id);
  a(/^https:\/\//.test(e.url), 'url ' + e.id);
  a(typeof e.verified === 'boolean', 'verified ' + e.id);
  a(e.online === undefined || e.online === true, 'online ' + e.id);
  a(real(e.date), 'date ' + e.id);
  a(!e.endDate || (real(e.endDate) && e.endDate >= e.date), 'endDate ' + e.id);
  a(!e.regDeadline || (real(e.regDeadline) && e.regDeadline <= (e.endDate || e.date)), 'regDeadline ' + e.id);
  a(!e.time || hour.test(e.time), 'time ' + e.id);
  a(!e.endTime || (e.time && hour.test(e.endTime)), 'endTime ' + e.id);
  a(e.notes && e.en.notes, 'notes ' + e.id);
}
