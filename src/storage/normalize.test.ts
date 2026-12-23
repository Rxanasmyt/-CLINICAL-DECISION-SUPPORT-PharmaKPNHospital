import { describe, it, expect } from 'vitest';
import { NORMALIZERS, normalizeCaseData, normalizeCases, normalizeCqi, normalizeInfo, normalizeStd, normalizeWorkload } from './normalize';

describe('ปรับข้อมูลที่รูปแบบเพี้ยน', () => {
  it('ข้อมูลปกติไม่ถูกเปลี่ยน (ค่าเดิมครบทุกฟิลด์)', () => {
    const c = { id: 7, cid: '7', label: 'ก · HN 1', saved: '2026-12-01T10:00', data: { pt: { hn: '1', name: 'ก', age: '', sex: '', hx: '' }, drugs: [{ id: 1, name: 'A', dose: '', route: '', start: '', stop: '', suspect: true }], seq: 5 },
      sum: { month: '2026-12', drugs: ['A'], events: [], triggers: [], rcaCat: [], nj: 6, severe: true } };
    expect(normalizeCases([c])).toEqual([c]);
    const w = { month: '2026-11', rxOpd: '1,200', ph: 4, saved: '2026-12-01T10:00' }; expect(normalizeWorkload([w])).toEqual([w]);
    const q = { id: 1, title: 'x', problem: '', measure: '', indicator: '', before: '', after: '', start: '', status: 'วางแผน', type: 'CQI' }; expect(normalizeCqi([q])).toEqual([q]);
  });
  it('รหัสแถวซ้ำในฟอร์มถูกแยก และ seq ไม่ต่ำกว่ารหัสสูงสุด (เพิ่มแถวใหม่แล้วไม่ชนกัน)', () => {
    const d = normalizeCaseData({ drugs: [{ id: 1, name: 'A' }, { id: 1, name: 'B' }, { id: 9, name: 'C' }], events: 'x', labs: null, rep: 5, sev2: [] });
    expect(new Set(d.drugs.map((r: any) => r.id)).size).toBe(3); expect(d.drugs.map((r: any) => r.name)).toEqual(['A', 'B', 'C']);
    expect(d.seq).toBeGreaterThanOrEqual(9); expect(d.events).toEqual([]); expect(d.labs).toEqual([]);
    expect(d.rep.rcaCat).toEqual([]); expect(d.sev2.serious).toEqual([]);
  });
  it('ฟิลด์ผิดชนิดกลายเป็นข้อความ รายการยังอยู่', () => {
    expect(normalizeInfo([{ id: 1, how: 7, topic: null, und: '4' }])[0]).toMatchObject({ id: 1, how: '7', topic: '', und: 4, sat: 0 });
    expect(normalizeStd({ a: { st: 'done', note: 5 }, b: 3 })).toEqual({ a: { st: 'done', note: '5' } });
    expect(normalizeCases([{ id: 1, sum: { month: 'ธันวา' } }])[0].sum.month).toBeUndefined();
  });
  it('ขยะทุกชนิดไม่ทำให้ตัวปรับใด throw และได้ชนิดถูกต้อง', () => {
    for (const [k, f] of Object.entries(NORMALIZERS)) for (const j of [null, undefined, 5, 'x', {}, { a: 1 }, [null, 5, 'x', [], {}, { id: {}, month: {}, data: [], sum: 'x' }]]) {
      const r = f(j); expect(Array.isArray(r)).toBe(k !== 'stdAssess.v1');
    }
  });
});
