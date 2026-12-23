// การแสดงผล: โหมดสี (สว่าง/มืด/ตามเครื่อง) และขนาดตัวอักษร — เก็บเฉพาะในเครื่องนี้ ค่าเริ่มต้นคือสว่างและขนาดปกติ
import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark' | 'auto';
export interface Display { theme: ThemeMode; size: 1 | 2 | 3 }
const KEY = 'pharmaKpn.display.v1';
export const SCALE = { 1: 1, 2: 1.12, 3: 1.25 } as const;

export function parseDisplay(raw: string | null): Display {
  try { const d = JSON.parse(raw || '{}') || {}; return { theme: ['light', 'dark', 'auto'].includes(d.theme) ? d.theme : 'light', size: [1, 2, 3].includes(d.size) ? d.size : 1 }; } catch { return { theme: 'light', size: 1 }; }
}
const read = () => { try { return parseDisplay(localStorage.getItem(KEY)); } catch { return parseDisplay(null); } };
let cur: Display = typeof window === 'undefined' ? parseDisplay(null) : read();
const subs = new Set<() => void>();
const sysDark = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
export const isDark = (d = cur) => d.theme === 'dark' || (d.theme === 'auto' && sysDark());

export function applyDisplay() {
  const el = document.documentElement, dark = isDark();
  if (dark) el.dataset.theme = 'dark'; else delete el.dataset.theme;
  el.style.setProperty('--zoom', String(SCALE[cur.size]));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0B1312' : '#0E3F3B');
}
export function setDisplay(p: Partial<Display>) {
  cur = { ...cur, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* โหมดส่วนตัว: ใช้ได้เฉพาะครั้งนี้ */ }
  const el = document.documentElement; el.classList.add('theme-fade'); setTimeout(() => el.classList.remove('theme-fade'), 320);
  applyDisplay(); subs.forEach((f) => f());
}
export function startDisplay() {
  applyDisplay();
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { applyDisplay(); subs.forEach((f) => f()); });
}
export const useDisplay = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => cur, () => cur);
