const Logic = (() => {
  const pad = n => String(n).padStart(2, '0');
  const parse = s => new Date(s + 'T00:00:00Z');
  const ymd = d => d.toISOString().slice(0, 10);
  const add = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
  // Heure de Singapour : UTC+8, sans changement d'heure.
  const today = (now = new Date()) => ymd(new Date(+now + 8 * 36e5));
  const monday = s => add(s, -((parse(s).getUTCDay() + 6) % 7));
  const onDay = (e, s) => e.date <= s && (e.endDate || e.date) >= s;
  const past = (e, t) => (e.endDate || e.date) < t;
  const closed = (e, t) => !!e.regClosed || !!(e.regDeadline && e.regDeadline < t);
  const valid = e => !!e && typeof e.id === 'string' && typeof e.title === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.date);
  function ics(e, now = new Date()) {
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const utc = (d, h) => new Date(`${d}T${h}:00+08:00`);
    let start, end;
    if (e.time) {
      const a = utc(e.date, e.time);
      let b = e.endTime ? utc(e.endDate || e.date, e.endTime) : new Date(+a + 72e5);
      if (b <= a) b = new Date(+b + 864e5);
      start = 'DTSTART:' + stamp(a); end = 'DTEND:' + stamp(b);
    } else {
      start = 'DTSTART;VALUE=DATE:' + e.date.replace(/-/g, '');
      end = 'DTEND;VALUE=DATE:' + add(e.endDate || e.date, 1).replace(/-/g, '');
    }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tech Events SG//FR', 'BEGIN:VEVENT', `UID:${e.id}@tech-events-sg`, 'DTSTAMP:' + stamp(now), start, end, 'SUMMARY:' + esc(e.title), 'LOCATION:' + esc(e.venue), 'DESCRIPTION:' + esc([e.notes, e.url].filter(Boolean).join('\n')), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }
  return { pad, parse, add, today, monday, onDay, past, closed, valid, ics };
})();
if (typeof module !== 'undefined') module.exports = Logic;
