// ระบบสีกลาง: สีในต้นแบบ/ตรรกะ/ข้อมูลเป็นรหัสสีตายตัว (ผูกกับ golden test จึงแก้ที่ต้นทางไม่ได้)
// ตอนแสดงผลจึงแปลงเป็นตัวแปร CSS ตามหน้าที่ของสี: f = ตัวอักษร, b = พื้น, l = เส้น
//  - สีหลักของแอป → โทเคนใน src/theme.css เช่น var(--card)
//  - สีอื่น → var(--b-fff4d6,#FFF4D6): โหมดสว่างใช้ค่าเดิม โหมดมืดใช้ค่าที่ tools/theme-view.ts คำนวณไว้ใน src/theme.generated.css
export type Role = 'f' | 'b' | 'l';

const A = (o: Record<string, string>): Record<string, string> => {
  const m: Record<string, string> = {};
  for (const [token, keys] of Object.entries(o)) for (const k of keys.split(' ')) m[k] = token;
  return m;
};
const INK = '16211f';
/** สีหมึกโปร่ง rgba(22,33,31,a) → เส้น/พื้นจาง ตามความเข้ม */
const inkLine = (a: number) => (a < 0.095 ? 'line-soft' : a < 0.145 ? 'line' : 'line-2');
const inkBg = (a: number) => (a <= 0.06 ? 'tint' : a <= 0.13 ? 'tint-2' : a <= 0.35 ? 'line-2' : 'scrim');

export const ALIAS: Record<Role, Record<string, string>> = {
  f: A({
    ink: INK, 'ink-2': '3e4f4c 2c4b47 365', 'ink-3': '566763 6b7b77 9aa5a2 8b9a96 5b6b66 4b5f5a', head: '0e3f3b',
    'brand-ink': '0f5d57 1f7a6b 0f766e', 'copper-ink': 'b5581f', 'ok-ink': '2e7d5b 1e6b47', 'warn-ink': 'a66a00 7a5200 7a4b00', 'warn-deep': '6b4a0f 5c3b00 8a6a3a',
    'bad-ink': 'b3261e b42318 c0392b', 'bad-deep': '7a2a24 8b1d14', 'info-ink': '2f6da8', 'on-solid': 'ffffff ffffff-72 ffffff-78',
  }),
  b: A({
    card: 'ffffff', inset: 'fbfaf7 f7f5ef fbf7f0', 'inset-2': 'f1eee6 f1f2f4 eef1f4', page: 'f4f1ea', panel: INK,
    brand: '0f5d57', 'brand-2': '1f7a6b', 'brand-deep': '0e3f3b', 'brand-soft': 'e4efec dcefea dceae7 eef6f4', copper: 'b5581f',
    ok: '2e7d5b', 'ok-soft': 'eaf4ee e7f2ec e3f3ea', warn: 'a66a00', 'warn-soft': 'fbf1de fff4d6',
    bad: 'b3261e', 'bad-soft': 'fbeae8 fde8e6 fdecea', info: '2f6da8', 'info-soft': 'd8e6f3 e4eef7',
  }),
  l: A({ 'brand-line': '0f5d57 1f7a6b', 'ok-line': '2e7d5b', 'warn-line': 'a66a00', 'bad-line': 'b3261e', 'info-line': '2f6da8', 'line-2': 'cbd0d8', line: 'd9ded8 d9e5e2' }),
};

const COLOR = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi;
const h2 = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** รหัสสี → คีย์: '#FFF' → 'ffffff', 'rgba(22,33,31,.1)' → '16211f-1' */
export function colorKey(c: string): string {
  const s = c.trim().toLowerCase();
  if (s[0] === '#') return s.length === 4 ? [...s.slice(1)].map((x) => x + x).join('') : s.slice(1);
  const n = s.slice(s.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean).map(Number);
  const hex = h2(n[0]) + h2(n[1]) + h2(n[2]);
  return n.length > 3 && n[3] < 1 ? hex + '-' + String(n[3]).replace(/^0\./, '') : hex;
}
export const keyAlpha = (k: string) => (k.includes('-') ? Number('0.' + k.split('-')[1]) : 1);

/** ชื่อโทเคนของสี (ถ้าเป็นสีหลักของแอป) */
export function tokenOf(c: string, role: Role): string | null {
  const k = colorKey(c);
  if (k.startsWith(INK + '-') && role !== 'f') return role === 'l' ? inkLine(keyAlpha(k)) : inkBg(keyAlpha(k));
  return ALIAS[role][k] || null;
}
export function cssVar(c: string, role: Role): string {
  const t = tokenOf(c, role);
  return t ? `var(--${t})` : `var(--${role}-${colorKey(c)},${c})`;
}

const memo = new Map<string, string>();
/** แปลงทุกรหัสสีในค่า CSS (ที่ยังไม่ได้แปลง) — ใช้กับค่าที่มาจากตรรกะ/ข้อมูลตอนแสดงผล */
export function T(value: any, role: Role): any {
  if (typeof value !== 'string' || !value) return value;
  const id = role + value; const hit = memo.get(id); if (hit !== undefined) return hit;
  // พื้นขาวที่มาจากข้อมูล = ปุ่ม/ตัวเลือก (ลอยเหนือแผง) จึงใช้ --raise: โหมดมืดต้องสว่างกว่าแผงรอบ ๆ ไม่ใช่เท่ากัน
  const out = value.includes('var(') ? value : role === 'b' && /^#fff(fff)?$/i.test(value) ? 'var(--raise)' : value.replace(COLOR, (c) => cssVar(c, role));
  if (memo.size > 2000) memo.clear();
  memo.set(id, out);
  return out;
}
/** เหมือน T แต่ข้ามส่วนที่แปลงแล้ว (ใช้โดยสคริปต์ ให้รันซ้ำได้ผลเดิม) */
export const recolor = (css: string, role: Role) =>
  css.replace(/var\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi, (m) => (m.startsWith('var(') ? m : cssVar(m, role)));
export const findColors = (s: string) => s.match(COLOR) || [];
