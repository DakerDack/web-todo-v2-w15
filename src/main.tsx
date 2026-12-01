import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import './styles.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('未找到 React 挂载节点');
}

createRoot(rootElement).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
