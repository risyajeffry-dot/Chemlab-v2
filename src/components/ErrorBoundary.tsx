import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMsg: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMsg: error?.message || "Terjadi kesalahan tampilan laboratorium.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ChemLab ErrorBoundary caught:", error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMsg: "" });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-slate-900 flex items-center justify-center p-4">
          <div className="w-full max-w-[380px] bg-[#fffdf7] rounded-3xl border-[4px] border-rose-400 shadow-2xl p-5 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 border-2 border-rose-300 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="text-lg font-black text-slate-900">Ups! Laboratorium Perlu Dimuat Ulang</div>
            <p className="text-xs font-semibold text-slate-600 leading-relaxed">
              Terjadi kendala rendering sementara pada perangkatmu. Progres praktikum tetap tersimpan aman.
            </p>
            {this.state.errorMsg && (
              <div className="text-[10.5px] font-mono bg-slate-100 text-slate-700 rounded-xl px-2.5 py-1.5 break-words border border-slate-200">
                {this.state.errorMsg}
              </div>
            )}
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" /> Muat Ulang ChemLab
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
