// แจ้งเมื่อมีเวอร์ชันใหม่: service worker อัปเดตเองอยู่แล้ว แต่หน้าที่เปิดค้างยังใช้โค้ดเดิมจนกว่าจะโหลดใหม่ — ให้ผู้ใช้เลือกจังหวะ (ฟอร์มที่กรอกค้างมีร่างอัตโนมัติ)
import { toast } from './feedback';

const EVERY = 60 * 60_000;
export function watchUpdates(nav: Navigator = navigator) {
  const sw = nav.serviceWorker;
  if (!sw) return;
  const had = !!sw.controller;          // เปิดครั้งแรก (ยังไม่มีตัวควบคุม) ไม่ใช่การอัปเดต
  let told = false;
  sw.addEventListener('controllerchange', () => {
    if (!had || told) return; told = true;
    toast('มีเวอร์ชันใหม่พร้อมใช้', { key: 'update', ms: 0, action: { label: 'โหลดใหม่', run: () => location.reload() } });
  });
  let last = Date.now();
  const check = () => { if (Date.now() - last < EVERY) return; last = Date.now(); void sw.getRegistration().then((r) => r?.update()).catch(() => { /* ออฟไลน์ */ }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  setInterval(check, EVERY / 4);
}
