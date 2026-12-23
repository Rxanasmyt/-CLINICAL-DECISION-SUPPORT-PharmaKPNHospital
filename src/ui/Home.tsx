// หน้าแรก: ค้นหาก่อน → งานค้าง → เครื่องมือตามกลุ่มงาน
import { HeroMark } from './Chrome';
import { TodoBoard } from './CaseList';
import { Icon } from './Icon';
import { openSearch } from './Search';
import { T } from './palette';

interface Tile { id: string; title: string; sub: string; ref: string; icon: string; tone: string; go: () => void }
const LOOK: Record<string, [icon: string, tone: string]> = {
  tb: ['lungs', 'teal'], warf: ['drop', 'copper'], ped: ['bottle', 'green'], calc: ['calc', 'blue'],
  adr: ['shield', 'violet'], reg: ['chart', 'teal'], std: ['check', 'amber'],
};

function Tiles({ title, note, items }: { title: string; note: string; items: Tile[] }) {
  return (
    <section className="hsec">
      <div className="hsec-h"><h2>{title}</h2><span>{note}</span></div>
      <div className="htiles">{items.map((c) => (
        <button key={c.id} type="button" className={'htile tone-' + c.tone} onClick={c.go}>
          <span className="htile-i"><Icon n={c.icon} size={22} /></span>
          <span className="htile-t"><b>{c.title}</b><span>{c.sub}</span><small>{c.ref}</small></span>
          <Icon n="arrow" size={18} className="htile-a" />
        </button>))}</div>
    </section>);
}

export function Home({ v }: { v: any }) {
  const wrap = (list: any[]): Tile[] => (list || []).map((c) => ({ id: c.id, title: c.title, sub: c.sub, ref: c.ref, go: c.go, icon: LOOK[c.id]?.[0] || 'list', tone: LOOK[c.id]?.[1] || 'teal' }));
  const info: Tile[] = [
    { id: 'gl', title: 'แนวทางการรักษา', sub: 'สรุปขนาดยา ข้อห้าม อันตรกิริยา และการติดตามรายโรค', ref: 'ค้นตามโรคหรือชื่อยา', icon: 'book', tone: 'teal', go: () => v.goPath('gl') },
    { id: 'drug', title: 'ข้อมูลยาในบัญชี', sub: 'ฉลากยารายตัว: คำเตือน ขนาดยา ไต ตับ ตั้งครรภ์ ให้นมบุตร', ref: 'ฉลากที่ FDA สหรัฐฯ อนุมัติ', icon: 'pill', tone: 'blue', go: () => v.goPath('gl/drug') },
    { id: 'di', title: 'ตรวจอันตรกิริยา', sub: 'เลือกยาที่ใช้ร่วมกันเพื่อดูข้อความอันตรกิริยาและการจัดการ', ref: 'คัดจากฉลากยา', icon: 'link', tone: 'violet', go: () => v.goPath('gl/di') },
  ];
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-l">
          <h1>{v.appName}</h1>
          <p>{v.clinicName}<br />{v.deptName} · {v.hospitalName}</p>
          <button type="button" className="hero-s" onClick={openSearch}><Icon n="search" size={20} /><span>ค้นหายา แนวทาง หรือเครื่องมือ</span></button>
        </div>
        <HeroMark />
        {v.homeHasStats && <dl className="hstats">{v.homeStats.map((k: any) => <div key={k.k}><dt>{k.k}</dt><dd style={{ color: T(k.fg, 'f') }}>{k.v}</dd></div>)}</dl>}
      </section>
      <TodoBoard todos={v.todos} openCases={v.openCasesFlag} openIntensive={v.openIntensive} />
      <Tiles title="คำนวณขนาดยา" note="งานบริบาลเภสัชกรรม" items={wrap(v.homeCalc)} />
      <Tiles title="ข้อมูลยาและแนวทาง" note="ค้นประกอบการตัดสินใจ" items={info} />
      <Tiles title="ความปลอดภัยด้านยา" note="ประเมิน รายงาน และติดตามตัวชี้วัด · มาตรฐานข้อ 3 และข้อ 9" items={wrap(v.homeSafety)} />
      <p className="hnote"><b>ข้อควรทราบ</b> ผลการคำนวณและข้อเสนอแนะเป็นเครื่องมือประกอบการตัดสินใจทางคลินิก ไม่ทดแทนดุลยพินิจของเภสัชกรและแพทย์ ต้องตรวจสอบกับเวชระเบียนและสภาวะของผู้ป่วยก่อนจ่ายยาทุกครั้ง</p>
    </div>);
}
