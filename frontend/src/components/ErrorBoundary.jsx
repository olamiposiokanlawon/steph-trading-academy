import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div style={{ padding: "64px 20px", textAlign: "center", fontFamily: "system-ui" }}><h2>Something went wrong</h2>
      <p>Please refresh the page. If it keeps happening, contact support.</p><button onClick={() => window.location.reload()}>Refresh</button></div>;
  }
}
