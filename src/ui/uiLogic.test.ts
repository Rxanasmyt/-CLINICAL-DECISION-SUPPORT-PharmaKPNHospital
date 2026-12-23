import { describe, expect, it } from 'vitest';
import { teaspoonText } from '../app/App';
import { STATIC_HITS, score, searchAll } from './Search';
import { parseDisplay } from './display';
import { summaryPed, summaryTb, summaryWarf } from './summary';
import { parseHash } from './router';

describe('ข้อความช้อนชา', () => {
  it('จำนวนครึ่งช้อนต้องอ่านเป็นช้อนชาเต็มและครึ่ง ไม่ใช่ "3 ครึ่ง"', () => {
    expect(teaspoonText('= 3 ครึ่งช้อนชา')).toContain('1½ ช้อนชา');
    expect(teaspoonText('= 1 ครึ่งช้อนชา')).toContain('= ½ ช้อนชา');
    expect(teaspoonText('= 2 ช้อนชา')).toBe('= 2 ช้อนชา'); expect(teaspoonText(undefined)).toBeUndefined();
  });
});
describe('ค้นหาทั้งแอป', () => {
  const idx: any = { items: [{ no: 7, name: 'Warfarin 3 mg tab', ingredients: [{ name: 'warfarin' }], had: true }, { no: 8, name: 'Bactrim susp', ingredients: [{ name: 'sulfamethoxazole' }, { name: 'trimethoprim' }] }] };
  it('คำขึ้นต้นมาก่อน ทุกคำต้องพบ และไม่สนขีดหรือช่องว่าง', () => {
    expect(score('Warfarin', 'war')).toBeGreaterThan(score('ปรับ Warfarin', 'war'));
    expect(score('Warfarin 3 mg', 'warfarin 5')).toBe(-1); expect(score('Co-trimoxazole', 'cotrimox')).toBeGreaterThan(0); expect(score('x', '---')).toBe(-1);
  });
  it('หายาจากชื่อสามัญและชื่อการค้าได้ และทุกผลลัพธ์พาไปหน้าที่มีจริง', () => {
    const r = searchAll('trimethoprim', idx); expect(r.some((h) => h.path === 'gl/drug/8')).toBe(true);
    expect(searchAll('warfarin', idx).some((h) => h.path === 'gl/drug/7' && /HAD/.test(h.sub || ''))).toBe(true);
    for (const h of [...STATIC_HITS, ...searchAll('', null)]) expect(parseHash('#/' + h.path), h.id).toBe(h.path);
    expect(new Set(STATIC_HITS.map((h) => h.id)).size).toBe(STATIC_HITS.length);
    expect(searchAll('zzqqxx', idx)).toEqual([]);
  });
});
describe('การแสดงผล', () => {
  it('ค่าที่เก็บไว้เสียหายต้องกลับไปค่าเริ่มต้น', () => {
    for (const x of [null, '', 'null', '{', '[]', '{"theme":"x","size":9}']) expect(parseDisplay(x)).toEqual({ theme: 'light', size: 1 });
    expect(parseDisplay('{"theme":"dark","size":3}')).toEqual({ theme: 'dark', size: 3 });
  });
});
describe('ข้อความสรุปสำหรับคัดลอก', () => {
  it('ยังไม่มีผล = ไม่มีข้อความให้คัดลอก', () => {
    expect(summaryTb({ tbEmpty: true }, {})).toBe(''); expect(summaryTb({ tbBlocked: true }, {})).toBe('');
    expect(summaryWarf({ wHas: false }, {})).toBe(''); expect(summaryPed({ pdHasW: true, pdMlDose: '—' }, {})).toBe('');
  });
  it('มีเฉพาะค่าที่แสดง และไม่มีชื่อหรือ HN แม้มีอยู่ในแบบฟอร์ม', () => {
    const t = summaryPed({ pdHasW: true, pdMlDose: '7.5', pdMgDose: '375 mg', pdName: 'Amoxicillin', pdStrength: '250 mg/5 ml', pdFreqTxt: 'วันละ 3 ครั้ง', pdDaysTxt: '7', pdTotalMl: '157.5 มล.', pdBottles: '3', pdBottleSize: '60 มล.' }, { pdWeight: '18', pt: { name: 'ชื่อทดสอบ', hn: '99999' } });
    expect(t).toContain('ให้ครั้งละ 7.5 มล.'); expect(t).toContain('น้ำหนัก 18 กก.'); expect(t).not.toMatch(/ชื่อทดสอบ|99999|undefined/);
  });
});
