// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect } from 'vitest';
import { AdrDashboard } from './AdrDashboard';
import { monthKey } from './dashboardData';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mount = async (el: React.ReactElement) => { const host = document.createElement('div'); const root = createRoot(host); await act(async () => { root.render(el); }); return { host, root }; };
const cur = monthKey(new Date());

describe('AdrDashboard', () => {
  it('ไม่มีเคส → บอกว่ายังไม่มีเคส และไม่ขึ้นตัวชี้วัด', async () => {
    const { host } = await mount(<AdrDashboard sums={[]} />);
    expect(host.textContent).toContain('ยังไม่มีเคสที่บันทึก');
    expect(host.querySelectorAll('.dsh-kpi')).toHaveLength(0);
  });
  it('มีเคส → แสดงตัวชี้วัด งานที่ต้องติดตาม และเปลี่ยนช่วงเวลาได้', async () => {
    const sums = [{ month: cur, drugs: ['Warfarin'], njCat: 'probable', who: 'probable', prev: 'prev', rca: 'missing', hpvc: 'pending', repeat: true, severe: true, triggers: ['inr'] }];
    const { host } = await mount(<AdrDashboard sums={sums} onOpenCases={() => {}} />);
    expect(host.querySelectorAll('.dsh-kpi')).toHaveLength(4);
    expect(host.querySelector('.dsh-hero p')?.textContent).toContain('ADR 1 ราย');
    expect(host.textContent).toContain('แพ้ยาซ้ำ');
    expect(host.textContent).toContain('รอส่ง อย./HPVC');
    expect(host.textContent).toContain('Warfarin');
    const btn = Array.from(host.querySelectorAll('.dsh-seg button')).find((b) => b.textContent === 'ทั้งหมด') as HTMLButtonElement;
    await act(async () => { btn.click(); });
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });
  it('เคสอยู่นอกช่วงที่เลือก → บอกให้ขยายช่วงเวลา', async () => {
    const { host } = await mount(<AdrDashboard sums={[{ month: '2020-01' }]} />);
    expect(host.textContent).toContain('ไม่มีเคสใน');
  });
});
