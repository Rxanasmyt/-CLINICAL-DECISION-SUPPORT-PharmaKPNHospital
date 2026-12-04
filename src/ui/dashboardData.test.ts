import { describe, it, expect } from 'vitest';
import { buildDashboard, monthLabel, type AdrSum } from './dashboardData';

const now = new Date(2026, 10, 15); // พ.ย. 2026
const base: AdrSum = { njCat: 'probable', who: 'probable', prev: 'pending', hpvc: '', rca: 'na', medErr: '', drugs: [], triggers: [] };
const mk = (o: Partial<AdrSum>): AdrSum => ({ ...base, month: '2026-11', ...o });

describe('buildDashboard', () => {
  it('ไม่มีเคส: ศูนย์ทั้งหมด ไม่หารศูนย์', () => {
    const d = buildDashboard([], 6, now);
    expect(d.n).toBe(0); expect(d.preventablePct).toBeNull(); expect(d.hpvcPct).toBeNull(); expect(d.rcaPct).toBeNull();
    expect(d.alerts).toEqual([]); expect(d.months).toHaveLength(6); expect(d.headline).toMatch(/ยังไม่มีเคส/);
  });
  it('กรองตามช่วงเดือนและเทียบช่วงก่อนหน้า', () => {
    const rows = [mk({}), mk({ month: '2026-10' }), mk({ month: '2026-05' }), mk({ month: '2026-02' }), mk({ month: '2025-01' })];
    const d3 = buildDashboard(rows, 3, now);
    expect(d3.n).toBe(2); // ก.ย.–พ.ย. มี พ.ย. + ต.ค.
    expect(d3.prevN).toBe(0); // มิ.ย.–ส.ค. ไม่มีเคส
    const d6 = buildDashboard(rows, 6, now);
    expect(d6.n).toBe(2); expect(d6.prevN).toBe(2); expect(d6.hasPrev).toBe(true); // ช่วงก่อนหน้า ธ.ค.–พ.ค. มี พ.ค. และ ก.พ.
    expect(buildDashboard(rows, 0, now).n).toBe(5); expect(buildDashboard(rows, 0, now).prevN).toBeNull();
  });
  it('ตัวชี้วัด: ป้องกันได้ / HPVC / RCA / แพ้ซ้ำ และแจ้งเตือน', () => {
    const rows = [
      mk({ prev: 'prev', rca: 'done', hpvc: 'sent', severe: true, medErr: 'yes' }),
      mk({ prev: 'prev', rca: 'missing', hpvc: 'pending', repeat: true, medErr: 'no' }),
      mk({ prev: 'notprev', rca: 'na' }),
      mk({ prev: 'pending' }),
    ];
    const d = buildDashboard(rows, 6, now);
    expect(d.n).toBe(4); expect(d.prevAssessed).toBe(3); expect(d.preventable).toBe(2); expect(d.preventablePct).toBe(67);
    expect(d.hpvcPct).toBe(50); expect(d.rcaPct).toBe(50); expect(d.severe).toBe(1); expect(d.repeat).toBe(1);
    expect(d.preventability.map((s) => s.n)).toEqual([2, 1, 1]);
    const titles = d.alerts.map((a) => a.title);
    expect(titles).toEqual(['แพ้ยาซ้ำ', 'รอส่ง อย./HPVC', 'ยังไม่ทำ RCA', 'ยังไม่เข้าระบบ med error', 'ยังไม่ประเมินความป้องกันได้']);
    expect(d.alerts[0].tone).toBe('bad');
  });
  it('ไม่มีงานค้าง → แจ้งว่าปกติ', () => {
    const d = buildDashboard([mk({ prev: 'notprev' })], 6, now);
    expect(d.alerts).toHaveLength(1); expect(d.alerts[0].tone).toBe('ok');
  });
  it('ยาที่พบบ่อย รวมตัวพิมพ์เล็ก/ใหญ่ และ trigger ใช้ชื่อจากฟังก์ชัน', () => {
    const rows = [mk({ drugs: ['Warfarin', 'Aspirin'], triggers: ['inr'] }), mk({ drugs: ['warfarin '], triggers: ['inr', 'adren'] })];
    const d = buildDashboard(rows, 6, now, (id) => 'T:' + id);
    expect(d.topDrugs[0]).toMatchObject({ label: 'Warfarin', n: 2 });
    expect(d.triggers.map((t) => t.label + t.n)).toEqual(['T:inr2', 'T:adren1']);
  });
  it('แกนเวลา "ทั้งหมด" เริ่มจากเดือนแรกและไม่เกิน 12 เดือน', () => {
    expect(buildDashboard([mk({ month: '2026-09' })], 0, now).months.map((m) => m.key)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(buildDashboard([mk({ month: '2024-01' })], 0, now).months).toHaveLength(12);
  });
  it('ป้ายเดือนเป็น พ.ศ. 2 หลัก', () => { expect(monthLabel('2026-11')).toBe('พ.ย. 69'); });
  it('ข้อมูลเพี้ยน (จากไฟล์สำรอง) ไม่ทำให้ล่ม', () => {
    const junk = [null, 5, 'x', { month: 7, drugs: 'warfarin', triggers: { a: 1 } }, { month: '2026-11', drugs: [1, null, 'Aspirin'], triggers: 'inr' }, { month: 'bad' }] as unknown as AdrSum[];
    const d = buildDashboard(junk, 0, now);
    expect(d.n).toBe(3); expect(d.topDrugs.map((t) => t.label)).toEqual(['Aspirin']);
    expect(() => buildDashboard(junk, 6, now)).not.toThrow();
    expect(() => buildDashboard(undefined as unknown as AdrSum[], 6, now)).not.toThrow();
  });
});
