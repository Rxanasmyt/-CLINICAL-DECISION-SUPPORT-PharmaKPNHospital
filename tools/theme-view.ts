// ปรับ View ที่แปลงจากต้นแบบให้ใช้ระบบสี/ส่วนประกอบของแอป แล้วสร้างสีโหมดมืด — รันซ้ำได้ผลเดิม
// ใช้: npm run gen:theme  (npm run gen:view เรียกต่อท้ายให้เอง)
import fs from 'node:fs';
import { globSync } from 'node:fs';
import { cssVar, colorKey, findColors, keyAlpha, recolor, tokenOf, type Role } from '../src/ui/palette';

const VIEW = 'src/ui/View.generated.tsx', FXCSS = 'src/ui/view.generated.css', DARK = 'src/theme.generated.css';

/* ---------- 1) ส่วนประกอบที่แทนของเดิม ---------- */
export function swapParts(t: string): string {
  const cut = (from: string, to: string, by: string) => { const a = t.indexOf(from); if (a < 0) return; const b = t.indexOf(to, a); if (b < 0) throw new Error('ไม่พบจุดปิดของ ' + from); t = t.slice(0, a) + by + t.slice(b + to.length); };
  cut('<header data-print="hide"', '</header>', '<AppHeader v={v} />');
  // หน้าแรกทั้งหน้า → src/ui/Home.tsx
  if (!t.includes('<Home v={v} />')) { const a = t.indexOf('{(v.isHome) ? (<>'), b = t.indexOf('{(v.isStd) ? (<>'); if (a < 0 || b < 0) throw new Error('ไม่พบส่วนหน้าแรก'); t = t.slice(0, a) + '{(v.isHome) ? (<><Home v={v} /></>) : null}{" "}' + t.slice(b); }
  // หน้าต่างใหญ่ 2 บาน: ฉากหลังเดิม → <Overlay> (Esc, โฟกัส, ปุ่มย้อนกลับ)
  for (const [flag, label, close] of [['regOpen', '"ทะเบียน ADR และตัวชี้วัด"', 'v.closeReg'], ['refOpen', '{v.refScopeTitle}', 'v.toggleRefPanel']]) {
    const head = `{(v.${flag}) ? (<><div data-print="hide" `, a = t.indexOf(head);
    if (a < 0) continue;
    const open = a + head.length - '<div data-print="hide" '.length, gt = t.indexOf('}}>', open) + 3;
    let d = 1, i = gt; const re = /<div\b|<\/div>/g; re.lastIndex = gt;
    for (let m; d > 0 && (m = re.exec(t));) { if (m[0] === '</div>') d--; else if (!/^<div[^>]*\/>/.test(t.slice(m.index, m.index + 400))) d++; i = m.index; }
    t = t.slice(0, i) + '</Overlay>' + t.slice(i + 6);
    t = t.slice(0, open) + `<Overlay label=${label} close={${close}}>` + t.slice(gt);
  }
  // แถบเหนือผลคำนวณ (เตือนค่าตัวอย่าง / คัดลอกสรุป / ผู้ป่วยรายใหม่)
  for (const [at, bar] of [['{(v.tbBlocked) ? (', 'v.barTb'], ['{(v.wEmpty) ? (', 'v.barWarf'], ['{(v.pdHasRegs) ? (', 'v.barPed']]) {
    if (t.includes(`<ResultBar r={${bar}} />`)) continue;
    if (!t.includes(at)) throw new Error('ไม่พบจุดแทรก ' + at);
    t = t.replace(at, `<ResultBar r={${bar}} />` + at);
  }
  // ปุ่ม "ล้างข้อมูลทั้งหมด" ใต้ฟอร์ม เดิมผูกกับชื่อเดียวกับปุ่มลบข้อมูลทั้งเครื่อง
  t = t.replace(/onClick=\{v\.clearAll\}([^>]*(?:=>[^>]*)*)>ล้างข้อมูลทั้งหมด</, 'onClick={v.clearForm}$1>ล้างฟอร์ม<');
  t = t.replace(/"fontWeight": "400", "opacity": "\.7"/g, '"fontWeight": "400"').replace(/"opacity": "\.7[25]"/g, '"opacity": "1"');   // คำอธิบายเล็กใต้ปุ่ม: จางแล้วอ่านไม่ออก (3:1)
  t = t.replace(/minmax\((\d+px),1fr\)/g, 'minmax(min(100%,$1),1fr)');                  // ตารางการ์ดห้ามกว้างกว่ากรอบที่จอแคบ/ตัวอักษรใหญ่
  t = t.replace(/"maxWidth": "1120px"/g, '"maxWidth": "var(--wide)"');
  t = t.replace(/(onClick=\{v\.(?:closeReg|toggleRefPanel)\})(?! aria-label)/g, '$1 aria-label="ปิด"');
  return t;
}

/* ---------- 2) style-hover/focus/active → กฎ CSS (เดิมแก้ style ด้วยเหตุการณ์เมาส์ แล้วคืนค่าเก่าทับค่าที่ React เพิ่งเปลี่ยน) ---------- */
const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const roleOf = (prop: string): Role | null => (/^(color|caretColor|-webkit-text-fill-color|fill)$/i.test(prop) ? 'f' : /^(background|background-?color)$/i.test(prop) ? 'b' : /^(border|outline)/i.test(prop) || prop === 'stroke' ? 'l' : null);
export function liftFx(t: string, prevCss: string): { view: string; css: string } {
  const found: string[] = [];
  const view = t.replace(/\{\.\.\.fx\((\{.*?\}|null), (\{.*?\}|null), (\{.*?\}|null)\)\}/g, (_m, h, f, a) => { const k = JSON.stringify([h, f, a]); let i = found.indexOf(k); if (i < 0) i = found.push(k) - 1; return `data-fx="${i + 1}"`; });
  if (!found.length) return { view, css: prevCss };
  const rule = (json: string) => Object.entries(JSON.parse(json) as Record<string, string>).map(([k, v]) => { const r = roleOf(k); return `${kebab(k)}:${r ? recolor(v, r) : v}!important`; }).join(';');
  const out: Record<string, string[]> = { hover: [], focus: [], active: [] };
  found.forEach((k, i) => { const [h, f, a] = JSON.parse(k) as string[]; const s = `[data-fx="${i + 1}"]`;
    if (h !== 'null') out.hover.push(`${s}:hover:not(:disabled){${rule(h)}}`);
    if (f !== 'null') out.focus.push(`${s}:focus{${rule(f)}}`);
    if (a !== 'null') out.active.push(`${s}:active{${rule(a)}}`); });
  return { view, css: `/* สร้างอัตโนมัติโดย tools/theme-view.ts — ห้ามแก้ด้วยมือ */\n@media (hover:hover){\n${out.hover.join('\n')}\n}\n${out.focus.join('\n')}\n${out.active.join('\n')}\n` };
}

/* ---------- 3) สีตายตัว → ตัวแปร, สีจากข้อมูล → T() ---------- */
const SHADOW: [RegExp, string][] = [[/^"0 1px [23]px rgba\(22,33,31,\.0[45]\)"$/, '"var(--sh-2)"'], [/^"0 32px 80px -28px rgba\(22,33,31,\.6\)"$/, '"var(--sh-pop)"'], [/^"0 24px 60px -28px rgba[^"]*"$/, '"var(--sh-3)"']];
export function themeStyles(t: string): string {
  return t.replace(/"(color|background|backgroundColor|border|borderTop|borderRight|borderBottom|borderLeft|borderColor|boxShadow)": ("(?:[^"\\]|\\.)*"|`[^`]*`|[A-Za-z_$][\w$.]*(?=[,}]))/g, (m, prop, val: string) => {
    if (prop === 'boxShadow') { for (const [re, by] of SHADOW) if (re.test(val)) return `"boxShadow": ${by}`; return m; }
    const role = roleOf(prop)!;
    if (val[0] === '"') return `"${prop}": ${recolor(val, role)}`;
    if (val[0] === '`') return `"${prop}": ${recolor(val, role).replace(/\$\{(?!T\()([^{}]*)\}/g, (_x, e) => '${T(' + e + `, '${role}')}`)}`;
    return `"${prop}": T(${val}, '${role}')`;
  });
}
function imports(t: string): string {
  t = t.replace(/import \{ fx, K \} from '\.\/runtime';/, "import { K } from './runtime';\nimport { T } from './palette';\nimport { AppHeader } from './AppHeader';\nimport { Home } from './Home';\nimport { Overlay } from './dialog';\nimport { ResultBar } from './ResultBar';\nimport './view.generated.css';");
  t = t.replace("import { SyncBadge, BrandMark, HeroMark } from './Chrome';\n", '').replace("import { SecurityBadge } from './Security';\n", '').replace('import { CaseShelf, TodoBoard } from', 'import { CaseShelf } from');
  return t.replace('แล้วรัน: npm run gen:view\n', 'แล้วรัน: npm run gen:view (มีเฉพาะโค้ดนี้ ไม่มีไฟล์ต้นแบบ: แก้ที่ tools/theme-view.ts แล้วรัน npm run gen:theme)\n');
}

/* ---------- 4) สีโหมดมืดของสีที่ไม่ใช่โทเคน (คำนวณใน OKLCH ให้ความต่างสีพอ) ---------- */
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const gam = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
function toLch(hex: string): [number, number, number] {
  const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
function toHex([L, C, h]: [number, number, number]): string {
  const A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => gam(c).toString(16).padStart(2, '0')).join('');
}
const TABLET = new Set(['f5a05c', '7cbce6', 'f2a0bc', 'c9cfcd', 'c4762f', '3e85b8', 'c96d8e', '8b9895']);   // สีเม็ดยาจริง ห้ามเปลี่ยน
export function darkOf(key: string, role: Role): string | null {
  const hex = key.slice(0, 6), a = keyAlpha(key);
  if (TABLET.has(hex)) return null;
  const [L, C, h] = toLch(hex); let nl = L, nc = C;
  if (role === 'f') { if (L >= 0.74) return null; nl = C > 0.03 ? 0.82 : 0.86; nc = Math.min(C, 0.11); }
  else if (role === 'b') { if (a < 1 ? L < 0.9 || a < 0.5 : L < 0.86) return null; nl = 0.275 + (1 - L) * 0.35; nc = Math.min(C * 1.2, 0.045); }
  else { if (L > 0.86) { nl = 0.42; nc = Math.min(C * 1.2, 0.06); } else if (L < 0.62) { nl = 0.64; nc = Math.min(C, 0.11); } else return null; }
  const out = toHex([nl, nc, h]);
  return a < 1 ? `rgba(${[1, 3, 5].map((i) => parseInt(out.slice(i, i + 2), 16)).join(',')},${role === 'l' ? Math.min(0.6, +(a * 1.3).toFixed(3)) : a})` : out;
}
export function darkCss(files: Record<string, string>): string {
  const want = new Map<string, string>();
  const add = (key: string, role: Role) => { const n = `--${role}-${key}`; if (!want.has(n)) { const d = darkOf(key, role); if (d) want.set(n, d); } };
  for (const [f, s] of Object.entries(files)) {
    for (const m of s.matchAll(/var\(--([fbl])-([0-9a-f]{6}(?:-\d+)?),/g)) add(m[2], m[1] as Role);
    if (/\.tsx?$/.test(f) && !f.endsWith('View.generated.tsx')) for (const c of findColors(s)) for (const r of ['f', 'b', 'l'] as Role[]) if (!tokenOf(c, r)) add(colorKey(c), r);
  }
  const rows = [...want].sort(([a], [b]) => (a < b ? -1 : 1));
  return `/* สร้างอัตโนมัติโดย tools/theme-view.ts — ห้ามแก้ด้วยมือ */\n@media screen{:root[data-theme="dark"]{\n${rows.map(([k, v]) => `${k}:${v};`).join('\n')}\n}}\n[data-print="sheet"]{${rows.map(([k]) => k + ':initial').join(';')}}\n`;
}
export const sources = () => Object.fromEntries(globSync('src/**/*.{ts,tsx,css}').map(String).filter((f) => !/\.test\.|__golden__|theme\.generated\.css|palette\.ts|validation|drugdata/.test(f)).sort().map((f) => [f, fs.readFileSync(f, 'utf8')]));
export function build(view: string, fxCss: string) { const lifted = liftFx(swapParts(view), fxCss); return { view: imports(themeStyles(lifted.view)), css: lifted.css }; }

if (process.argv[1]?.includes('vite-node') || process.argv.some((a) => a.endsWith('theme-view.ts'))) {
  if (!process.env.VITEST) {
    const r = build(fs.readFileSync(VIEW, 'utf8'), fs.existsSync(FXCSS) ? fs.readFileSync(FXCSS, 'utf8') : '');
    fs.writeFileSync(VIEW, r.view); fs.writeFileSync(FXCSS, r.css); fs.writeFileSync(DARK, darkCss(sources()));
    console.log('view', r.view.length, 'bytes · dark', (fs.readFileSync(DARK, 'utf8').match(/:#|:rgba/g) || []).length, 'สี');
  }
}
void cssVar;
