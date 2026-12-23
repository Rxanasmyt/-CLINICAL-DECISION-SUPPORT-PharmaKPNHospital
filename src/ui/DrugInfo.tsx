// ข้อมูลยาในบัญชียา รพ. และตรวจอันตรกิริยา (DI) — เนื้อหาทางคลินิกคัดจากฉลากยา FDA (ภาษาอังกฤษต้นฉบับ) พร้อมที่มา
import { useEffect, useMemo, useState } from 'react';
import { CLASS_TH, ROUTE_TH, SECTION_TH, dailyMedUrl, effectiveTh, loadIndex, loadMonograph, loadShard, loadThai, rankLabels, type DrugIndex, type DrugItem, type Monograph, type ThaiSections } from '../drugdata/load';
import { emphasize, toLines } from '../drugdata/format';
import { SEV_LABEL, checkPairs, type PairResult, type Shard } from '../drugdata/di';
import { GUIDELINES } from '../guidelines/registry';
import { drugHits } from '../guidelines/drugs';
import * as router from './router';
import { Icon } from './Icon';

const NOTE = 'ข้อมูลคัดจากฉลากยาที่ FDA สหรัฐฯ อนุมัติ (ภาษาอังกฤษต้นฉบับ ไม่ได้ปรับตามบริบทไทย) — ใช้ประกอบการตัดสินใจ ไม่ใช้แทนดุลยพินิจทางวิชาชีพ และยังไม่ได้ทบทวนโดยเภสัชกร';
const STATUS_TH: Record<string, string> = { mapped: 'มีข้อมูลฉลาก', manual: 'มีข้อมูลฉลาก', nonlabel: 'ไม่มีฉลากรายสารออกฤทธิ์', herbal: 'สมุนไพร/ชื่อไทย', unmapped: 'ยังจับคู่สารออกฤทธิ์ไม่ได้' };

function useIndex() {
  const [idx, setIdx] = useState<DrugIndex | null>(null); const [err, setErr] = useState('');
  useEffect(() => { let on = true; loadIndex().then((d) => on && setIdx(d)).catch((e) => on && setErr(String(e.message || e))); return () => { on = false; }; }, []);
  return { idx, err };
}
const norm = (s: string) => s.toLowerCase();
const hasData = (it: DrugItem) => it.ingredients.some((i) => i.hasLabel);

type Flt = 'all' | 'data' | 'had' | 'off';
const FILTERS: [Flt, string][] = [['all', 'ทั้งหมด'], ['data', 'มีข้อมูลฉลาก'], ['had', 'ยาความเสี่ยงสูง (HAD)'], ['off', 'นอกบัญชี · ยาเดิมจาก refer']];
function Search({ idx, onPick, placeholder }: { idx: DrugIndex; onPick: (it: DrugItem) => void; placeholder: string }) {
  const [q, setQ] = useState(''); const [flt, setFlt] = useState<Flt>('all'); const [max, setMax] = useState(40);
  const res = useMemo(() => {
    const t = norm(q.trim());
    return idx.items.filter((it) => (flt === 'all' || (flt === 'data' && hasData(it)) || (flt === 'had' && it.had) || (flt === 'off' && it.notInFormulary)) && (!t || norm(it.name).includes(t) || it.ingredients.some((i) => i.name.includes(t))));
  }, [idx, q, flt]);
  return (
    <div className="dsearch">
      <input type="search" className="clsearch" value={q} placeholder={placeholder} onChange={(e) => { setQ(e.target.value); setMax(40); }} autoComplete="off" aria-label="ค้นหายา" />
      <div className="dflt" role="tablist" aria-label="กรองรายการ">{FILTERS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={flt === k} className={flt === k ? 'on' : ''} onClick={() => { setFlt(k); setMax(40); }}>{l}</button>)}</div>
      <p className="muted dcount">พบ {res.length} จาก {idx.items.length} รายการ</p>
      <ul className="dlist">{res.slice(0, max).map((it) => (
        <li key={it.no}><button type="button" className={it.had ? 'had' : ''} onClick={() => onPick(it)}>
          <b>{it.name}</b>
          {it.ingredients.length > 0 && <span className="dgen">{it.ingredients.map((i) => i.name).join(' + ')}</span>}
          <small>{it.form || '—'} · {it.unit || '—'}</small>
          <span className="dtags">{it.had && <em className="tg had">HAD</em>}{it.notInFormulary && <em className="tg off" title="ยานอกบัญชี รพ. ที่ยังต้องสั่งต่อเมื่อผู้ป่วยได้รับมาจากโรงพยาบาลอื่น (refer)">นอกบัญชี · ยาเดิมจาก refer</em>}<em className={'tg ' + (hasData(it) ? 'ok' : 'no')}>{hasData(it) ? 'มีข้อมูลฉลาก' : STATUS_TH[it.status] || '—'}</em></span>
        </button></li>))}</ul>
      {res.length === 0 && <p className="dok">ไม่พบรายการ ลองค้นด้วยชื่อสามัญภาษาอังกฤษ หรือเลือก "ทั้งหมด"</p>}
      {res.length > max && <button type="button" className="glbtn" onClick={() => setMax(max + 60)}>แสดงเพิ่ม</button>}
    </div>);
}

/** แสดงข้อความฉลากแบบแบ่งประโยค/หัวข้อย่อย เน้นตัวเลขขนาดยา และพับเมื่อยาว */
function Rich({ text, limit = 14, raw = true }: { text: string; limit?: number; raw?: boolean }) {
  const lines = useMemo(() => toLines(text), [text]); const [all, setAll] = useState(false); const [showRaw, setShowRaw] = useState(false);
  const shown = all ? lines : lines.slice(0, limit);
  const body = (t: string) => emphasize(t).map((p, i) => p.strong ? <b key={i} className="dnum">{p.t}</b> : <span key={i}>{p.t}</span>);
  return (
    <div className="drich">
      {shown.map((l, i) => l.kind === 'b' ? <p key={i} className="dbul">• {body(l.text)}</p> : <p key={i} className={l.num ? 'dsub' : undefined}>{l.num && <b className="dsn">{l.num}</b>}{body(l.text)}</p>)}
      {lines.length > limit && <button type="button" className="glbtn" onClick={() => setAll(!all)}>{all ? 'ย่อ' : `แสดงทั้งหมด (${lines.length - limit} บรรทัดที่เหลือ)`}</button>}
      {raw && <p className="muted draw">จัดบรรทัดเพื่อให้อ่านง่าย (ตัดเลขอ้างอิงภายในและประโยคซ้ำจากส่วนสรุปของฉลาก) <button type="button" className="glbtn" onClick={() => setShowRaw(!showRaw)}>{showRaw ? 'ซ่อนข้อความดิบ' : 'ดูข้อความดิบตามฉลาก'}</button></p>}
      {showRaw && <pre className="drawtxt">{text}</pre>}
    </div>);
}

const SEC_KIND: Record<string, string> = { boxed_warning: 'danger', contraindications: 'danger', indications_and_usage: 'info', dosage_and_administration: 'dose', warnings_and_cautions: 'warn', warnings: 'warn', adverse_reactions: 'ae', drug_interactions: 'ddi', use_in_specific_populations: 'pop', pregnancy: 'pop', lactation: 'pop', pediatric_use: 'pop', geriatric_use: 'pop', renal_impairment: 'pop', hepatic_impairment: 'pop', overdosage: 'ovd', mechanism_of_action: 'gen' };

/** หัวข้อหนึ่งของฉลาก: ถ้ามีคำแปลไทยแสดงไทยก่อนพร้อมปุ่มดูต้นฉบับ */
function Sec({ id, th, sec, thai, open }: { id: string; th: string; sec: { t: string; trunc?: boolean }; thai?: string; open: boolean }) {
  const [en, setEn] = useState(!thai);
  return (
    <details className={'dsec sc-' + (SEC_KIND[id] || 'gen')} id={'dsec-' + id} open={open}><summary><span className="dsdot" />{th}{thai && <em className="tg ok">แปลไทยแล้ว</em>}</summary>
      {thai && <><Rich text={thai} raw={false} /><p className="muted dtrn">คำแปลโดยระบบ (AI) จากฉลากต้นฉบับ ตัดประโยคซ้ำจากส่วนสรุป ยังไม่ได้ตรวจโดยเภสัชกร — ชื่อยา ตัวเลข และขนาดยาให้ยืนยันกับข้อความต้นฉบับ <button type="button" className="glbtn" onClick={() => setEn(!en)}>{en ? 'ซ่อนต้นฉบับ' : 'ดูต้นฉบับ English'}</button></p></>}
      {en && <Rich text={sec.t} />}
      {sec.trunc && <p className="muted">ข้อความยาว ตัดทอนไว้ — ดูฉบับเต็มที่ DailyMed</p>}
    </details>);
}

function Monograph_({ slug, route, product }: { slug: string; route: string; product: string }) {
  const [m, setM] = useState<Monograph | null>(null); const [err, setErr] = useState(''); const [thai, setThai] = useState<ThaiSections | null>(null); const [li, setLi] = useState(0);
  useEffect(() => { let on = true; setM(null); setErr(''); setThai(null); setLi(0); loadMonograph(slug).then((d) => on && setM(d)).catch((e) => on && setErr(String(e.message || e))); loadThai(slug).then((d) => on && setThai(d)).catch(() => {}); return () => { on = false; }; }, [slug]);
  if (err) return <p className="warnbox" role="alert">โหลดข้อมูลไม่สำเร็จ ({err}) — ต้องเชื่อมต่ออินเทอร์เน็ตครั้งแรก</p>;
  if (!m) return <p className="muted">กำลังโหลด…</p>;
  const cands = m.labels.filter((l) => l.route === route); const pool = rankLabels(cands.length ? cands : m.labels, product);
  const label = pool[Math.min(li, pool.length - 1)];
  if (!label) return <p className="warnbox">ไม่พบฉลากยาของ {m.ingredient} ในฐานข้อมูล FDA — ต้องใช้แหล่งข้อมูลอื่น</p>;
  const seen = new Set<string>(); const secs = SECTION_TH.filter(([k, th]) => { if (!label.sections[k] || seen.has(th)) return false; seen.add(th); return true; });
  const jump = (id: string) => { const el = document.getElementById('dsec-' + id) as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
  return (
    <div className="dmono">
      <div className="dwarn" role="note"><b>ตรวจให้ตรงกับยาในบัญชี:</b> ข้อมูลด้านล่างมาจากฉลากของสหรัฐฯ ({label.brands.join(', ') || m.ingredient}) ซึ่งอาจเป็นคนละรูปแบบ ความแรง หรือข้อบ่งใช้กับ "{product}" ในบัญชี — อ่านข้อบ่งใช้และความแรงก่อนใช้ข้อมูลทุกครั้ง</div>
      {pool.length > 1 && <div className="dpick"><small>ฉลากที่ข้อบ่งใช้ต่างกัน ({pool.length} ฉบับ) — เลือกฉบับที่ตรงกับยาที่ใช้:</small>
        {pool.map((l, i) => <button key={l.setid} type="button" className={i === Math.min(li, pool.length - 1) ? 'on' : ''} onClick={() => setLi(i)}><b>{l.brands[0] || m.ingredient}</b><span>{(l.sections.indications_and_usage?.t || '').replace(/^\d*\s*INDICATIONS (AND|&) USAGE\s*/i, '').slice(0, 90)}…</span></button>)}</div>}
      <nav className="dtabs" aria-label="ไปยังหัวข้อ">{secs.map(([k, th]) => <button key={k} type="button" className={'dt sc-' + (SEC_KIND[k] || 'gen')} onClick={() => jump(k)}><span className="dsdot" />{th.replace(/\s*\(.*\)/, '')}</button>)}</nav>
      <p className="muted dsrc">{m.classes.length ? 'กลุ่มยา: ' + m.classes.slice(0, 4).join(' · ') + ' · ' : ''}ฉลาก{ROUTE_TH[label.route] ? ' ' + ROUTE_TH[label.route] : ''} · {label.manufacturer} · ปรับปรุงฉลาก {effectiveTh(label.effective)} · <a href={dailyMedUrl(label.setid)} target="_blank" rel="noopener noreferrer">เปิดฉลากเต็มที่ DailyMed</a></p>
      {secs.map(([k, th]) => <Sec key={k} id={k} th={th} sec={label.sections[k]} thai={thai?.labels[label.setid]?.[k]} open={k === 'boxed_warning' || k === 'contraindications' || k === 'indications_and_usage'} />)}
    </div>);
}

/** แนวทางในคลังของแอปที่มีข้อความเกี่ยวกับสารออกฤทธิ์นี้ (ค้นจากชื่อสารในเนื้อหาแนวทาง) */
const guidelinesFor = (name: string) => GUIDELINES.filter((g) => drugHits(g, [name.split(',')[0]]).length > 0);

function Detail({ it, onBack }: { it: DrugItem; onBack: () => void }) {
  const [pick, setPick] = useState(it.ingredients.find((i) => i.hasLabel)?.slug || it.ingredients[0]?.slug || '');
  return (
    <div className="ddetail">
      <button type="button" className="glback" onClick={onBack}>← รายการยา</button>
      <header className={'dhead' + (it.had ? ' had' : '')}>
        <h3>{it.name}</h3>
        <div className="dtags">{it.had && <em className="tg had">ยาความเสี่ยงสูง (HAD)</em>}{it.notInFormulary && <em className="tg off" title="ยานอกบัญชี รพ. ที่ยังต้องสั่งต่อเมื่อผู้ป่วยได้รับมาจากโรงพยาบาลอื่น (refer)">นอกบัญชี · ยาเดิมจาก refer</em>}<em className="tg no">{ROUTE_TH[it.route] || it.route}</em><em className="tg no">{it.form || '—'} · {it.unit || '—'}</em></div>
      </header>
      {it.ingredients.length === 0 && <p className="warnbox">{it.why || 'ยังไม่มีข้อมูล'}</p>}
      {it.ingredients.length > 0 && <div className="gldchips">{it.ingredients.map((i) => <button key={i.slug} type="button" className={pick === i.slug ? 'on' : ''} onClick={() => setPick(i.slug)}>{i.name}{i.hasLabel ? '' : ' (ไม่มีฉลาก)'}</button>)}</div>}
      {pick && (() => { const nm = it.ingredients.find((i) => i.slug === pick)?.name || ''; const gl = guidelinesFor(nm); return gl.length > 0 ? <p className="dgl">มีเนื้อหาเกี่ยวกับยานี้ในแนวทาง: {gl.map((g) => <button key={g.id} type="button" onClick={() => router.go('gl/g/' + g.id)}>{g.title}</button>)}</p> : <p className="muted">ยังไม่มีแนวทางรายโรคในแอปที่กล่าวถึงยานี้</p>; })()}
      {pick && <Monograph_ slug={pick} route={it.route} product={it.name} />}
      <p className="muted dnote">{NOTE}</p>
    </div>);
}

export function DrugList({ no }: { no: number | null }) {
  const { idx, err } = useIndex(); const it = no == null ? undefined : idx?.items.find((x) => x.no === no);
  if (err) return <p className="warnbox" role="alert">โหลดบัญชียาไม่สำเร็จ ({err}) — ต้องเชื่อมต่ออินเทอร์เน็ตอย่างน้อยหนึ่งครั้ง</p>;
  if (!idx) return <p className="muted">กำลังโหลดบัญชียา…</p>;
  // รายการยังอยู่ (ซ่อนไว้) ระหว่างดูรายละเอียด: กลับมาแล้วคำค้น ตัวกรอง และตำแหน่งเดิมไม่หาย
  return <>{it && <Detail key={it.no} it={it} onBack={() => router.go('gl/drug')} />}<div hidden={!!it}><p className="muted">{idx.items.length} รายการจากบัญชียา รพ. · {NOTE}</p><Search idx={idx} onPick={(x) => router.go('gl/drug/' + x.no)} placeholder="ค้นชื่อยา/สารออกฤทธิ์ เช่น warfarin, amlodipine" /></div></>;
}

let keepSel: DrugItem[] = [];          // ยาที่เลือกไว้ยังอยู่เมื่อสลับไปดูข้อมูลยาแล้วกลับมา (ล้างเมื่อปิดแอป)
export function DiChecker() {
  const { idx, err } = useIndex(); const [sel, setSel0] = useState<DrugItem[]>(keepSel); const setSel = (x: DrugItem[]) => { keepSel = x; setSel0(x); }; const [shards, setShards] = useState<Record<string, Shard | undefined>>({}); const [busy, setBusy] = useState(false); const [serr, setSerr] = useState('');
  const ings = useMemo(() => Array.from(new Set(sel.flatMap((s) => s.ingredients.map((i) => i.name)))), [sel]);
  const slugOf = (n: string) => sel.flatMap((s) => s.ingredients).find((i) => i.name === n)?.slug || '';
  useEffect(() => {
    let on = true; const need = ings.filter((n) => !(n in shards));
    if (!need.length) return; setBusy(true); setSerr('');
    Promise.all(need.map((n) => loadShard(slugOf(n)).then((d) => [n, d] as const).catch(() => [n, undefined] as const)))
      .then((rs) => { if (!on) return; if (rs.some(([, d]) => !d)) setSerr('โหลดข้อมูล DI ของบางรายการไม่สำเร็จ (ไม่มีฉลากหรือออฟไลน์)'); setShards((s) => ({ ...s, ...Object.fromEntries(rs) })); setBusy(false); });
    return () => { on = false; };
  }, [ings]); // eslint-disable-line react-hooks/exhaustive-deps
  const res: PairResult[] = useMemo(() => (idx ? checkPairs(ings, shards, idx.membership, (k) => CLASS_TH[k] || k) : []), [ings, shards, idx]);
  if (err) return <p className="warnbox" role="alert">โหลดบัญชียาไม่สำเร็จ ({err})</p>;
  if (!idx) return <p className="muted">กำลังโหลด…</p>;
  const noLabel = sel.filter((s) => !hasData(s));
  return (
    <div className="ddi">
      <p className="muted">เลือกยาที่ผู้ป่วยใช้ร่วมกัน (จากบัญชียา รพ.) ระบบแสดงข้อความอันตรกิริยาและวิธีจัดการ <b>ตามถ้อยคำในฉลากยา FDA</b> ของแต่ละตัว · {NOTE}</p>
      <div className="gldchips">{sel.map((s) => <button key={s.no} type="button" className="on" onClick={() => setSel(sel.filter((x) => x.no !== s.no))} title="เอาออก" aria-label={'เอา ' + s.name + ' ออก'}>{s.name.length > 34 ? s.name.slice(0, 33) + '…' : s.name}<Icon n="close" size={13} /></button>)}{sel.length > 1 && <button type="button" className="dclr" onClick={() => setSel([])}>ล้างทั้งหมด</button>}</div>
      <Search idx={idx} onPick={(it) => !sel.some((s) => s.no === it.no) && setSel([...sel, it])} placeholder="ค้นยาแล้วแตะเพื่อเพิ่ม" />
      {sel.length >= 2 && <section className="dres">
        <h3>ผลการตรวจ {busy ? '(กำลังโหลด…)' : ''}</h3>
        {serr && <p className="warnbox" role="alert">{serr}</p>}
        {noLabel.length > 0 && <p className="warnbox" role="alert">ไม่มีข้อมูลฉลากสำหรับ: {noLabel.map((s) => s.name).join(', ')} — ผลด้านล่างไม่ครอบคลุมยาเหล่านี้ ต้องตรวจจากแหล่งอื่น</p>}
        {!busy && res.length === 0 && <p className="dok">ไม่พบข้อความที่กล่าวถึงอันตรกิริยาระหว่างยาที่เลือกในหัวข้อที่ตรวจ <b>ซึ่งไม่ได้หมายความว่าไม่มีอันตรกิริยา</b> — ฉลากอาจไม่ได้กล่าวถึง หรือกล่าวถึงเป็นกลุ่มยาที่ระบบจับไม่ได้ ควรตรวจกับฐานข้อมูล DI มาตรฐาน</p>}
        {res.map((r) => (
          <article key={r.a + '|' + r.b} className={'dpair sv-' + r.sev}>
            <h4>{r.a} + {r.b}<span className={'dsev sv-' + r.sev}>{SEV_LABEL[r.sev]}</span></h4>
            {r.sides.map((sd, i) => sd.hits.map((h, k) => (
              <blockquote key={i + '-' + k}><small>จากฉลากของ <b>{sd.from}</b>{sd.via !== sd.about ? ` (กล่าวถึงเป็น ${sd.via})` : ''} · {h.sec.replace(/_/g, ' ')} · <a href={dailyMedUrl(h.setid)} target="_blank" rel="noopener noreferrer">ฉลาก</a></small><p>{h.t}</p></blockquote>)))}
          </article>))}
        <p className="muted">ระดับความรุนแรงจัดอัตโนมัติจากถ้อยคำในประโยคของฉลาก ไม่ใช่ระดับจากฐานข้อมูล DI — ผู้ใช้ต้องอ่านข้อความต้นฉบับและตัดสินใจร่วมกับเภสัชกร</p>
      </section>}
    </div>);
}
