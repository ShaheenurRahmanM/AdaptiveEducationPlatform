import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f8fafc",
          padding: "20px",
          fontFamily: "'Inter', sans-serif"
        }}>
          <div style={{
            background: "white",
            padding: "48px",
            borderRadius: "32px",
            border: "1px solid #edf2f7",
            boxShadow: "0 20px 50px rgba(0,0,0,0.05)",
            maxWidth: "500px",
            textAlign: "center"
          }}>
            <div style={{
              width: "80px",
              height: "80px",
              background: "#fee2e2",
              borderRadius: "24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 24px",
              color: "#ef4444"
            }}>
              <AlertTriangle size={40} />
            </div>
            <h2 style={{ fontSize: "28px", fontWeight: 800, color: "#023047", marginBottom: "16px" }}>
              Something went wrong
            </h2>
            <p style={{ color: "#64748b", fontSize: "16px", lineHeight: 1.6, marginBottom: "32px" }}>
              We encountered an unexpected error. Don't worry, your progress is saved. 
              Try refreshing the page or headed back home.
            </p>
            
            <div style={{ display: "flex", gap: "12px" }}>
              <button 
                onClick={() => window.location.reload()}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  padding: "16px",
                  background: "#023047",
                  color: "white",
                  border: "none",
                  borderRadius: "16px",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                <RefreshCw size={20} /> Reload Page
              </button>
              <button 
                onClick={() => window.location.href = "/"}
                style={{
                  padding: "16px",
                  background: "#f1f5f9",
                  color: "#64748b",
                  border: "none",
                  borderRadius: "16px",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                <Home size={20} />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
