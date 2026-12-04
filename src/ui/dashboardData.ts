/** คำนวณตัวเลขแดชบอร์ด ADR จากสรุปเคส (sum) ที่แอปเก็บไว้ — ฟังก์ชันล้วน ไม่แตะ state/DOM */

export interface AdrSum {
  month?: string; drugs?: string[]; events?: string[]; nj?: number; njCat?: string; who?: string; prev?: string;
  severe?: boolean; repeat?: boolean; triggers?: string[]; medErr?: string; hpvc?: string; rca?: string; serious?: boolean;
}
export type Period = 3 | 6 | 12 | 0; // 0 = ทั้งหมด

export interface Slice { label: string; n: number; tone: string }
export interface MonthPoint { key: string; label: string; n: number; severe: number }
export interface Alert { tone: 'bad' | 'warn' | 'ok'; title: string; detail: string; n: number }
export interface DashData {
  n: number; prevN: number | null; hasPrev: boolean;
  severe: number; repeat: number;
  prevAssessed: number; preventable: number; preventablePct: number | null;
  hpvcSent: number; hpvcPending: number; hpvcPct: number | null;
  rcaDone: number; rcaEligible: number; rcaPct: number | null;
  medErrYes: number; medErrNo: number;
  months: MonthPoint[]; peak: number;
  preventability: Slice[]; naranjo: Slice[]; who: Slice[];
  topDrugs: Slice[]; triggers: Slice[];
  alerts: Alert[]; headline: string;
}

const TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const monthKey = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return (TH_MONTH[(m || 1) - 1] || '?') + ' ' + String((y || 0) + 543).slice(2);
};
const addMonths = (d: Date, k: number) => new Date(d.getFullYear(), d.getMonth() + k, 1);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);

const NJ: [string, string, string][] = [['definite', 'Definite (≥ 9)', '#0F5D57'], ['probable', 'Probable (5–8)', '#2E7D5B'], ['possible', 'Possible (1–4)', '#A66A00'], ['doubtful', 'Doubtful (≤ 0)', '#8B9A96']];
const WHO: [string, string, string][] = [['certain', 'Certain', '#0F5D57'], ['probable', 'Probable / Likely', '#2E7D5B'], ['possible', 'Possible', '#A66A00'], ['unlikely', 'Unlikely', '#8B9A96'], ['cond', 'Conditional', '#7A5AA8'], ['unclass', 'Unclassifiable', '#B7C2BF']];

export function buildDashboard(all: AdrSum[], period: Period, now: Date, triggerName: (id: string) => string = (id) => id): DashData {
  const cur = monthKey(now);
  const keysFor = (from: number, to: number) => { const o: string[] = []; for (let i = from; i <= to; i++) o.push(monthKey(addMonths(now, -i))); return o; };
  const inWin = new Set(period ? keysFor(0, period - 1) : []);
  const prevWin = new Set(period ? keysFor(period, period * 2 - 1) : []);
  // ข้อมูลจากไฟล์สำรอง/เวอร์ชันเก่าอาจรูปแบบเพี้ยน: ข้ามรายการที่ไม่ใช่ object และถือว่าฟิลด์ที่ไม่ใช่ array/string เป็นว่าง
  const clean = (Array.isArray(all) ? all : []).filter((x) => x && typeof x === 'object');
  const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);
  const rows = clean.filter((x) => period === 0 || (typeof x.month === 'string' && inWin.has(x.month)));
  const prevRows = period ? clean.filter((x) => typeof x.month === 'string' && prevWin.has(x.month)) : [];
  const n = rows.length;
  const cnt = (f: (x: AdrSum) => boolean) => rows.filter(f).length;

  const prevAssessed = cnt((x) => !!x.prev && x.prev !== 'pending');
  const preventable = cnt((x) => x.prev === 'prev');
  const hpvcSent = cnt((x) => x.hpvc === 'sent');
  const hpvcPending = cnt((x) => x.hpvc === 'pending');
  const rcaEligible = cnt((x) => !!x.rca && x.rca !== 'na');
  const rcaDone = cnt((x) => x.rca === 'done');
  const medErrYes = cnt((x) => x.medErr === 'yes');
  const medErrNo = cnt((x) => x.medErr === 'no');
  const severe = cnt((x) => !!x.severe);
  const repeat = cnt((x) => !!x.repeat);

  // แกนเวลา: ตามช่วงที่เลือก (ทั้งหมด = เดือนแรกที่มีเคส ถึงเดือนนี้ แต่ไม่เกิน 12 เดือน)
  let span: number = period || 12;
  if (period === 0) {
    const first = rows.map((x) => x.month).filter((m): m is string => typeof m === 'string' && /^\d{4}-\d{2}$/.test(m)).sort()[0];
    if (first) { const [y, m] = first.split('-').map(Number); span = Math.min(12, Math.max(1, (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m + 1)); }
  }
  const months: MonthPoint[] = [];
  for (let i = span - 1; i >= 0; i--) {
    const key = monthKey(addMonths(now, -i));
    const here = rows.filter((x) => x.month === key);
    months.push({ key, label: monthLabel(key), n: here.length, severe: here.filter((x) => x.severe).length });
  }
  const peak = Math.max(1, ...months.map((m) => m.n));

  const dist = (def: [string, string, string][], pick: (x: AdrSum) => string | undefined): Slice[] =>
    def.map(([k, label, tone]) => ({ label, tone, n: cnt((x) => pick(x) === k) }));
  const preventability: Slice[] = [
    { label: 'ป้องกันได้', tone: '#B3261E', n: preventable },
    { label: 'ป้องกันไม่ได้', tone: '#2E7D5B', n: Math.max(0, prevAssessed - preventable) },
    { label: 'ยังไม่ประเมิน', tone: '#B7C2BF', n: Math.max(0, n - prevAssessed) },
  ];

  const drugMap = new Map<string, { name: string; n: number }>();
  rows.forEach((x) => arr(x.drugs).forEach((d) => { const k = String(d).trim().toLowerCase(); if (!k) return; const o = drugMap.get(k) || { name: String(d).trim(), n: 0 }; o.n++; drugMap.set(k, o); }));
  const topDrugs: Slice[] = Array.from(drugMap.values()).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 8).map((d) => ({ label: d.name, n: d.n, tone: '#7A5AA8' }));
  const trMap = new Map<string, number>();
  rows.forEach((x) => arr(x.triggers).forEach((t) => trMap.set(t, (trMap.get(t) || 0) + 1)));
  const triggers: Slice[] = Array.from(trMap, ([id, c]) => ({ label: triggerName(id), n: c, tone: '#B5581F' })).sort((a, b) => b.n - a.n).slice(0, 6);

  const alerts: Alert[] = [];
  if (repeat) alerts.push({ tone: 'bad', title: 'แพ้ยาซ้ำ', detail: 'ตัวชี้วัดที่ผู้ตรวจขอดู เป้าหมาย 0 ราย ควรทบทวนระบบเตือนแพ้ยา', n: repeat });
  if (hpvcPending) alerts.push({ tone: 'warn', title: 'รอส่ง อย./HPVC', detail: 'เคสที่เข้าเกณฑ์แต่ยังไม่ได้ส่งรายงาน', n: hpvcPending });
  const rcaMissing = rcaEligible - rcaDone;
  if (rcaMissing > 0) alerts.push({ tone: 'warn', title: 'ยังไม่ทำ RCA', detail: 'เคสที่ป้องกันได้ ต้องมีสาเหตุรากและแผนแก้ไข', n: rcaMissing });
  if (medErrNo) alerts.push({ tone: 'warn', title: 'ยังไม่เข้าระบบ med error', detail: 'เคสที่ระบุว่ายังไม่รายงาน', n: medErrNo });
  const unassessed = n - prevAssessed;
  if (unassessed > 0) alerts.push({ tone: 'warn', title: 'ยังไม่ประเมินความป้องกันได้', detail: 'ประเมิน Schumock ให้ครบเพื่อใช้ตัวชี้วัด', n: unassessed });
  if (n > 0 && alerts.length === 0) alerts.push({ tone: 'ok', title: 'ไม่มีงานค้างในช่วงนี้', detail: 'ทุกตัวชี้วัดอยู่ในเกณฑ์', n: 0 });

  const winText = period ? 'ใน ' + period + ' เดือนล่าสุด' : 'ทั้งหมด';
  let headline = 'ยังไม่มีเคสที่บันทึกในเครื่องนี้';
  if (n > 0) {
    headline = winText + 'มี ADR ' + n + ' ราย' + (severe ? ' รุนแรง ' + severe + ' ราย' : ' ไม่มีเคสรุนแรง') + (repeat ? ' และแพ้ยาซ้ำ ' + repeat + ' ราย' : ' ไม่พบแพ้ยาซ้ำ');
    if (topDrugs[0]) headline += ' · ยาที่พบบ่อยสุดคือ ' + topDrugs[0].label + ' (' + topDrugs[0].n + ')';
  }
  void cur;
  return {
    n, prevN: period ? prevRows.length : null, hasPrev: !!period && prevRows.length > 0,
    severe, repeat, prevAssessed, preventable, preventablePct: pct(preventable, prevAssessed),
    hpvcSent, hpvcPending, hpvcPct: pct(hpvcSent, hpvcSent + hpvcPending), rcaDone, rcaEligible, rcaPct: pct(rcaDone, rcaEligible),
    medErrYes, medErrNo, months, peak, preventability,
    naranjo: dist(NJ, (x) => x.njCat), who: dist(WHO, (x) => x.who), topDrugs, triggers, alerts, headline,
  };
}
