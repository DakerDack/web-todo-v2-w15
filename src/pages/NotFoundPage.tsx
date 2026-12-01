import { Link, useLocation } from 'react-router-dom';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <main className="route-page">
      <section className="card route-card">
        <div className="eyebrow">404 · Page not found</div>
        <h1>页面不存在</h1>
        <p className="lead">未找到路径：<code>{pathname}</code></p>
        <Link className="route-cta" to="/">
          返回首页
        </Link>
      </section>
    </main>
  );
}
