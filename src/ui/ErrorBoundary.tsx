// กันหน้าขาวทั้งแอป: ถ้าหน้าจอส่วนใดเกิดข้อผิดพลาดตอนแสดงผล (เช่น ข้อมูลที่บันทึกไว้ผิดรูปแบบ) แสดงทางออกที่ใช้งานได้จริงแทน
// ข้อมูลที่บันทึกในเครื่องไม่ถูกลบ และดาวน์โหลดไฟล์สำรองได้จากหน้านี้
import React from 'react';
import { store } from '../storage';
import { buildBackup } from '../storage/backup';
import { localDay } from '../logic/localTime';

type State = { error: Error | null; note: string };
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, note: '' };
  static getDerivedStateFromError(error: Error): Partial<State> { return { error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) { console.error('[app] แสดงผลผิดพลาด', error, info.componentStack); }
  backup = () => {
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(buildBackup(store))], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = 'ADR-backup-' + localDay() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
      this.setState({ note: 'ดาวน์โหลดแล้ว ไฟล์มีข้อมูลผู้ป่วย เก็บในที่ปลอดภัย' });
    } catch (e) { this.setState({ note: 'สำรองไม่สำเร็จ: ' + String((e as Error).message || e) }); }
  };
  home = () => { history.replaceState(null, '', location.pathname + location.search); location.reload(); };
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="crash">
        <h1>หน้านี้เปิดไม่สำเร็จ</h1>
        <p>ข้อมูลที่บันทึกไว้ในเครื่องนี้ยังอยู่ครบ โหลดหน้าใหม่หรือกลับหน้าแรกแล้วลองอีกครั้ง ถ้ายังไม่หาย ให้ดาวน์โหลดไฟล์สำรองเก็บไว้ แล้วแจ้งผู้ดูแลพร้อมข้อความด้านล่าง</p>
        <pre>{String(this.state.error.message || this.state.error)}</pre>
        <div><button type="button" className="pri" onClick={() => location.reload()}>โหลดหน้าใหม่</button><button type="button" onClick={this.home}>กลับหน้าแรก</button><button type="button" onClick={this.backup}>ดาวน์โหลดไฟล์สำรอง</button></div>
        {this.state.note && <p role="status">{this.state.note}</p>}
      </div>);
  }
}
