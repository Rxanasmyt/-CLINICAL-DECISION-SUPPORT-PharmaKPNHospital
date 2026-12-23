import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { LockGate } from './ui/Security';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { StorageWarning } from './ui/StorageWarning';
import { FeedbackHost } from './ui/feedback';
import { startRouter } from './ui/router';
import { startDisplay } from './ui/display';
import { watchUpdates } from './ui/appUpdate';
import { initStorage, store } from './storage';
import './theme.css';
import './theme.generated.css';
import './styles.css';
import './app.css';

startDisplay();
startRouter();
// โหลดข้อมูลจาก IndexedDB เข้าแคชก่อนแสดงหน้าจอ (ตรรกะเดิมอ่านข้อมูลแบบ synchronous)
let initFailed = false;
initStorage().catch((e) => { initFailed = true; console.error('[storage]', e); }).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary><StorageWarning initFailed={initFailed} failed={() => store.persistFailed} /><LockGate><App /><FeedbackHost /></LockGate></ErrorBoundary>);
  if (import.meta.env.PROD) watchUpdates();
});
