// ส่วนหัวของแอป: จอใหญ่เป็นแถบเดียว (ตรา · เมนู 8 หน้า · ค้นหา/แสดงผล/ซิงก์/ความปลอดภัย) มือถือเหลือชื่อหน้าและปุ่ม
import { useLayoutEffect, useRef, useState } from 'react';
import { BrandMark, SyncBadge } from './Chrome';
import { SecurityBadge } from './Security';
import { Icon } from './Icon';
import { Modal } from './dialog';
import { openSearch } from './Search';
import { NAV } from './nav';
import { SCALE, setDisplay, useDisplay, type ThemeMode } from './display';


const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '');

export function AppHeader({ v }: { v: any }) {
  const nav = useRef<HTMLElement>(null); const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = nav.current; if (!el) return;
    const place = () => { const on = el.querySelector<HTMLElement>('[aria-current="page"]'); setPill(on && on.offsetWidth ? { x: on.offsetLeft, w: on.offsetWidth } : null); };
    place();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    ro?.observe(el); el.querySelectorAll('button').forEach((b) => ro?.observe(b));
    return () => ro?.disconnect();
  }, [v.mode]);
  const cur = NAV.find((n) => n.id === v.mode) || NAV[0];
  return (
    <header data-print="hide" className="ahead">
      <div className="ahead-in">
        <button type="button" className="abrand" onClick={v.goHome} aria-label={v.appName + ' หน้าแรก'}>
          <BrandMark />
          <span className="abrand-t"><b className="only-wide">{v.appName}</b><b className={'only-narrow' + (cur.id === 'home' ? ' long' : '')}>{cur.id === 'home' ? v.appName : cur.label}</b><small>{v.hospitalName}</small></span>
        </button>
        <nav className="anav" ref={nav} aria-label="เมนูหลัก">
          {pill && <span className="anav-pill" style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />}
          {NAV.map((n) => <button key={n.id} type="button" onClick={() => v.go(n.id)} aria-current={n.id === cur.id ? 'page' : undefined}>{n.label}</button>)}
        </nav>
        <div className="aact">
          <button type="button" className="asearch" onClick={openSearch} aria-label="ค้นหาทั้งแอป" title="ค้นหาทั้งแอป"><Icon n="search" size={18} /><kbd>{mac ? '⌘K' : 'Ctrl K'}</kbd></button>
          <DisplayButton /><SyncBadge /><SecurityBadge />
        </div>
      </div>
    </header>);
}

const THEMES: [ThemeMode, string, string][] = [['light', 'สว่าง', 'sun'], ['dark', 'มืด', 'moon'], ['auto', 'ตามเครื่อง', 'device']];
const SIZES: [1 | 2 | 3, string][] = [[1, 'ปกติ'], [2, 'ใหญ่'], [3, 'ใหญ่มาก']];

export function DisplayButton() {
  const [open, setOpen] = useState(false); const d = useDisplay();
  return (<>
    <button type="button" className="aicon" onClick={() => setOpen(true)} aria-label="การแสดงผล" title="โหมดสีและขนาดตัวอักษร"><Icon n={THEMES.find((t) => t[0] === d.theme)![2]} size={18} /></button>
    {open && <Modal label="การแสดงผล" close={() => setOpen(false)}>
      <h2>การแสดงผล</h2>
      <div className="dspl"><span id="dsp-theme">โหมดสี</span><div className="segs" role="radiogroup" aria-labelledby="dsp-theme">{THEMES.map(([id, l, ic]) => <button key={id} type="button" role="radio" aria-checked={d.theme === id} onClick={() => setDisplay({ theme: id })}><Icon n={ic} size={18} />{l}</button>)}</div></div>
      <div className="dspl"><span id="dsp-size">ขนาดตัวอักษร</span><div className="segs" role="radiogroup" aria-labelledby="dsp-size">{SIZES.map(([id, l]) => <button key={id} type="button" role="radio" aria-checked={d.size === id} onClick={() => setDisplay({ size: id })}><span style={{ fontSize: 13 * SCALE[id] }}>{l}</span></button>)}</div></div>
      <p className="muted">ใบประเมินและรายงานที่พิมพ์เป็นพื้นขาวเสมอ</p>
      <div className="row"><button type="button" onClick={() => setOpen(false)}>ปิด</button></div>
    </Modal>}
  </>);
}
