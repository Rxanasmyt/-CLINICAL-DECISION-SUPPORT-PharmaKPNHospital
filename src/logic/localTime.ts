// วันที่/เวลาท้องถิ่นของเครื่อง (ไม่ใช่ UTC)
// Date#toISOString() คืนเวลา UTC: ในไทยช่วง 00:00–06:59 น. จะได้ "เมื่อวาน" จึงห้ามใช้เป็นวันที่ในเอกสารหรือค่าตั้งต้น
const p2 = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' ตามเวลาท้องถิ่น */
export const localDay = (d: Date | number = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; };
/** 'YYYY-MM' ตามเวลาท้องถิ่น */
export const localMonth = (d: Date | number = new Date()) => localDay(d).slice(0, 7);
/** 'YYYY-MM-DDTHH:mm' ตามเวลาท้องถิ่น (รูปแบบเดียวกับช่อง datetime-local ที่ parseD อ่านเป็นเวลาท้องถิ่น) */
export const localMinute = (d: Date | number = new Date()) => { const x = new Date(d); return `${localDay(x)}T${p2(x.getHours())}:${p2(x.getMinutes())}`; };
/** 'YYYY-MM-DD HH:mm:ss' สำหรับไฟล์ส่งออกที่คนอ่าน */
export const localStamp = (d: Date | number = new Date()) => { const x = new Date(d); return `${localDay(x)} ${p2(x.getHours())}:${p2(x.getMinutes())}:${p2(x.getSeconds())}`; };
