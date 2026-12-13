import { Component, type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import { App } from './App';
import { watchForServiceWorkerUpdate } from './pwaUpdate';

watchForServiceWorkerUpdate();

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="p-8 text-ink">
        <h1>Lamptide couldn’t open this session.</h1>
        <button className="p-4 underline" onClick={() => window.location.assign('/')}>
          Try again
        </button>
        <button
          className="p-4 underline"
          onClick={() => {
            if (window.confirm('Reset settings and remove saved patterns on this device?')) {
              localStorage.removeItem('stillpoint:settings');
              window.location.assign('/');
            }
          }}
        >
          Reset local data
        </button>
      </main>
    );
  }
}
createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <Recovery>
        <App />
      </Recovery>
    </BrowserRouter>
  </StrictMode>,
);
