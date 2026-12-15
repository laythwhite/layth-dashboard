// Buttercup Cottage: a snapshot of the forecast artifact (DATA_ASOF, BOOKED, STAYS, OPEN, CLEANER, PROMOS).
// "Today" is the phone's own date, so the words stay right between updates.
const URL = "https://www.airbnb.com/hosting/reservations";
const GOAL = 1950, FEE = 0.97, CLEAN_PER_NIGHT = 51, CLEANER_COST = 85, FILL = 0.55, DATA_ASOF = "2026-12-13";
const BOOKED = { "2026-11": 1766.25, "2026-12": 1815.99, "2027-01": 376.87, "2027-02": 965.67, "2027-03": 1398.64 };
const STAYS = [["2026-11-05", "2026-11-09", "Charlie"], ["2026-11-13", "2026-11-15", "Devon"], ["2026-11-15", "2026-11-27", "Lauren"], ["2026-11-27", "2026-11-29", "David"],
  ["2026-12-02", "2026-12-04", "Guilherme"], ["2026-12-04", "2026-12-06", "Sarah"], ["2026-12-11", "2026-12-13", "Savannah"], ["2026-12-13", "2026-12-17", "Roni"], ["2026-12-23", "2026-12-27", "K"],
  ["2026-12-29", "2027-01-01", "Jesus"], ["2027-01-14", "2027-01-17", "Nathan"], ["2027-02-05", "2027-02-07", "Nancy"], ["2027-02-09", "2027-02-17", "Christine"], ["2027-03-02", "2027-03-20", "Alex"]];
// Open nights at their live price.
const OPEN = { "2026-11-27": 99, "2026-11-28": 99, "2026-11-29": 72, "2026-11-30": 72, "2026-12-01": 72, "2026-12-02": 72, "2026-12-03": 72, "2026-12-06": 72, "2026-12-07": 72, "2026-12-08": 72,
  "2026-12-09": 72, "2026-12-10": 72, "2026-12-17": 72, "2026-12-18": 82, "2026-12-19": 92, "2026-12-20": 72, "2026-12-21": 72, "2026-12-22": 72, "2026-12-27": 93, "2026-12-28": 91,
  "2027-01-01": 127, "2027-01-02": 99, "2027-01-03": 85, "2027-01-04": 85, "2027-01-05": 85, "2027-01-06": 85, "2027-01-07": 85, "2027-01-08": 96, "2027-01-09": 105, "2027-01-10": 85,
  "2027-01-11": 85, "2027-01-12": 87, "2027-01-13": 85, "2027-01-14": 85, "2027-01-15": 131, "2027-01-16": 131, "2027-01-17": 92, "2027-01-18": 85, "2027-01-19": 85, "2027-01-20": 85,
  "2027-01-21": 87, "2027-01-22": 121, "2027-01-23": 130, "2027-01-24": 87, "2027-01-25": 85, "2027-01-26": 85, "2027-01-27": 85, "2027-01-28": 91, "2027-01-29": 131, "2027-01-30": 134, "2027-01-31": 96 };
const CLEANER = ["2026-11-27", "2026-12-03", "2026-12-22", "2026-12-28"];
const PROMOS = [["2026-11-29", "2026-12-03"], ["2026-12-06", "2026-12-17"], ["2026-12-18", "2026-12-22"], ["2026-12-27", "2026-12-28"]];

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const S = STAYS.map(([a, b, name]) => ({ a: dayOf(a), b: dayOf(b), name }));
const PRICE = new Map(Object.entries(OPEN).map(([k, v]) => [dayOf(k), v]));
const CLEAN = new Set(CLEANER.map(k => dayOf(k)));
const stayAt = d => S.find(s => d >= s.a && d < s.b);
const monthKey = p => p.year + "-" + String(p.month).padStart(2, "0");
const money = n => "$" + Math.round(n).toLocaleString("en-US");

// A turnover needs a cleaner only Mon to Fri: on weekends the hosts clean.
const weekday = d => partsOf(d).weekday >= 1 && partsOf(d).weekday <= 5;
// What happens on a day, in words. short: for narrow places.
const eventOf = d => {
  const out = S.find(s => s.b === d), inn = S.find(s => s.a === d), on = stayAt(d);
  if (out && inn) return { text: "Turnover", short: "Turnover", dot: weekday(d) };
  if (out) return { text: out.name + " checks out", short: out.name + " out" };
  if (inn) return { text: inn.name + " checks in", short: inn.name + " in" };
  if (on) return { text: on.name + " staying", short: on.name + " stays" };
  return { text: "Open", short: "Open" };
};
const say = (e, max) => (e.text.length <= max ? e.text : e.short);
const needsCleaner = d => CLEAN.has(d) || (weekday(d) && S.some(s => s.b === d) && S.some(s => s.a === d));

// The month's numbers, as the artifact's summary card works them out.
const monthOf = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today), last = daysInMonth(p.year, p.month), booked = BOOKED[monthKey(p)] || 0;
  const open = daysFrom(today, last - p.n + 1).filter(d => PRICE.has(d) && !stayAt(d));
  const sum = open.reduce((a, d) => a + PRICE.get(d), 0), cl = open.filter(d => CLEAN.has(d)).length * CLEANER_COST;
  return { today, p, booked, open: open.length, daysLeft: last - p.n + 1, left: Math.max(0, GOAL - booked), pct: Math.round(Math.min(100, booked / GOAL * 100)),
    proj: booked + FEE * FILL * (sum + open.length * CLEAN_PER_NIGHT) - FILL * cl };
};

const INK = { light: "#222222", dark: "#F2F2F2" }, GRAY = { light: "#222222B3", dark: "#F2F2F2B3" }, MUTED = { light: "#2222229E", dark: "#F2F2F28C" };
const GROUND = { light: "#FFFFFF", dark: "#1C1C1E" }, BOOK = { light: "#FCE3E8", dark: "#4A2430" }, PAST = { light: "#F1F1F1", dark: "#2C2C2E" }, LINE = { light: "#E2E2E2", dark: "#3A3A3C" };
const RED = { light: "#D21C45", dark: "#FF6B85" }, WARN = { light: "#C13515", dark: "#FF7A66" }, OK = { light: "#1E7B34", dark: "#4CD964" }, TRACK = { light: "#22222226", dark: "#F2F2F22E" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const gray = (s, font, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const dot = d => Circle({ fill: RED, width: d, height: d, label: "Needs a cleaner" });

// The hero: today and tomorrow.
const dayLines = (ctx, narrow) => {
  const today = dayOf(ctx.now, ctx.timeZone);
  return [["Today", today], ["Tomorrow", today + 1]].map(([label, d]) => {
    const e = eventOf(d);
    // Large gives its room to the calendar: 13 over 15 there.
    const words = HStack({ spacing: 6 }, t(say(e, narrow ? 15 : 19), narrow ? 17 : 15, "semibold", { ...P, minScale: narrow ? 0.77 : 0.87 }), e.dot ? dot(8) : null);
    return VStack({ align: "leading", spacing: 0, ...LEFT }, gray(label, narrow ? 15 : 13), words);
  });
};

const cell = (ctx, c, cw, ch, m) => {
  if (!c.inMonth) return Rectangle({ fill: "clear", width: cw, height: ch });
  const d = c.day, s = stayAt(d), past = d < m.today, isToday = d === m.today, price = PRICE.get(d), checkIn = s && s.a === d, cleaner = needsCleaner(d) && !past;
  const showPrice = !s && !past && price && ch >= 35 && (String(price).length + 1) * 9.1 <= cw - 4, showInit = checkIn && ch >= 26;
  const fill = past ? PAST : s ? BOOK : GROUND;
  const init = showInit ? ZStack({ width: 16, height: 16, label: "Check-in" }, Circle({ fill: past ? "#6B6B6B" : "#C8193F" }), t(s.name[0], 13, "bold", { color: "#FFFFFF", height: 16, ...P })) : null;
  return ZStack({ align: "topLeading", width: cw, height: ch },
    RoundedRectangle({ radius: 6, fill }),
    !s && !past ? RoundedRectangle({ radius: 6, stroke: LINE, lineWidth: 1 }) : null,
    isToday ? RoundedRectangle({ radius: 6, stroke: INK, lineWidth: 1.5 }) : null,
    VStack({ align: "leading", spacing: 0, padding: { horizontal: 2, vertical: 1 }, width: cw, height: ch },
      // The day and its price are 1 Text of 2 lines.
      HStack({ align: "top", spacing: 0, maxWidth: "infinity" },
        t(showPrice ? c.n + "\n$" + price : c.n, 13, isToday ? "bold" : "regular", { color: past ? MUTED : INK, lineLimit: showPrice ? 2 : 1, lineGap: 1, minHeight: 16, padding: { leading: 2 } }),
        Spacer({ minLength: 0 }), init || (cleaner ? dot(6) : null)),
      Spacer({ minLength: 0 }),
      HStack({ spacing: 0, maxWidth: "infinity" }, Spacer({ minLength: 0 }), init && cleaner ? dot(6) : null)));
};

const calendar = (ctx, m, ch) => {
  const cw = (ctx.width - 40 - 18) / 7, rows = monthGrid(m.p.year, m.p.month, 0), labels = weekdayLabels(ctx.locale, 0, "short");
  return VStack({ align: "leading", spacing: 8 },
    HStack({ spacing: 3 }, labels.map(l => gray(l, 13, { width: cw, textAlign: "center" }))),
    Grid({ hSpacing: 3, vSpacing: 8 }, rows.map(r => GridRow(r.map(c => cell(ctx, c, cw, ch, m))))));
};

const stat = (value, label, width, color = INK) => VStack({ align: "leading", spacing: 4, width, frameAlign: "leading" }, t(value, 13, "semibold", { color, ...P }), gray(label, 13));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now, 3); },
  render(ctx) {
    const f = ctx.family, m = monthOf(ctx), root = { containerBackground: { linear: [GROUND, GROUND] }, tint: RED, color: INK, lineGap: 3, padding: 4, maxWidth: "infinity", maxHeight: "infinity" };
    const track = ZStack({ align: "leading", height: 8, maxWidth: "infinity" }, Capsule({ fill: TRACK }),
      Capsule({ fill: m.left ? RED : OK, width: Math.max(8, Math.min(1, m.booked / GOAL) * (f === "small" ? 122 : 166)), ...P }));
    let body;
    if (f === "small") {
      // Small keeps 1 tap target: today's line opens the reservations.
      const [a, b] = dayLines(ctx, true);
      return VStack({ ...root, align: "leading", spacing: 8 }, Link(URL, a), b, Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 4, ...LEFT }, t(money(m.booked) + " of " + money(GOAL), 13, "semibold", P), track));
    } else if (f === "medium") {
      const [a, b] = dayLines(ctx, true);
      const row = (label, value, color = INK) => HStack({ spacing: 8, ...LEFT }, gray(label, 13, { maxWidth: "infinity", frameAlign: "leading" }), t(value, 13, "semibold", { color, fixedSize: true, ...P }));
      body = HStack({ align: "top", spacing: 16, maxWidth: "infinity", maxHeight: "infinity" },
        VStack({ align: "leading", spacing: 8, width: 120, maxHeight: "infinity", frameAlign: "topLeading" }, a, b, Spacer({ minLength: 0 })),
        VStack({ align: "leading", spacing: 4, maxWidth: "infinity", maxHeight: "infinity" },
          row("Booked", money(m.booked)), row("Of the mortgage", m.pct + "%"),
          m.left ? row("Still needed", money(m.left), WARN) : row("Mortgage", "Covered", OK),
          row("Projected", money(m.proj)), row("Open · " + count(m.daysLeft, "day") + " left", String(m.open)), Spacer({ minLength: 0 }), track));
    } else {
      const rows = monthGrid(m.p.year, m.p.month, 0).length, room = ctx.height - 40 - 35 - 6 - 16 - 8 - 6 - 36, ch = Math.min(48, Math.floor((room - (rows - 1) * 8) * 10 / rows) / 10);
      body = VStack({ align: "leading", spacing: 0, maxWidth: "infinity", maxHeight: "infinity" },
        HStack({ align: "top", spacing: 16, ...LEFT }, dayLines(ctx, false)),
        Spacer({ minLength: 6 }),
        calendar(ctx, m, ch),
        Spacer({ minLength: 6 }),
        HStack({ align: "top", spacing: 6, ...LEFT },
          stat(money(m.booked), "Booked", 56), stat(money(m.proj), "Projected", 72), stat(count(m.open, "night"), "Open", 64),
          m.left ? stat(money(m.left) + " to go", "Mortgage", 92, WARN) : stat("Covered", "Mortgage", 92, OK)));
    }
    return Link(URL, { ...root }, body);
  },
  lockScreen: {
    circular: ctx => { const m = monthOf(ctx); return Gauge({ value: Math.min(m.booked, GOAL), min: 0, max: GOAL, valueLabel: m.pct + "%", label: "Booked", style: "circularCapacity", ...P }); },
    rectangular: ctx => { const m = monthOf(ctx), d = m.today;
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("Today: " + say(eventOf(d), 15), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6, ...P }),
        Text("Tomorrow: " + say(eventOf(d + 1), 12), { font: 15, lineLimit: 1, minScale: 0.6, ...P }),
        Text(money(m.booked) + " of " + money(GOAL), { font: 15, lineLimit: 1, minScale: 0.6, ...P })); },
    inline: ctx => Text("Today: " + say(eventOf(dayOf(ctx.now, ctx.timeZone)), 17), { lineLimit: 1, minScale: 0.6, ...P }),
  },
};
