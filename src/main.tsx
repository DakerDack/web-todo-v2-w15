import { createRoot } from 'react-dom/client';
import { TodoApp } from './components/TodoApp';
import { ThemeProvider } from './context/ThemeContext';
import './styles.css';

const rootElement = document.body.firstElementChild;
if (!(rootElement instanceof HTMLElement)) {
  throw new Error('未找到 React 挂载节点');
}

createRoot(rootElement).render(
  <ThemeProvider>
    <TodoApp />
  </ThemeProvider>,
);
