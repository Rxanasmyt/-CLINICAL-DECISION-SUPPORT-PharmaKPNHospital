import { useEffect, useMemo, useRef, useState } from 'react';
import { buildDashboard, type AdrSum, type Period, type Slice } from './dashboardData';
import { TRIGGERS } from '../data/adr';
import { T } from './palette';

/** แดชบอร์ด ADR ในแอป — อ่านจากสรุปเคสที่บันทึกไว้ในเครื่องนี้ (ไม่ส่งข้อมูลออกนอกแอป) */

const PERIODS: [Period, string][] = [[3, '3 เดือน'], [6, '6 เดือน'], [12, '12 เดือน'], [0, 'ทั้งหมด']];
const trName = (id: string) => (TRIGGERS.find((t) => t.id === id) || { t: id }).t;
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** ตัวเลขนับขึ้นเมื่อโหลด/เปลี่ยนค่า (ปิดเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว) */
function useCount(target: number, ms = 650) {
  const [v, setV] = useState(reduced() ? target : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setV(target); return; }
    const a = from.current, t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (target - a) * e));
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Num({ n, suffix = '' }: { n: number; suffix?: string }) { const v = useCount(n); return <>{v}{suffix}</>; }

function Delta({ cur, prev }: { cur: number; prev: number | null }) {
  if (prev === null) return null;
  const d = cur - prev;
  const cls = d === 0 ? 'flat' : 'chg';
  return <span className={'dsh-delta ' + cls} title="เทียบกับช่วงก่อนหน้าที่ยาวเท่ากัน">{d === 0 ? 'เท่าเดิม' : (d > 0 ? '▲ +' : '▼ ') + d} <i>vs {prev}</i></span>;
}

function Kpi({ i, label, value, suffix, sub, tone, children }: { i: number; label: string; value: number | null; suffix?: string; sub: string; tone: string; children?: React.ReactNode }) {
  return (
    <div className="dsh-card dsh-kpi" style={{ ['--i' as any]: i, ['--tone' as any]: T(tone, 'l') }}>
      <span className="dsh-kpi-l">{label}</span>
      <b className="dsh-kpi-v">{value === null ? '—' : <Num n={value} suffix={suffix} />}</b>
      <span className="dsh-kpi-s">{sub}</span>
      {children}
    </div>
  );
}

function Bars({ rows, ready, empty, max }: { rows: Slice[]; ready: boolean; empty: string; max?: number }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length || rows.every((r) => r.n === 0)) return <p className="dsh-empty">{empty}</p>;
  return (
    <ul className="dsh-bars">
      {rows.map((r, k) => (
        <li key={r.label} style={{ ['--tone' as any]: T(r.tone, 'l'), ['--k' as any]: k }}>
          <span className="dsh-bl">{r.label}</span>
          <span className="dsh-bt"><span className="dsh-bf" style={{ width: ready ? (r.n / m) * 100 + '%' : '0%' }} /></span>
          <b className="dsh-bn">{r.n}</b>
        </li>
      ))}
    </ul>
  );
}

function Donut({ slices, ready, centre, sub, label }: { slices: Slice[]; ready: boolean; centre: string; sub: string; label: string }) {
  const total = slices.reduce((a, s) => a + s.n, 0);
  const R = 52, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="dsh-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={label}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--dsh-line)" strokeWidth="16" />
        {total > 0 && slices.filter((s) => s.n > 0).map((s) => {
          const len = (s.n / total) * C, o = off; off += len;
          return <circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={T(s.tone, 'l')} strokeWidth="16" strokeLinecap="butt"
            strokeDasharray={(ready ? Math.max(0, len - 1.5) : 0) + ' ' + C} strokeDashoffset={-o} transform="rotate(-90 70 70)" style={{ transition: 'stroke-dasharray .9s cubic-bezier(.2,.8,.2,1)' }} />;
        })}
        <text x="70" y="68" textAnchor="middle" className="dsh-dc">{centre}</text>
        <text x="70" y="86" textAnchor="middle" className="dsh-ds">{sub}</text>
      </svg>
      <ul className="dsh-legend">
        {slices.map((s) => <li key={s.label}><i style={{ background: T(s.tone, 'l') }} />{s.label}<b>{s.n}</b></li>)}
      </ul>
    </div>
  );
}

function Ring({ pct, tone, label, sub, ready }: { pct: number | null; tone: string; label: string; sub: string; ready: boolean }) {
  const R = 30, C = 2 * Math.PI * R;
  return (
    <div className="dsh-ring">
      <svg viewBox="0 0 80 80" role="img" aria-label={label + ' ' + (pct === null ? 'ยังไม่มีข้อมูล' : pct + '%')}>
        <circle cx="40" cy="40" r={R} fill="none" stroke="var(--dsh-line)" strokeWidth="9" />
        <circle cx="40" cy="40" r={R} fill="none" stroke={T(tone, 'l')} strokeWidth="9" strokeLinecap="round" transform="rotate(-90 40 40)"
          strokeDasharray={C} strokeDashoffset={ready && pct !== null ? C * (1 - pct / 100) : C} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }} />
        <text x="40" y="45" textAnchor="middle" className="dsh-rt">{pct === null ? '—' : pct + '%'}</text>
      </svg>
      <div><b>{label}</b><span>{sub}</span></div>
    </div>
  );
}

export function AdrDashboard({ sums, onOpenCases }: { sums: AdrSum[]; onOpenCases?: () => void }) {
  const [period, setPeriod] = useState<Period>(6);
  const [ready, setReady] = useState(reduced());
  const d = useMemo(() => buildDashboard(sums, period, new Date(), trName), [sums, period]);
  useEffect(() => { setReady(false); const t = setTimeout(() => setReady(true), 60); return () => clearTimeout(t); }, [period, sums.length]);
  const winTxt = period ? period + ' เดือนล่าสุด' : 'ทั้งหมด';
  const empty = d.n === 0;

  return (
    <div className="dsh" data-ready={ready ? '1' : '0'}>
      <section className="dsh-hero" aria-live="polite">
        <div className="dsh-hero-t">
          <span className="dsh-eyebrow">ทะเบียน ADR · {winTxt}</span>
          <h3>แดชบอร์ดความปลอดภัยด้านยา</h3>
          <p>{d.headline}</p>
        </div>
        <div className="dsh-seg" role="group" aria-label="ช่วงเวลา">
          {PERIODS.map(([p, l]) => <button key={p} type="button" className={p === period ? 'on' : ''} aria-pressed={p === period} onClick={() => setPeriod(p)}>{l}</button>)}
        </div>
      </section>

      {sums.length === 0 && (
        <div className="dsh-card dsh-zero">
          <b>ยังไม่มีเคสที่บันทึก</b>
          <p>เมื่อบันทึกเคสประเมินแพ้ยา แดชบอร์ดจะแสดงจำนวน ความรุนแรง ความป้องกันได้ และงานค้างให้อัตโนมัติ ข้อมูลอยู่ในเครื่องนี้เท่านั้น</p>
        </div>
      )}
      {sums.length > 0 && empty && (
        <div className="dsh-card dsh-zero"><b>ไม่มีเคสใน {winTxt}</b><p>ลองเลือกช่วงเวลาที่ยาวขึ้น</p></div>
      )}

      {!empty && (
        <>
          <section className="dsh-kpis" aria-label="ตัวชี้วัดหลัก">
            <Kpi i={0} label="เคส ADR" value={d.n} sub={winTxt} tone="#0F5D57"><Delta cur={d.n} prev={d.prevN} /></Kpi>
            <Kpi i={1} label="ADR รุนแรง" value={d.severe} sub={d.n ? Math.round((d.severe / d.n) * 100) + '% ของเคส' : ''} tone={d.severe ? '#B3261E' : '#2E7D5B'} />
            <Kpi i={2} label="แพ้ยาซ้ำ" value={d.repeat} sub="เป้าหมาย 0 ราย" tone={d.repeat ? '#B3261E' : '#2E7D5B'} />
            <Kpi i={3} label="ป้องกันได้" value={d.preventablePct} suffix="%" sub={d.prevAssessed ? d.preventable + ' จาก ' + d.prevAssessed + ' ที่ประเมินแล้ว' : 'ยังไม่มีเคสที่ประเมิน'} tone="#A66A00" />
          </section>

          <section className="dsh-grid">
            <div className="dsh-card dsh-wide" style={{ ['--i' as any]: 4 }}>
              <header><h4>แนวโน้มรายเดือน</h4><span>เคสทั้งหมด และส่วนที่รุนแรง</span></header>
              <div className="dsh-cols" role="img" aria-label={'จำนวนเคสรายเดือน ' + d.months.map((m) => m.label + ' ' + m.n).join(', ')}>
                {d.months.map((m, k) => (
                  <div key={m.key} className="dsh-col" style={{ ['--k' as any]: k }}>
                    <b>{m.n || ''}</b>
                    <span className="dsh-colbar" style={{ height: ready ? (m.n / d.peak) * 100 + '%' : '0%', minHeight: m.n ? 6 : 2, opacity: m.n ? 1 : 0.35 }}>
                      {m.severe > 0 && <span className="dsh-colsev" style={{ height: (m.severe / m.n) * 100 + '%' }} />}
                    </span>
                    <i>{m.label}</i>
                  </div>
                ))}
              </div>
              <p className="dsh-key"><i style={{ background: 'var(--brand-line)' }} />ทั้งหมด <i style={{ background: 'var(--bad-line)' }} />รุนแรง</p>
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 5 }}>
              <header><h4>ความป้องกันได้ (Schumock)</h4><span>สัดส่วนจากเคสทั้งหมดในช่วงนี้</span></header>
              <Donut slices={d.preventability} ready={ready} centre={d.preventablePct === null ? '—' : d.preventablePct + '%'} sub="ป้องกันได้" label={'ความป้องกันได้ ' + d.preventability.map((s) => s.label + ' ' + s.n).join(', ')} />
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 6 }}>
              <header><h4>ติดตามงานให้ครบ</h4><span>เทียบกับเป้าหมายตามมาตรฐาน</span></header>
              <div className="dsh-rings">
                <Ring ready={ready} pct={d.hpvcPct} tone="#0F5D57" label="ส่ง อย./HPVC" sub={d.hpvcSent + ' ส่งแล้ว · ' + d.hpvcPending + ' รอส่ง'} />
                <Ring ready={ready} pct={d.rcaPct} tone="#7A5AA8" label="ทำ RCA ครบ" sub={d.rcaDone + ' จาก ' + d.rcaEligible + ' เคสที่ป้องกันได้'} />
                <Ring ready={ready} pct={d.medErrYes + d.medErrNo ? Math.round((d.medErrYes / (d.medErrYes + d.medErrNo)) * 100) : null} tone="#A66A00" label="เข้าระบบ med error" sub={d.medErrYes + ' เข้าแล้ว · ' + d.medErrNo + ' ยังไม่เข้า'} />
              </div>
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 7 }}>
              <header><h4>ยาที่สงสัยบ่อย</h4><span>นับจากยาที่เลือกเป็นผู้ต้องสงสัย</span></header>
              <Bars rows={d.topDrugs} ready={ready} empty="ยังไม่มีข้อมูลยา" />
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 8 }}>
              <header><h4>Trigger ที่พบ</h4><span>ตัวช่วยตรวจจับ ADR</span></header>
              <Bars rows={d.triggers} ready={ready} empty="ยังไม่มีเคสที่เลือก trigger" />
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 9 }}>
              <header><h4>ความน่าจะเป็น (Naranjo)</h4><span>คะแนนรวมของเคส</span></header>
              <Bars rows={d.naranjo} ready={ready} empty="ยังไม่มีข้อมูล" max={Math.max(1, d.n)} />
            </div>

            <div className="dsh-card" style={{ ['--i' as any]: 10 }}>
              <header><h4>WHO-UMC</h4><span>ระดับความสัมพันธ์เชิงสาเหตุ</span></header>
              <Bars rows={d.who} ready={ready} empty="ยังไม่มีข้อมูล" max={Math.max(1, d.n)} />
            </div>

            <div className="dsh-card dsh-wide dsh-alerts" style={{ ['--i' as any]: 11 }}>
              <header><h4>สิ่งที่ควรติดตาม</h4><span>งานค้างและตัวชี้วัดที่ผู้ตรวจมักขอดู</span></header>
              <ul>
                {d.alerts.map((a) => (
                  <li key={a.title} className={'t-' + a.tone}>
                    <b className="n">{a.n || '✓'}</b>
                    <div><strong>{a.title}</strong><span>{a.detail}</span></div>
                  </li>
                ))}
              </ul>
              {onOpenCases && <button type="button" className="dsh-link" onClick={onOpenCases}>เปิดรายการเคส →</button>}
            </div>
          </section>
        </>
      )}
      <p className="dsh-foot">ตัวเลขคำนวณจากเคสที่บันทึกในเครื่องนี้ ณ ตอนนี้ · เคสเก่าที่ยังไม่มีสรุปจะไม่ถูกนับ</p>
    </div>
  );
}
