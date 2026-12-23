// ค้นหาทั้งแอป (Ctrl/⌘ K): หน้า เครื่องมือ แนวทาง ยาในบัญชี ข้อมูลอ้างอิง — ค้นในเครื่องล้วน ไม่ค้นและไม่แสดงข้อมูลผู้ป่วย
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GUIDELINES, searchGuidelines } from '../guidelines/registry';
import { PEDLIQ } from '../data/pediatric';
import { loadIndex, type DrugIndex } from '../drugdata/load';
import { Icon } from './Icon';
import { CALC_TOOLS, NAV, REF_TABS, REG_TABS } from './nav';
import { dialogOpen, useDialog } from './dialog';

export interface Hit { id: string; group: string; title: string; sub?: string; icon: string; path: string; set?: Record<string, unknown> }
const EV = 'pharmakpn:search';
export const openSearch = () => window.dispatchEvent(new Event(EV));

const fold = (s: string) => s.toLowerCase().replace(/[\s\-–/().]+/g, '');
/** ทุกคำที่พิมพ์ต้องพบ · ขึ้นต้นตรงกันมาก่อน */
export function score(hay: string, q: string): number {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return 0;
  const h = hay.toLowerCase(), f = fold(hay); let s = 0;
  for (const w of words) { const i = h.indexOf(w); if (i === 0) s += 4; else if (i > 0 && /[\s(/+-]/.test(h[i - 1])) s += 3; else if (i > 0) s += 2; else if (f.includes(fold(w) || '\u0000')) s += 1; else return -1; }
  return s;
}

export const STATIC_HITS: (Hit & { kw?: string })[] = [
  ...NAV.map((n) => ({ id: 'nav-' + n.id, group: 'หน้า', title: n.label, icon: n.icon, path: n.id, kw: ({ tb: 'วัณโรค tuberculosis hrze 3hp ltbi rifampicin isoniazid', warf: 'inr วาร์ฟาริน เลือดออก', ped: 'pediatric เด็ก น้ำเชื่อม syrup', adr: 'naranjo แพ้ยา adr timeline', std: 'มาตรฐานข้อ 3 ข้อ 9 ประเมินตนเอง', gl: 'guideline cpg โรค', calc: '', home: '' } as Record<string, string>)[n.id] })),
  ...CALC_TOOLS.map(([id, l, ic]) => ({ id: 'calc-' + id, group: 'เครื่องมือ', title: l, icon: ic, path: 'calc/' + id, kw: id === 'insulin' ? 'อินซูลิน penfill vial' : id === 'date' ? 'วันนัด ระยะห่าง' : '' })),
  { id: 'gl-drug', group: 'หน้า', title: 'ข้อมูลยาในบัญชี', icon: 'pill', path: 'gl/drug', kw: 'monograph ฉลากยา ยาในบัญชี' },
  { id: 'gl-di', group: 'หน้า', title: 'ตรวจอันตรกิริยาระหว่างยา', icon: 'link', path: 'gl/di', kw: 'drug interaction di ยาตีกัน' },
  { id: 'adr-cases', group: 'ความปลอดภัยด้านยา', title: 'รายการเคสที่บันทึกไว้', icon: 'list', path: 'adr/cases/all', kw: 'ทะเบียน เคส' },
  ...REG_TABS.map(([id, l]) => ({ id: 'reg-' + id, group: 'ความปลอดภัยด้านยา', title: l, icon: 'chart', path: 'adr/reg/' + id, kw: 'ทะเบียน adr' })),
  ...REF_TABS.map(([id, l, m]) => ({ id: 'ref-' + id, group: 'ข้อมูลอ้างอิง', title: l, icon: 'book', path: m + '/ref/' + id })),
  ...GUIDELINES.map((g) => ({ id: 'g-' + g.id, group: 'แนวทางการรักษา', title: g.title, sub: g.category, icon: 'book', path: 'gl/g/' + g.id, kw: g.keywords.join(' ') })),
  ...PEDLIQ.map((d: any) => ({ id: 'ped-' + d.id, group: 'ขนาดยาน้ำเด็ก', title: d.name, sub: d.cls, icon: 'bottle', path: 'ped', set: { pdDrug: d.id, pdReg: 0, pdDays: '', pdCat: null } })),
];
const START = ['nav-tb', 'nav-warf', 'nav-ped', 'nav-adr', 'gl-drug', 'gl-di', 'calc-insulin', 'reg-dash'];

export function searchAll(q: string, idx: DrugIndex | null): Hit[] {
  const t = q.trim();
  if (!t) return START.map((id) => STATIC_HITS.find((h) => h.id === id)!).map((h) => ({ ...h, group: 'ใช้บ่อย' }));
  const rank = <X,>(list: X[], text: (x: X) => string, extra: (x: X) => string, max: number) => list.map((x) => { const a = score(text(x), t); return { x, s: a >= 0 ? a + 5 : score(text(x) + ' ' + extra(x), t) }; }).filter((r) => r.s >= 0).sort((a, b) => b.s - a.s).slice(0, max).map((r) => r.x);
  const tools = rank(STATIC_HITS, (h) => h.title, (h) => h.kw || '', 12);
  const drugs = idx ? rank(idx.items, (d) => d.name, (d) => d.ingredients.map((i) => i.name).join(' '), 8).map((d) => ({ id: 'd-' + d.no, group: 'ยาในบัญชี', title: d.name, sub: d.ingredients.map((i) => i.name).join(' + ') + (d.had ? ' · HAD' : ''), icon: 'pill', path: 'gl/drug/' + d.no })) : [];
  const seen = new Set(tools.map((h) => h.path));
  const deep = t.length < 3 ? [] : searchGuidelines(t).filter((r) => r.hits.length && !seen.has('gl/g/' + r.guideline.id)).slice(0, 4).map((r) => ({ id: 'gx-' + r.guideline.id, group: 'กล่าวถึงในแนวทาง', title: r.guideline.title, sub: r.hits[0].text.slice(0, 90), icon: 'book', path: 'gl/g/' + r.guideline.id }));
  const all: Hit[] = [...tools, ...drugs, ...deep];
  const order = [...new Set(all.map((h) => h.group))];                       // กลุ่มเดียวกันอยู่ติดกัน เรียงตามกลุ่มที่ตรงที่สุดก่อน
  return order.flatMap((g) => all.filter((h) => h.group === g));
}

export function SearchHost({ go }: { go: (path: string, set?: Record<string, unknown>) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => { if (document.body.dataset.locked !== '1') setOpen(true); };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!dialogOpen()) show(); }
    };
    window.addEventListener(EV, show); window.addEventListener('keydown', key);
    return () => { window.removeEventListener(EV, show); window.removeEventListener('keydown', key); };
  }, []);
  return open ? <SearchBox close={() => setOpen(false)} go={go} /> : null;
}

function SearchBox({ close, go }: { close: () => void; go: (path: string, set?: Record<string, unknown>) => void }) {
  const [q, setQ] = useState(''); const [at, setAt] = useState(0); const [idx, setIdx] = useState<DrugIndex | null>(null); const [err, setErr] = useState(false);
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  useDialog(box, close);
  useEffect(() => { let on = true; loadIndex().then((d) => on && setIdx(d)).catch(() => on && setErr(true)); return () => { on = false; }; }, []);
  const hits = useMemo(() => searchAll(q, idx), [q, idx]);
  useEffect(() => { setAt(0); }, [q]);
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [at, hits]);
  const pick = (h?: Hit) => { if (!h) return; close(); go(h.path, h.set); };
  const key = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hits[at]); }
  };
  return createPortal(
    <div className="modal smodal" data-print="hide" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={box} tabIndex={-1} className="card sbox" role="dialog" aria-modal="true" aria-label="ค้นหาทั้งแอป">
        <div className="sin"><Icon n="search" size={20} />
          <input data-autofocus id="app-search" type="search" role="combobox" aria-expanded="true" aria-controls="app-search-list" aria-activedescendant={hits[at] ? 'sh-' + hits[at].id : undefined} aria-label="ค้นหายา แนวทาง หรือเครื่องมือ"
            placeholder="ค้นหายา แนวทาง หรือเครื่องมือ" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} autoComplete="off" autoCorrect="off" spellCheck={false} />
          <button type="button" className="sx" onClick={close}>ปิด</button></div>
        <div className="slist" id="app-search-list" role="listbox" aria-label="ผลการค้นหา" ref={list}>
          {hits.map((h, i) => (<div key={h.id}>
            {(i === 0 || hits[i - 1].group !== h.group) && <div className="sgrp">{h.group}</div>}
            <div id={'sh-' + h.id} role="option" aria-selected={i === at} className="shit" onMouseMove={() => i !== at && setAt(i)} onClick={() => pick(h)}><Icon n={h.icon} size={19} /><span><b>{h.title}</b>{h.sub && <small>{h.sub}</small>}</span></div>
          </div>))}
          {q.trim() && !idx && !err && <p className="muted" role="status">กำลังโหลดบัญชียา ผลค้นหายังไม่ครบ</p>}
          {hits.length === 0 && (idx || err) && <p className="muted">ไม่พบ “{q}” ลองพิมพ์ชื่อสามัญภาษาอังกฤษ หรือชื่อโรค</p>}
          {err && <p className="muted">ยังโหลดบัญชียาไม่ได้ ผลค้นหาจึงไม่รวมยาในบัญชี (ต้องต่ออินเทอร์เน็ตครั้งแรก)</p>}
        </div>
        <p className="shelp"><span>↑↓ เลือก</span><span>Enter เปิด</span><span>Esc ปิด</span></p>
      </div>
    </div>, document.body);
}
