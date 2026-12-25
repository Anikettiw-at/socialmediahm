import React from "react";
import { useLocation } from "react-router-dom";

// Kisi component me crash ho toh poori screen blank hone ke bajay ye dikhe.
// Naye deploy ke baad purana page chunk na mile tab bhi reload se theek ho jata hai
class Boundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6" role="alert">
        <h1 className="text-xl font-extrabold text-slate-900">Something went wrong</h1>
        <p className="mt-1 mb-5 text-sm text-slate-500">Reloading the page usually fixes this.</p>
        <button onClick={() => window.location.reload()} className="btn-primary">
          Reload page
        </button>
      </div>
    );
  }
}

// key: doosre page pe jaate hi error screen hat jaye
const ErrorBoundary = ({ children }) => (
  <Boundary key={useLocation().pathname}>{children}</Boundary>
);

export default ErrorBoundary;
