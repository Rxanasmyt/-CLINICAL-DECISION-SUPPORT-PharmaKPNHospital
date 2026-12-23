// ข้อความแจ้งสั้น (toast) พร้อมปุ่ม "เลิกทำ" และกล่องถามก่อนทำ — ใช้แทน window.alert/confirm ให้หน้าตาและภาษาเดียวกันทั้งแอป
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from './dialog';

export interface ToastOpts { action?: { label: string; run: () => void }; tone?: 'ok' | 'warn' | 'bad'; ms?: number; key?: string }
interface ToastRow extends ToastOpts { id: number; text: string }
export interface AskOption { id: string; label: string; hint?: string; tone?: 'pri' | 'danger' }
export interface AskSpec { title: string; body?: string; options: AskOption[]; cancel?: string }
interface AskRow extends AskSpec { done: (id: string | null) => void }

let seq = 0;
let rows: ToastRow[] = [];
let asking: AskRow | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function toast(text: string, opts: ToastOpts = {}) {
  const row: ToastRow = { ...opts, id: ++seq, text };
  rows = [...rows.filter((r) => !opts.key || r.key !== opts.key), row].slice(-3);
  emit();
  return row.id;
}
export function dismissToast(id: number) { rows = rows.filter((r) => r.id !== id); emit(); }

/** ถามผู้ใช้ คืน id ของตัวเลือก หรือ null เมื่อยกเลิก/กด Esc */
export function ask(spec: AskSpec): Promise<string | null> {
  asking?.done(null);
  return new Promise((resolve) => { asking = { ...spec, done: (id) => { asking = null; emit(); resolve(id); } }; emit(); });
}
export const confirmDanger = (title: string, body: string, label: string) => ask({ title, body, options: [{ id: 'yes', label, tone: 'danger' }] }).then((r) => r === 'yes');

function Toast({ r }: { r: ToastRow }) {
  const [hold, setHold] = useState(false);
  useEffect(() => { if (hold || r.ms === 0) return; const t = setTimeout(() => dismissToast(r.id), r.ms ?? (r.action ? 7000 : 2600)); return () => clearTimeout(t); }, [hold, r]);
  return (
    <div className={'toast t-' + (r.tone || 'ok')} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <span>{r.text}</span>
      {r.action && <button type="button" onClick={() => { dismissToast(r.id); r.action!.run(); }}>{r.action.label}</button>}
      <button type="button" className="tx" aria-label="ปิดข้อความ" onClick={() => dismissToast(r.id)}>×</button>
    </div>);
}

function AskBox({ a }: { a: AskRow }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, () => a.done(null));
  return createPortal(
    <div className="modal ask" data-print="hide" onMouseDown={(e) => { if (e.target === e.currentTarget) a.done(null); }}>
      <div ref={ref} tabIndex={-1} className="card" role="alertdialog" aria-modal="true" aria-label={a.title}>
        <h2>{a.title}</h2>
        {a.body && <p>{a.body}</p>}
        <div className="askopts">
          {a.options.map((o) => <button key={o.id} type="button" className={o.tone || ''} onClick={() => a.done(o.id)}><b>{o.label}</b>{o.hint && <small>{o.hint}</small>}</button>)}
          <button type="button" className="ghost" data-autofocus onClick={() => a.done(null)}>{a.cancel || 'ยกเลิก'}</button>
        </div>
      </div>
    </div>, document.body);
}

export function FeedbackHost() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); f(); return () => { subs.delete(f); }; }, []);
  return (<>
    <div className="toasts" data-print="hide" role="status" aria-live="polite">{rows.map((r) => <Toast key={r.id} r={r} />)}</div>
    {asking && <AskBox key={asking.title} a={asking} />}
  </>);
}
