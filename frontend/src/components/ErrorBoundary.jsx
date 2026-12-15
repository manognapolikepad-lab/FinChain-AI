import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Frontend rendering error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-base-bg p-6 text-center text-[#132420]">
          <div className="max-w-md rounded-2xl border border-base-border bg-base-panel p-8 shadow-card">
            <h1 className="font-serif text-2xl font-semibold">This screen could not load</h1>
            <p className="mt-2 text-sm text-[#63716B]">Your session and saved data are unchanged. Reload the page to try again.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-brand-teal px-4 py-2 text-sm font-semibold text-white">Reload</button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
