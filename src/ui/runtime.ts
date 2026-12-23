// ตัวช่วยรันไทม์สำหรับ View ที่แปลงจากต้นแบบ
/** key ของรายการใน sc-for: ใช้ id/key ถ้ามี ไม่เช่นนั้นใช้ลำดับ */
export function K(item: any, i: number): string | number {
  if (item && typeof item === 'object') {
    if (item.id != null) return item.id;
    if (item.key != null) return item.key;
  }
  return i;
}
