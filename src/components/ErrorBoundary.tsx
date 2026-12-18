import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  exported: boolean;
}

function readLatestSaveBlob(): string | null {
  try {
    return window.localStorage.getItem('skyisl_save') || window.localStorage.getItem('skyisl_save_bak');
  } catch {
    return null;
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    exported: false,
  };

  public static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    const msg = error instanceof Error ? error.message : String(error || 'เกิดข้อผิดพลาดที่ไม่คาดคิด');
    return {
      hasError: true,
      errorMessage: msg,
      exported: false,
    };
  }

  public componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('[SkySect ErrorBoundary]', error, info.componentStack);
  }

  private handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '', exported: false });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleExportSave = (): void => {
    const raw = readLatestSaveBlob();
    if (!raw) return;
    try {
      const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sky-sect-emergency-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this.setState({ exported: true });
    } catch (err) {
      console.error('[SkySect ErrorBoundary] Failed to export save:', err);
    }
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const hasSave = Boolean(readLatestSaveBlob());

    if (this.props.compact) {
      return (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-400/40 bg-slate-900/95 p-5 text-slate-100 shadow-2xl">
            <h2 className="text-lg font-bold text-amber-300">หน้าต่างนี้พบข้อผิดพลาด</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              ระบบหยุดเฉพาะหน้าต่างนี้เพื่อป้องกันไม่ให้เกมค้าง เซฟของคุณยังปลอดภัยอยู่ในเครื่อง
            </p>
            {this.state.errorMessage && (
              <p className="mt-2.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-rose-300 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                ปิดหน้าต่างและเล่นต่อ
              </button>
              {hasSave && (
                <button
                  type="button"
                  onClick={this.handleExportSave}
                  className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  {this.state.exported ? 'ดาวน์โหลดเซฟแล้ว' : 'สำรองไฟล์เซฟ'}
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950 p-5 text-slate-100"
        role="alertdialog"
        aria-modal="true"
      >
        <div className="w-full max-w-lg rounded-2xl border border-amber-400/40 bg-slate-900 p-6 shadow-2xl">
          <h1 className="text-xl font-bold text-amber-300">สำนักเซียนลอยฟ้า: ระบบกู้คืนฉุกเฉิน</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            เกิดข้อผิดพลาดระหว่างแสดงผลเกม ข้อมูลความคืบหน้าใน LocalStorage ยังไม่สูญหาย สามารถกดลองกู้คืนหรือดาวน์โหลดไฟล์เซฟสำรองไว้ก่อนรีโหลดได้
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-rose-300 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={this.handleRecover}
              className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              ลองกู้คืนหน้าจอ
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
            >
              รีโหลดเกมใหม่
            </button>
            {hasSave && (
              <button
                type="button"
                onClick={this.handleExportSave}
                className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                {this.state.exported ? 'ดาวน์โหลดไฟล์เซฟแล้ว' : 'ดาวน์โหลดเซฟฉุกเฉิน (.json)'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
