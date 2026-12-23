import { describe, it, expect } from 'vitest';
import { isSubTab, parseHash } from './router';

describe('เส้นทาง', () => {
  it('อ่าน hash ที่รู้จัก · ค่าแปลกปลอมกลับหน้าแรก', () => {
    expect(parseHash('#/adr/reg/dash')).toBe('adr/reg/dash'); expect(parseHash('#tb')).toBe('tb');
    for (const h of ['', '#', '#/', '#/evil', '#/%E0%A4%A', '#//', '#/constructor']) expect(parseHash(h)).toBe('home');
    expect(parseHash('#/gl/g/' + 'x'.repeat(500)).length).toBeLessThan(60);
  });
  it('แท็บย่อยไม่เพิ่มประวัติ', () => {
    expect(isSubTab('adr/reg/dash', 'adr/reg/wl')).toBe(true); expect(isSubTab('calc', 'calc/date')).toBe(true);
    expect(isSubTab('adr', 'adr/reg/dash')).toBe(false); expect(isSubTab('gl/drug/1', 'gl/drug/2')).toBe(false); expect(isSubTab('tb', 'warf')).toBe(false);
  });
});
