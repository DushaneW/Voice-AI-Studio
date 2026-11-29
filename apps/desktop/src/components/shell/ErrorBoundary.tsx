import { Component, type ErrorInfo, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

interface Props {
  title: string;
  detail: string;
  retryLabel: string;
  /** Changing this value (e.g. the active workspace) clears the error. */
  resetKey: string;
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/**
 * Keeps one failing screen from blanking the whole window. The shell (titlebar,
 * sidebar, status bar) stays usable so the user can navigate away or retry.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Class name only: messages may contain file paths or transcript text.
    console.error("workspace_render_failed", error.name, info.componentStack);
  }

  componentDidUpdate(previous: Props) {
    if (previous.resetKey !== this.props.resetKey && this.state.error)
      this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="empty error-state" role="alert">
        <TriangleAlert size={32} />
        <h3>{this.props.title}</h3>
        <p>{this.props.detail}</p>
        <button
          className="primary"
          onClick={() => this.setState({ error: null })}
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
