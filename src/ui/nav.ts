// เมนูหลัก 8 หน้า — ใช้ร่วมกันในส่วนหัว แถบล่าง และค้นหา
export const NAV: { id: string; label: string; short: string; icon: string }[] = [
  { id: 'home', label: 'หน้าแรก', short: 'หน้าแรก', icon: 'home' },
  { id: 'tb', label: 'ขนาดยา TB', short: 'TB', icon: 'lungs' },
  { id: 'warf', label: 'Warfarin', short: 'Warfarin', icon: 'drop' },
  { id: 'ped', label: 'ยาน้ำเด็ก', short: 'ยาน้ำเด็ก', icon: 'bottle' },
  { id: 'adr', label: 'ประเมินแพ้ยา', short: 'แพ้ยา', icon: 'shield' },
  { id: 'gl', label: 'แนวทางรักษา', short: 'แนวทาง', icon: 'book' },
  { id: 'calc', label: 'เครื่องมือ', short: 'เครื่องมือ', icon: 'calc' },
  { id: 'std', label: 'มาตรฐาน', short: 'มาตรฐาน', icon: 'check' },
];

export const CALC_TOOLS: [string, string, string][] = [['calc', 'เครื่องคิดเลข', 'calc'], ['date', 'คำนวณวันที่', 'calendar'], ['insulin', 'จำนวน insulin ที่ต้องจ่าย', 'syringe']];
export const REG_TABS: [string, string][] = [['dash', 'แดชบอร์ด ADR'], ['ov', 'ภาพรวมทะเบียน ADR'], ['wl', 'ภาระงาน / Med error / คลังยา'], ['trend', 'แนวโน้มรายไตรมาส'], ['intensive', 'Intensive monitoring'], ['info', 'การให้ข้อมูลด้านยา'], ['cqi', 'CQI / R2R'], ['data', 'สำรองข้อมูล / PDPA']];
export const REF_TABS: [string, string, string][] = [['bl', 'แพ้ข้ามกลุ่ม Beta-lactam', 'adr'], ['nsaid', 'กลุ่ม NSAIDs กับการแพ้', 'adr'], ['aed', 'ยากันชัก Aromatic / Non-aromatic', 'adr'], ['sulfa', 'แพ้ข้ามกลุ่ม Sulfonamide', 'adr'], ['rash', 'ผื่นแพ้ยาที่พบบ่อย', 'adr'], ['pgx', 'HLA กับผื่นแพ้ยารุนแรง', 'adr'], ['all', 'ยาที่ต้องเลี่ยงและยาทดแทน', 'adr'], ['tb', 'ข้อมูลอ้างอิงยาวัณโรค', 'tb'], ['wf', 'ข้อมูลอ้างอิง Warfarin', 'warf']];
