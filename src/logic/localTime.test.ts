import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { localDay, localMinute, localMonth, localStamp } from './localTime';
import { fmtD } from './dates';

describe('วันที่ท้องถิ่น (เวรดึก 00:00–06:59 ต้องไม่กลายเป็นเมื่อวาน)', () => {
  it('ใช้เวลาของเครื่อง ไม่ใช่ UTC', () => {
    const d = new Date(2026, 11, 1, 2, 5, 9);            // 1 ธ.ค. 02:05 ตามเวลาเครื่อง
    expect(localDay(d)).toBe('2026-12-01'); expect(localMonth(d)).toBe('2026-12');
    expect(localMinute(d)).toBe('2026-12-01T02:05'); expect(localStamp(d)).toBe('2026-12-01 02:05:09');
    expect(fmtD(localMinute(d), true)).toBe('01/12/69 02:05');
  });
  it('ใน App/หน้าจอ ไม่มีการใช้ toISOString() ทำวันที่อีก', () => {
    for (const f of ['src/app/App.tsx', 'src/ui/Security.tsx']) expect(readFileSync(f, 'utf8')).not.toMatch(/toISOString/);
  });
});
