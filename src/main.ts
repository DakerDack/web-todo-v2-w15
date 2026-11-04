import {
  addTodo,
  clearCompleted,
  editTodo,
  loadTodos,
  makeNextId,
  parseTodoId,
  removeTodo,
  toggleTodo,
  type Todo,
} from './todo.js';

const KEY = 'w7-todos';

type Filter = 'all' | 'active' | 'done';

function initializeApp(): void {
  const input = document.querySelector('#todo-input');
  const addButton = document.querySelector('#add-button');
  const list = document.querySelector('#todo-list');
  const feedback = document.querySelector('#feedback');
  const filterButtons = document.querySelectorAll('[data-filter]');
  const clearButton = document.querySelector('#clear-completed');

  if (
    !(input instanceof HTMLInputElement) ||
    !(addButton instanceof HTMLButtonElement) ||
    !(list instanceof HTMLUListElement) ||
    !(feedback instanceof HTMLElement)
  ) {
    console.error('页面缺少必要元素。');
    return;
  }

  const todoInput = input;
  const todoList = list;
  const status = feedback;

  let todos: Todo[] = loadTodos(localStorage.getItem(KEY));
  let currentFilter: Filter = 'all';

  function save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(todos));
    } catch {
      status.textContent = '保存失败，请检查浏览器存储权限。';
      status.dataset.type = 'error';
    }
  }

  function apply(next: Todo[]): void {
    todos = next;
    save();
    render();
  }

  function render(): void {
    todoList.replaceChildren();
    const shown = todos.filter(
      (todo) =>
        currentFilter === 'all' || (currentFilter === 'active' ? !todo.completed : todo.completed),
    );
    for (const todo of shown) {
      const li = document.createElement('li');
      li.className = 'todo-item';
      li.dataset.id = String(todo.id);
      li.tabIndex = 0;
      if (todo.completed) li.classList.add('done');

      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = todo.text;
      li.append(span);

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'edit-btn';
      edit.dataset.action = 'edit';
      edit.textContent = '编辑';
      li.append(edit);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'delete-btn';
      del.dataset.action = 'delete';
      del.textContent = '删除';
      li.append(del);
      todoList.append(li);
    }
    filterButtons.forEach((btn) => {
      if (btn instanceof HTMLButtonElement) {
        btn.setAttribute('aria-pressed', String(btn.dataset.filter === currentFilter));
      }
    });
  }

  function insertFromInput(): void {
    const next = addTodo(todos, todoInput.value, makeNextId(todos));
    if (next.length === todos.length) {
      status.textContent = '内容不能为空，且长度不得超过 120 个字符。';
      status.dataset.type = 'error';
      return;
    }
    apply(next);
    todoInput.value = '';
    status.textContent = '添加成功';
    status.dataset.type = 'success';
    todoInput.focus();
  }

  addButton.addEventListener('click', insertFromInput);
  todoInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') insertFromInput();
  });

  function handleItemAction(action: Element | null, item: HTMLLIElement, id: number): boolean {
    if (action === null || !item.contains(action) || !(action instanceof HTMLElement)) {
      return false;
    }

    if (action.dataset.action === 'delete') {
      apply(removeTodo(todos, id));
      return true;
    }

    if (action.dataset.action !== 'edit') return false;

    const current = todos.find((todo) => todo.id === id);
    if (!current) return true;

    const nextText = window.prompt('编辑待办事项：', current.text);
    if (nextText === null) return true;

    apply(editTodo(todos, id, nextText));
    return true;
  }

  todoList.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const item = event.target.closest('li');
    if (!(item instanceof HTMLLIElement) || !todoList.contains(item)) return;

    const id = parseTodoId(item.dataset.id);
    if (id === null) return;

    const action = event.target.closest('[data-action]');
    if (handleItemAction(action, item, id)) return;

    apply(toggleTodo(todos, id));
  });

  todoList.addEventListener('keydown', (event) => {
    if (!(event.target instanceof HTMLLIElement) || (event.key !== 'Enter' && event.key !== ' '))
      return;
    const id = parseTodoId(event.target.dataset.id);
    if (id === null || !todoList.contains(event.target)) return;
    event.preventDefault();
    apply(toggleTodo(todos, id));
  });

  filterButtons.forEach((button) =>
    button.addEventListener('click', () => {
      if (!(button instanceof HTMLButtonElement)) return;
      const raw = button.dataset.filter;
      if (raw === 'all' || raw === 'active' || raw === 'done') {
        currentFilter = raw;
        render();
      }
    }),
  );

  if (clearButton instanceof HTMLButtonElement) {
    clearButton.addEventListener('click', () => apply(clearCompleted(todos)));
  }
  render();
}

initializeApp();
