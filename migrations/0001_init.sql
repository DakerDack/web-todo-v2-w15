-- W15 独立的教学 Mock API 数据库；数据会跨 Worker 实例/重启持久保存。
CREATE TABLE IF NOT EXISTS todos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 120),
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
);
INSERT INTO todos (id, text, completed)
SELECT 1, '来自 Mock API 的示例任务', 0
WHERE NOT EXISTS (SELECT 1 FROM todos);
