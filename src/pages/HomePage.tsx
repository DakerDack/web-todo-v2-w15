import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="route-page">
      <section className="card route-card">
        <div className="eyebrow">V4.0 RC · React Router</div>
        <h1>Todo 应用首页</h1>
        <p className="lead">本周新增首页、Todo 页面和 404 兜底页，沿用 W12 的任务与主题系统。</p>
        <Link className="route-cta" to="/todos">
          打开 Todo 清单
        </Link>
        <p className="empty-note">站内导航由 React Router 管理，切换页面不进行整页刷新。</p>
      </section>
    </main>
  );
}
