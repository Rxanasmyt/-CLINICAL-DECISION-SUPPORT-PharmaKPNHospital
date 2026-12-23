// พฤติกรรมร่วมของหน้าต่างซ้อนทุกบาน: Esc ปิดบานบนสุด · โฟกัสเข้าไปในหน้าต่างและไม่หลุดออก (Tab วน) · คืนโฟกัสเมื่อปิด · หน้าหลังไม่เลื่อน
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
const visible = (e: HTMLElement) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
interface Entry { el: () => HTMLElement | null; close: () => void }
const stack: Entry[] = [];
const screenLocked = () => typeof document !== 'undefined' && document.body.dataset.locked === '1';

function onKey(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top || screenLocked()) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); top.close(); return; }
  if (e.key !== 'Tab') return;
  const root = top.el(); if (!root) return;
  const f = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(visible);
  if (!f.length) { e.preventDefault(); root.focus(); return; }
  const cur = document.activeElement as HTMLElement | null, i = cur ? f.indexOf(cur) : -1;
  if (!cur || !root.contains(cur)) { e.preventDefault(); f[0].focus(); }
  else if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}

export const dialogOpen = () => stack.length > 0;

export function useDialog(ref: RefObject<HTMLElement | null>, close: () => void, open = true) {
  const fn = useRef(close); fn.current = close;
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const entry: Entry = { el: () => ref.current, close: () => fn.current() };
    stack.push(entry);
    if (stack.length === 1) { document.addEventListener('keydown', onKey, true); document.body.classList.add('has-dialog'); }
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[data-autofocus]') || el).focus({ preventScroll: true });
    return () => {
      const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1);
      if (!stack.length) { document.removeEventListener('keydown', onKey, true); document.body.classList.remove('has-dialog'); }
      if (back && back.isConnected) back.focus({ preventScroll: true });
    };
  }, [open, ref]);
}

/** หน้าต่างมาตรฐานของแอป (มือถือเลื่อนขึ้นจากล่าง จอใหญ่อยู่กลางจอ) */
export function Modal({ label, close, children, className = '', wide }: { label: string; close: () => void; children: ReactNode; className?: string; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, close);
  return createPortal(
    <div className="modal" data-print="hide" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} tabIndex={-1} className={'card ' + (wide ? 'wide ' : '') + className} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>, document.body);
}

/** ฉากหลังของหน้าต่างใหญ่ใน View (ทะเบียน ADR / ข้อมูลอ้างอิง) — แทน div เดิมโดย tools/theme-view.mjs */
export function Overlay({ label, close, children }: { label: string; close: () => void; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, close);
  return <div className="overlay" data-print="hide" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}>{children}</div>;
}
