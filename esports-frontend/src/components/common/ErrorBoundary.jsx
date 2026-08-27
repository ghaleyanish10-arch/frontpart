import { Component } from "react";
import { AlertTriangle } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <AlertTriangle size={32} color="var(--red)" />
          <h2 className="h2">Something went wrong</h2>
          <p className="lede muted">
            {this.state.error?.message || "An unexpected error occurred."}
          </p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            RELOAD PAGE
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
