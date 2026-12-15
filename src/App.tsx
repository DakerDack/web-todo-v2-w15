import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { ThemeToggle } from './components/ThemeToggle';
import { useTheme } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';
import { ArchivePage } from './pages/ArchivePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TodoPage } from './pages/TodoPage';

export function App() {
  const { theme } = useTheme();

  return (
    <BrowserRouter>
      <div className={`app-surface theme-${theme}`}>
        <div className="shell">
          <header className="site-topbar">
            <span className="eyebrow">Web programming · Week 15</span>
            <div className="site-controls">
              <nav className="site-nav" aria-label="主要导航">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `site-link${isActive ? ' active' : ''}`}
                >
                  首页
                </NavLink>
                <NavLink
                  to="/todos"
                  className={({ isActive }) => `site-link${isActive ? ' active' : ''}`}
                >
                  Todo 清单
                </NavLink>
                <NavLink
                  to="/archive"
                  className={({ isActive }) => `site-link${isActive ? ' active' : ''}`}
                >
                  Archive 演示
                </NavLink>
              </nav>
              <ThemeToggle />
            </div>
          </header>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/todos" element={<TodoPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
