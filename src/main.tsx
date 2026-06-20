/* @refresh reload */
import { render } from 'solid-js/web';
import './index.css';
import App from './App';

const root = document.getElementById('root');

if (import.meta && (import.meta as any).env && (import.meta as any).env.DEV && !(root instanceof HTMLElement)) {
  throw new Error(
    'Root element not found. index.html 中是否缺少 <div id="root"></div>？',
  );
}

if (!(root instanceof HTMLElement)) {
  throw new Error('Root element not found');
}

render(() => <App />, root);
