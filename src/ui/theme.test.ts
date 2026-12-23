import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { build, darkCss, sources } from '../../tools/theme-view';
import { T, colorKey, findColors, tokenOf } from './palette';

const view = fs.readFileSync('src/ui/View.generated.tsx', 'utf8'), fx = fs.readFileSync('src/ui/view.generated.css', 'utf8');
describe('ธีมของหน้าจอ', () => {
  it('ไฟล์ที่สร้างไว้ตรงกับสคริปต์ และสั่งซ้ำแล้วไม่เปลี่ยน', () => {
    const r = build(view, fx);
    expect(r.view === view).toBe(true); expect(r.css === fx).toBe(true);
    expect(darkCss(sources()) === fs.readFileSync('src/theme.generated.css', 'utf8')).toBe(true);
  });
  it('ไม่มีสีตายตัวเหลือในหน้าจอ (ยกเว้นเงา) โหมดมืดจึงครบทุกจุด', () => {
    const bad = [...view.matchAll(/"(color|background|backgroundColor|border\w*|outline\w*)": "([^"]*)"/g)].filter((m) => findColors(m[2].replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '')).length);
    expect(bad.map((m) => m[0])).toEqual([]);
  });
  it('T แปลงสีจากข้อมูลเป็นตัวแปร และไม่แตะค่าที่ไม่ใช่สี', () => {
    expect(T('#fff', 'f')).toBe('var(--on-solid)'); expect(T('#FFFFFF', 'b')).toBe('var(--raise)');
    expect(T('transparent', 'b')).toBe('transparent'); expect(T(undefined, 'f')).toBeUndefined();
    const once = T('1px solid #ABCDEF', 'l'); expect(once).toContain('--l-abcdef'); expect(T(once, 'l')).toBe(once);
  });
  it('ทุกตัวแปรหลักที่จับคู่ไว้มีค่าอยู่ใน theme.css ทั้งโหมดสว่างและมืด', () => {
    const css = fs.readFileSync('src/theme.css', 'utf8');
    const used = new Set([...(view + fs.readFileSync('src/styles.css', 'utf8') + fs.readFileSync('src/app.css', 'utf8')).matchAll(/var\(--([a-z][\w-]*)\)/g)].map((m) => m[1]));
    const defined = new Set([...(css + fs.readFileSync('src/styles.css', 'utf8') + fs.readFileSync('src/app.css', 'utf8')).matchAll(/--([a-z][\w-]*)\s*:/g)].map((m) => m[1]));
    const inline = new Set(['tone', 'gl', 'k']);                                // กำหนดจากหน้าจอโดยตรง
    expect([...used].filter((n) => !defined.has(n) && !inline.has(n))).toEqual([]);
    expect(tokenOf('#0F5D57', 'b')).toBeTruthy(); expect(colorKey('rgba(0,0,0,.06)')).toBe('000000-06');
  });
});
