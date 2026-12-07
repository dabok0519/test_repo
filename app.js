(function () {
  'use strict';

  const STORAGE_KEY = 'todo_app_items_v1';

  const EMPTY_MESSAGES = {
    all: '등록된 할 일이 없습니다. 위 입력창에 할 일을 추가해 보세요.',
    active: '진행 중인 할 일이 없습니다.',
    completed: '완료된 할 일이 없습니다.'
  };

  let todos = loadTodos();
  let currentFilter = 'all';

  const formEl = document.getElementById('todo-form');
  const inputEl = document.getElementById('todo-input');
  const errorEl = document.getElementById('todo-error');
  const countEl = document.getElementById('todo-count');
  const listEl = document.getElementById('todo-list');
  const emptyEl = document.getElementById('todo-empty');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function loadTodos() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((item) => item && typeof item.text === 'string' && item.text.trim().length > 0)
        .map((item) => ({
          id: typeof item.id === 'string' && item.id ? item.id : generateId(),
          text: item.text.trim(),
          completed: Boolean(item.completed),
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now()
        }));
    } catch (_error) {
      return [];
    }
  }

  function saveTodos() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (_error) {
      showError('브라우저 저장소에 변경 사항을 저장하지 못했습니다.');
    }
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearError() {
    if (!errorEl.hidden) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function addTodo(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      showError('할 일 내용을 입력해 주세요.');
      inputEl.focus();
      return false;
    }

    clearError();
    todos.push({
      id: generateId(),
      text: trimmed,
      completed: false,
      createdAt: Date.now()
    });
    saveTodos();
    render();
    return true;
  }

  function toggleTodo(id) {
    let updated = false;
    todos = todos.map((todo) => {
      if (todo.id !== id) {
        return todo;
      }
      updated = true;
      return Object.assign({}, todo, { completed: !todo.completed });
    });

    if (updated) {
      saveTodos();
      render();
    }
  }

  function deleteTodo(id) {
    const nextTodos = todos.filter((todo) => todo.id !== id);
    if (nextTodos.length === todos.length) {
      return;
    }
    todos = nextTodos;
    saveTodos();
    render();
  }

  function setFilter(filter) {
    if (!Object.prototype.hasOwnProperty.call(EMPTY_MESSAGES, filter)) {
      return;
    }
    currentFilter = filter;
    filterBtns.forEach((btn) => {
      const isActive = btn.dataset.filter === currentFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    render();
  }

  function getFilteredTodos() {
    if (currentFilter === 'active') {
      return todos.filter((todo) => !todo.completed);
    }
    if (currentFilter === 'completed') {
      return todos.filter((todo) => todo.completed);
    }
    return todos;
  }

  function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = todo.completed ? 'todo-item completed' : 'todo-item';
    li.dataset.id = todo.id;

    const label = document.createElement('label');
    label.className = 'todo-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `${todo.text} 완료 체크`);
    checkbox.addEventListener('change', function () {
      toggleTodo(todo.id);
    });

    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    // Use textContent so user-entered HTML/scripts are rendered safely as plain text.
    textSpan.textContent = todo.text;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'todo-delete-btn';
    deleteBtn.textContent = '삭제';
    deleteBtn.setAttribute('aria-label', `${todo.text} 삭제`);
    deleteBtn.addEventListener('click', function () {
      deleteTodo(todo.id);
    });

    label.appendChild(checkbox);
    label.appendChild(textSpan);
    li.appendChild(label);
    li.appendChild(deleteBtn);

    return li;
  }

  function render() {
    const totalCount = todos.length;
    const completedCount = todos.filter((todo) => todo.completed).length;
    countEl.textContent = `전체 ${totalCount}개 · 완료 ${completedCount}개`;

    const visibleTodos = getFilteredTodos();
    listEl.replaceChildren();

    if (visibleTodos.length === 0) {
      emptyEl.textContent = EMPTY_MESSAGES[currentFilter];
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    const fragment = document.createDocumentFragment();
    visibleTodos.forEach((todo) => {
      fragment.appendChild(createTodoElement(todo));
    });
    listEl.appendChild(fragment);
  }

  formEl.addEventListener('submit', function (event) {
    event.preventDefault();
    if (addTodo(inputEl.value)) {
      inputEl.value = '';
      inputEl.focus();
    }
  });

  inputEl.addEventListener('input', function () {
    if (inputEl.value.trim().length > 0) {
      clearError();
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', function () {
      setFilter(btn.dataset.filter);
    });
  });

  render();
})();
