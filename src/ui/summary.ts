// ข้อความสรุปผลคำนวณสำหรับวางใน HOSxp — ประกอบจากค่าที่แสดงบนหน้าจอเท่านั้น ไม่คำนวณใหม่ และไม่มีชื่อหรือ HN ผู้ป่วย
const line = (...x: (string | false | null | undefined)[]) => x.filter(Boolean).join(' ');
const FOOT = 'คำนวณด้วยแอป PharmaKPNHospital ใช้ประกอบดุลยพินิจทางคลินิก';

export function summaryTb(v: any, s: any): string {
  if (v.tbEmpty || v.tbBlocked) return '';
  const child = s.ageGroup === 'child';
  if (v.isLTBI) {
    const fdc = (v.ltbiFdc || [])[0];
    return [line('วัณโรคระยะแฝง (LTBI) สูตร 3HP น้ำหนัก', s.weight, 'กก.', child ? 'อายุ 2–14 ปี' : 'อายุมากกว่า 14 ปี'),
      ...(v.ltbiRows || []).map((d: any) => line('-', d.name, d.doseTxt, d.perDose, '=', d.tabsTxt)),
      fdc && line('- ทางเลือก:', fdc.name, '=', fdc.tabsTxt),
      'ให้สัปดาห์ละ 1 ครั้ง รวม 12 ครั้ง', FOOT].filter(Boolean).join('\n');
  }
  return [line('วัณโรคระยะแสดงอาการ ระยะ', s.phase === 'continuation' ? 'Continuation' : 'Intensive', 'น้ำหนัก', s.weight, 'กก.', child ? 'เด็ก' : 'ผู้ใหญ่'),
    ...(v.tbRows || []).map((d: any) => (/^ไม่จ่าย/.test(d.tabsTxt) ? line('-', d.name + ':', d.tabsTxt, `(${d.freq})`) : line('-', d.name, d.doseTxt, '=', d.tabsTxt, d.freq))),
    v.tbHasSummary && 'รวมต่อวัน ' + v.tbTotalTxt,
    ...(v.tbAlerts || []).map((a: any) => '* ' + a.title), FOOT].filter(Boolean).join('\n');
}
export function summaryWarf(v: any, s: any): string {
  if (!v.wHas) return '';
  const p = (v.wPlans || [])[0];
  return [`Warfarin: INR ${s.inr} ขนาดเดิม ${s.wDose} mg/wk`, v.wBandLabel, v.wAction, line('ขนาดใหม่', v.wNewDose, `(${v.wDelta})`),
    p && p.summary !== '—' && line('ตาราง:', p.cells.map((c: any) => c.day + ' ' + c.mg).join(' '), 'mg'),
    p && p.summary !== '—' && line('เม็ดยา:', p.note), 'ตรวจ INR ซ้ำ ' + v.wRecheck,
    ...(v.wAlerts || []).filter((a: any) => /หยุดยา|เลือดออก/.test(a.title)).map((a: any) => '* ' + a.title), FOOT].filter(Boolean).join('\n');
}
export function summaryPed(v: any, s: any): string {
  if (!v.pdHasW || !v.pdMlDose || v.pdMlDose === '—') return '';
  return [line('ยาน้ำเด็ก:', v.pdName, v.pdStrength), line(s.pdWeight && 'น้ำหนัก ' + s.pdWeight + ' กก.', s.pdAge && 'อายุ ' + s.pdAge + ' ปี'),
    line('ให้ครั้งละ', v.pdMlDose, 'มล.', `(${v.pdMgDose}/ครั้ง)`, v.pdFreqTxt), line('นาน', v.pdDaysTxt, 'วัน รวม', v.pdTotalMl, 'จ่าย', v.pdBottles, 'ขวด ขวดละ', v.pdBottleSize),
    ...(v.pdWarns || []).map((w: any) => '* ' + w.t), FOOT].filter(Boolean).join('\n');
}
