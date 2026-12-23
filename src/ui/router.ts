// นำทางด้วย hash (#/tb, #/adr/reg/dash, #/gl/drug/12): ปุ่มย้อนกลับของมือถือ/เบราว์เซอร์ใช้ได้ เปิดหน้าใหม่แล้วอยู่หน้าเดิม และแชร์ลิงก์ไปหน้านั้นได้
// ห้ามใส่ข้อมูลผู้ป่วย (HN/ชื่อ) ในเส้นทาง — ลิงก์ถูกเก็บในประวัติเบราว์เซอร์
import { useSyncExternalStore } from 'react';

export const MODES = ['home', 'tb', 'warf', 'ped', 'adr', 'gl', 'calc', 'std'] as const;
export type Mode = (typeof MODES)[number];

/** แปลง hash เป็นเส้นทางที่รู้จัก — ค่าแปลกปลอมกลับหน้าแรก */
export function parseHash(hash: string): string {
  let raw = hash.replace(/^#\/?/, '');
  try { raw = decodeURIComponent(raw); } catch { return 'home'; }
  const seg = raw.split('/').filter(Boolean).slice(0, 4).map((s) => s.slice(0, 40));
  return (MODES as readonly string[]).includes(seg[0]) ? seg.join('/') : 'home';
}
/** เปลี่ยนแค่แท็บย่อยในหน้าต่าง/เครื่องมือเดียวกัน → ไม่เพิ่มประวัติ (กดย้อนกลับครั้งเดียวออกจากหน้าต่าง) */
export function isSubTab(a: string, b: string): boolean {
  const x = a.split('/'), y = b.split('/');
  if (x[0] === 'calc' && y[0] === 'calc') return true;
  return x.length >= 2 && y.length >= 2 && x[0] === y[0] && x[1] === y[1] && ['reg', 'ref', 'cases'].includes(x[1]);
}

type Listener = (path: string, pop: boolean) => void;
const subs = new Set<Listener>();
let path = typeof location !== 'undefined' ? parseHash(location.hash) : 'home';
let idx = 0;
let goingBack: string | null = null;     // history.back() ทำงานไม่ทันที: กันสั่งย้อนซ้ำระหว่างรอ
const trail: string[] = [path];           // เส้นทางตามลำดับประวัติในการเปิดหน้านี้
const scrolls = new Map<number, number>();

const emit = (pop: boolean) => subs.forEach((f) => f(path, pop));
const href = (p: string) => (p === 'home' ? location.pathname + location.search : '#/' + p);

export const currentPath = () => path;
export function subscribe(f: Listener) { subs.add(f); return () => { subs.delete(f); }; }

/** ไปยังเส้นทาง: ปิดหน้าต่างลูก (กลับไปหน้าที่เปิดมันมา) = ย้อนประวัติ · แท็บย่อย = แทนที่ · อื่น ๆ = เพิ่มประวัติ */
export function go(next: string) {
  const p = parseHash('#/' + next);
  if (p === path || p === goingBack) return;
  const closing = path.startsWith(p + '/');
  if (closing && idx > 0 && trail[idx - 1] === p) { goingBack = p; history.back(); return; }
  const from = path;
  if (closing || isSubTab(from, p)) { path = p; trail[idx] = p; history.replaceState({ i: idx }, '', href(p)); emit(false); return; }
  scrolls.set(idx, window.scrollY);
  idx += 1; trail.length = idx; trail.push(p); path = p;
  history.pushState({ i: idx }, '', href(p));
  emit(false);
}

export function startRouter() {
  try { history.scrollRestoration = 'manual'; } catch { /* เบราว์เซอร์เก่า */ }
  history.replaceState({ i: idx }, '', href(path));
  window.addEventListener('popstate', (e) => {
    goingBack = null;
    scrolls.set(idx, window.scrollY);
    const i = Number((e.state as { i?: number } | null)?.i);
    path = parseHash(location.hash);
    if (Number.isFinite(i)) idx = i; else { idx += 1; history.replaceState({ i: idx }, '', href(path)); }
    trail[idx] = path;
    emit(true);
  });
}
export const savedScroll = () => scrolls.get(idx) ?? 0;

export const usePath = () => useSyncExternalStore((f) => subscribe(() => f()), currentPath, currentPath);
