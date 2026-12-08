import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <main className="route-page">
      <section className="card route-card">
        <div className="eyebrow">V4.0 · React Hooks</div>
        <h1>Todo 应用首页</h1>
        <p className="lead">本周复用 Todo 操作逻辑，并新增 Archive 独立状态演示页。</p>
        <Link className="route-cta" to="/todos">
          打开 Todo 清单
        </Link>
        <p className="empty-note">站内导航由 React Router 管理；Archive 演示页的数据仅保存在组件内存中。</p>
      </section>
    </main>
  );
}
