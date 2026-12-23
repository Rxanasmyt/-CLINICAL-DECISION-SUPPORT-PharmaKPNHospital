// แถบเหนือผลคำนวณ: เตือนเมื่อยังเป็นค่าตัวอย่าง · คัดลอกสรุปไปวางใน HOSxp · เริ่มผู้ป่วยรายใหม่
import { Icon } from './Icon';
import { toast } from './feedback';

export async function copyText(text: string): Promise<boolean> {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch { /* ใช้วิธีสำรอง */ }
  const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = true; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove(); return ok;
}

export function ResultBar({ r }: { r: { sample?: string; confirm?: () => void; text: string; reset?: () => void } }) {
  if (!r) return null;
  const copy = async () => { const ok = await copyText(r.text); toast(ok ? 'คัดลอกสรุปแล้ว วางใน HOSxp ได้เลย' : 'เบราว์เซอร์ไม่อนุญาตให้คัดลอก', { key: 'copy', tone: ok ? 'ok' : 'bad' }); };
  if (r.sample) return (
    <div className="rbar sample" data-print="hide" role="note"><span><b>ผลจากค่าตัวอย่าง</b> {r.sample} กรอกค่าของผู้ป่วยก่อนนำไปใช้</span>
      <button type="button" onClick={r.reset}>ล้างแล้วกรอกใหม่</button><button type="button" className="ghost" onClick={r.confirm}>เป็นค่าจริง</button></div>);
  if (!r.text && !r.reset) return null;
  return (
    <div className="rbar" data-print="hide">
      {r.reset && <button type="button" className="ghost" onClick={r.reset}>ผู้ป่วยรายใหม่</button>}
      <button type="button" onClick={copy} disabled={!r.text}><Icon n="copy" size={17} />คัดลอกสรุป</button>
    </div>);
}
