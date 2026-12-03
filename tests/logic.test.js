const a = require('assert'), L = require('../logic.js'), ev = require('../events.json');
a.equal(L.today(new Date('2026-12-03T16:30:00Z')), '2026-12-04');
a.equal(L.monday('2026-12-06'), '2026-11-30'); a.equal(L.add('2026-12-31', 1), '2027-01-01');
a(L.onDay({ date:'2026-12-02', endDate:'2026-12-04' }, '2026-12-03'));
a(!L.closed({ regDeadline:'2027-01-26' }, '2027-01-26')); a(L.closed({ regDeadline:'2027-01-26' }, '2027-01-27'));
a(L.ics({ id:'x', title:'A, B', date:'2026-12-10', time:'09:00', endTime:'17:00' }).includes('DTSTART:20261210T010000Z'));
a(L.ics({ id:'x', title:'A', date:'2026-12-02', endDate:'2026-12-04' }).includes('DTEND;VALUE=DATE:20261205'));
a(ev.every(L.valid)); a.equal(new Set(ev.map(e => e.id)).size, ev.length);
console.log('OK', ev.length, 'events');
