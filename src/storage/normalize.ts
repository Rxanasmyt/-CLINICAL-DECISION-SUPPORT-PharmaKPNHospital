// ปรับข้อมูลที่อ่านจากที่เก็บให้มีรูปแบบที่หน้าจอใช้ได้เสมอ (ไฟล์สำรองเก่า แก้ไฟล์ด้วยมือ หรือรับจากเครื่องอื่น)
// หลัก: ไม่ทิ้งรายการที่ยังระบุได้ว่าเป็นอะไร · ฟิลด์ผิดชนิดถูกแปลงเป็นข้อความ/ค่าว่าง · ทิ้งเฉพาะสิ่งที่ไม่ใช่รายการ (null, ตัวเลข, ข้อความ)
type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isPrim = (v: unknown) => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean';
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);
const withStr = (o: Obj, keys: string[]): Obj => { const out: Obj = { ...o }; for (const k of keys) out[k] = str(o[k]); return out; };
/** ฟิลด์ข้อความที่มีอยู่แต่ผิดชนิดเท่านั้นที่ถูกแปลง (ไม่เติมฟิลด์ที่ไม่มี) */
const fixStr = (o: Obj, keys: string[]): Obj => { const out: Obj = { ...o }; for (const k of keys) if (k in o && typeof o[k] !== 'string') out[k] = str(o[k]); return out; };
const withId = (o: Obj, i: number): Obj => (typeof o.id === 'number' || typeof o.id === 'string' ? o : { ...o, id: 'noid-' + i });

const rows = (v: unknown, keys: string[]): Obj[] => objs(v).map((r, i) => ({ ...withStr(r, keys), id: isPrim(r.id) ? r.id : i + 1 }));

/** ข้อมูลฟอร์มของเคส: แถวยา/อาการ/แลปต้องเป็นรายการ และรหัสแถวไม่ซ้ำ (รหัสซ้ำทำให้แก้แถวหนึ่งแล้วอีกแถวเปลี่ยนตาม) */
export function normalizeCaseData(d: unknown): Obj {
  if (!isObj(d)) return {};
  const out: Obj = { ...d };
  if ('pt' in d) out.pt = withStr(isObj(d.pt) ? d.pt : {}, ['hn', 'name', 'age', 'sex', 'hx']);
  let max = 0;
  const table = (key: string, keys: string[]) => {
    if (!(key in d)) return;
    const seen = new Set<unknown>();
    out[key] = rows(d[key], keys).map((r) => { let id = r.id; if (seen.has(id)) id = Math.max(max, ...[...seen].map(Number).filter(Number.isFinite)) + 1; seen.add(id); if (Number.isFinite(Number(id))) max = Math.max(max, Number(id)); return { ...r, id }; });
  };
  table('drugs', ['name', 'dose', 'route', 'start', 'stop']);
  table('events', ['desc', 'onset', 'severity', 'better']);
  table('labs', ['name', 'date', 'value']);
  for (const k of ['naranjo', 'crit', 'prev']) if (k in d) out[k] = isObj(d[k]) ? d[k] : {};
  for (const k of ['altCauses', 'triggers']) if (k in d) out[k] = strs(d[k]);
  Object.assign(out, fixStr(out, ['reactionType', 'outcome', 'pharmNote', 'altNote', 'pharmSign', 'doctorSign', 'adrScale']));
  if ('rep' in d) { const r = isObj(d.rep) ? d.rep : {}; out.rep = { ...withStr(r, ['medErr', 'medErrNo', 'hpvc', 'hpvcDate', 'rcaCause', 'rcaPlan', 'rcaOwner']), rcaCat: strs(r.rcaCat) }; }
  if ('sev2' in d) { const s = isObj(d.sev2) ? d.sev2 : {}; out.sev2 = { ...s, type: str(s.type), serious: strs(s.serious), ...('removed' in s ? { removed: strs(s.removed) } : {}) }; }
  out.seq = Math.max(3, max, Number.isFinite(d.seq) ? d.seq : 0);
  return out;
}

/** เคสในทะเบียน: คงเคสไว้เสมอถ้าเป็นออบเจ็กต์ ทิ้งเฉพาะ sum ที่ใช้ไม่ได้ */
export function normalizeCases(list: unknown): any[] {
  return objs(list).map((c0, i) => {
    const c: Obj = fixStr(withId(c0, i), ['label', 'saved']);
    if ('data' in c) c.data = normalizeCaseData(c.data);
    const s = c.sum;
    if (s === undefined) return c;
    if (!isObj(s)) { const { sum: _drop, ...rest } = c; return rest; }
    c.sum = { ...fixStr(s, ['month', 'njCat', 'who', 'prev', 'type', 'outcome', 'pharm', 'medErr', 'hpvc', 'rca', 'adrType']), drugs: strs(s.drugs), events: strs(s.events), triggers: strs(s.triggers), rcaCat: strs(s.rcaCat) };
    if (typeof c.sum.month === 'string' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(c.sum.month)) delete c.sum.month;
    return c;
  });
}
export const normalizeCqi = (v: unknown) => objs(v).map((x, i) => withStr(withId(x, i), ['title', 'problem', 'measure', 'indicator', 'before', 'after', 'start', 'status', 'type']));
export const normalizeInfo = (v: unknown) => objs(v).map((x, i) => ({ ...withStr(withId(x, i), ['date', 'who', 'topic', 'how']), und: Number(x.und) || 0, sat: Number(x.sat) || 0 }));
export const normalizeIntensive = (v: unknown) => objs(v).map((x, i) => withStr(withId(x, i), ['hn', 'drug', 'group', 'start', 'next', 'note', 'status']));
export const normalizeWorkload = (v: unknown) => objs(v).filter((x) => typeof x.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(x.month))
  .map((x) => Object.fromEntries(Object.entries(x).filter(([, y]) => isPrim(y))));
export const normalizePtc = (v: unknown) => Array.from(new Set(strs(v).filter((x) => /^\d{4}-\d{2}-\d{2}/.test(x))));
export const normalizeStd = (v: unknown): Obj => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, y]) => isObj(y)).map(([k, y]) => [k, fixStr(y as Obj, ['st', 'note'])])) : {});

/** ตัวปรับข้อมูลตามคีย์ที่เก็บ */
export const NORMALIZERS: Record<string, (v: unknown) => any> = {
  'adrCases.v1': normalizeCases, 'adrCqi.v1': normalizeCqi, 'infoEval.v1': normalizeInfo, 'intensive.v1': normalizeIntensive,
  'workload.v1': normalizeWorkload, 'ptcMeet.v1': normalizePtc, 'stdAssess.v1': normalizeStd,
};
