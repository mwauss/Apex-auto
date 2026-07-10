import React from 'react';
import { ShieldAlert, RefreshCw, WifiOff } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class FirebaseErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('FirebaseErrorBoundary caught an error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorMsg = this.state.error?.message || '';
      let isPermissionError = false;
      let path = '';
      let operation = '';

      try {
        if (errorMsg.startsWith('{') && errorMsg.endsWith('}')) {
          const parsed = JSON.parse(errorMsg);
          isPermissionError = parsed.error?.toLowerCase().includes('permission') || 
                              parsed.error?.toLowerCase().includes('insufficient') ||
                              parsed.error?.toLowerCase().includes('unauthorized');
          path = parsed.path || '';
          operation = parsed.operationType || '';
        }
      } catch (e) {
        // Fallback if not JSON
        isPermissionError = errorMsg.toLowerCase().includes('permission') || 
                            errorMsg.toLowerCase().includes('insufficient') ||
                            errorMsg.toLowerCase().includes('unauthorized');
      }

      return (
        <div className="p-6 bg-slate-900/50 border border-red-500/20 rounded-xl flex flex-col items-center justify-center text-center space-y-4 my-4 animate-fadeIn">
          {isPermissionError ? (
            <ShieldAlert className="w-12 h-12 text-red-500 animate-pulse" />
          ) : (
            <WifiOff className="w-12 h-12 text-amber-500 animate-pulse" />
          )}
          
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-200">
              {isPermissionError ? 'Database Access Restricted' : 'Database Connectivity Notice'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md">
              {isPermissionError 
                ? `You don't have sufficient permissions to perform this operation. Database rules may need validation.` 
                : 'Connection to the live Firestore database could not be established. The system will continue to run with graceful local fallbacks.'}
            </p>
          </div>

          {(path || operation) && (
            <div className="text-[10px] font-mono text-slate-500 bg-slate-950/40 px-3 py-1 rounded border border-white/[0.02] max-w-xs truncate">
              {operation && <span className="uppercase text-amber-500/80 mr-1.5 font-bold">[{operation}]</span>}
              {path && <span>{path}</span>}
            </div>
          )}

          <button
            onClick={this.handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 active:bg-slate-700/80 border border-slate-700/50 text-[11px] text-slate-300 font-medium transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 animate-spin-slow" />
            Reconnect / Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
