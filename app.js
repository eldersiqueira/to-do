(() => {
  'use strict';

  const STORAGE_KEYS = {
    TASKS: 'elder_todo_tasks',
    THEME: 'elder_todo_theme'
  };

  const state = {
    tasks: [],
    filter: 'all',
    theme: 'light',
    editingId: null
  };

  // DOM Elements
  const els = {
    currentDate: document.getElementById('current-date'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon'),
    themeLabel: document.getElementById('theme-label'),
    taskForm: document.getElementById('task-form'),
    taskInput: document.getElementById('task-input'),
    composerFeedback: document.getElementById('composer-feedback'),
    pendingBadge: document.getElementById('pending-badge'),
    filterButtons: document.querySelectorAll('.filter-btn'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyCtaBtn: document.getElementById('empty-cta-btn'),
    listFooter: document.getElementById('list-footer'),
    completedCount: document.getElementById('completed-count'),
    clearCompletedBtn: document.getElementById('clear-completed-btn')
  };

  // Format current date as "sáb, 05 de dez."
  function formatHeaderDate(date = new Date()) {
    const weekday = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    const day = String(date.getDate()).padStart(2, '0');
    const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    return `${weekday}, ${day} de ${month}.`;
  }

  function formatTime(date = new Date()) {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  // Persistence
  function loadState() {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) {
          state.tasks = parsed;
        }
      }
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        state.theme = savedTheme;
      }
    } catch (err) {
      console.error('Erro ao carregar dados do localStorage:', err);
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
    } catch (err) {
      console.error('Erro ao salvar tarefas no localStorage:', err);
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch (err) {
      console.error('Erro ao salvar tema no localStorage:', err);
    }
  }

  // Theme Management
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      els.themeIcon.className = 'bi bi-sun';
      els.themeLabel.textContent = 'Claro';
    } else {
      els.themeIcon.className = 'bi bi-moon';
      els.themeLabel.textContent = 'Escuro';
    }
    saveTheme(theme);
  }

  function toggleTheme() {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
  }

  // Task Operations
  function addTask(rawTitle) {
    const title = rawTitle.trim();
    if (!title) {
      els.taskInput.classList.add('is-invalid');
      els.composerFeedback.classList.remove('d-none');
      els.taskInput.focus();
      return false;
    }

    const newTask = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      completed: false,
      createdAt: formatTime()
    };

    state.tasks.unshift(newTask);
    saveTasks();
    render();
    return true;
  }

  function toggleTask(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (state.editingId === id) {
      state.editingId = null;
    }
    saveTasks();
    render();
  }

  function updateTaskTitle(id, newTitle) {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      state.editingId = null;
      render();
      return;
    }
    const task = state.tasks.find((t) => t.id === id);
    if (task) {
      task.title = trimmed;
      saveTasks();
    }
    state.editingId = null;
    render();
  }

  function clearCompleted() {
    state.tasks = state.tasks.filter((t) => !t.completed);
    saveTasks();
    render();
  }

  function setFilter(filter) {
    state.filter = filter;
    els.filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    render();
  }

  // Rendering
  function getFilteredTasks() {
    if (state.filter === 'pending') {
      return state.tasks.filter((t) => !t.completed);
    }
    if (state.filter === 'completed') {
      return state.tasks.filter((t) => t.completed);
    }
    return state.tasks;
  }

  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-card d-flex align-items-center justify-content-between gap-3${task.completed ? ' is-completed' : ''}`;
    li.dataset.id = task.id;

    // Left: Checkbox + Content
    const leftWrap = document.createElement('div');
    leftWrap.className = 'd-flex align-items-center gap-3 flex-grow-1 min-w-0';

    const checkbox = document.createElement('button');
    checkbox.type = 'button';
    checkbox.className = `task-checkbox${task.completed ? ' checked' : ''}`;
    checkbox.setAttribute('aria-label', task.completed ? 'Marcar como pendente' : 'Marcar como concluída');
    checkbox.setAttribute('aria-pressed', String(task.completed));
    if (task.completed) {
      checkbox.innerHTML = '<i class="bi bi-check-lg" aria-hidden="true"></i>';
    }
    checkbox.addEventListener('click', () => toggleTask(task.id));

    const contentWrap = document.createElement('div');
    contentWrap.className = 'flex-grow-1 min-w-0';

    if (state.editingId === task.id) {
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'task-edit-input';
      editInput.value = task.title;
      editInput.maxLength = 180;
      editInput.setAttribute('aria-label', 'Editar título da tarefa');

      let cancelled = false;
      editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          updateTaskTitle(task.id, editInput.value);
        } else if (e.key === 'Escape') {
          cancelled = true;
          state.editingId = null;
          render();
        }
      });

      editInput.addEventListener('blur', () => {
        if (!cancelled) {
          updateTaskTitle(task.id, editInput.value);
        }
      });

      contentWrap.appendChild(editInput);
      requestAnimationFrame(() => {
        editInput.focus();
        editInput.select();
      });
    } else {
      const titleEl = document.createElement('div');
      titleEl.className = 'task-title';
      titleEl.textContent = task.title;
      titleEl.title = 'Clique duas vezes para editar';
      titleEl.addEventListener('dblclick', () => {
        state.editingId = task.id;
        render();
      });

      const metaEl = document.createElement('div');
      metaEl.className = 'task-meta font-mono';
      metaEl.textContent = `${task.completed ? 'Concluída' : 'Pendente'} • ${task.createdAt}`;

      contentWrap.appendChild(titleEl);
      contentWrap.appendChild(metaEl);
    }

    leftWrap.appendChild(checkbox);
    leftWrap.appendChild(contentWrap);

    // Right: Status Pill + Edit + Delete
    const rightWrap = document.createElement('div');
    rightWrap.className = 'd-flex align-items-center gap-2 flex-shrink-0';

    if (!task.completed) {
      const pill = document.createElement('span');
      pill.className = 'status-pill';
      pill.textContent = 'Ativa';
      rightWrap.appendChild(pill);
    }

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'task-action-btn';
    editBtn.setAttribute('aria-label', 'Editar tarefa');
    editBtn.innerHTML = '<i class="bi bi-pencil" aria-hidden="true"></i>';
    editBtn.addEventListener('click', () => {
      state.editingId = task.id;
      render();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'task-action-btn task-delete-btn';
    deleteBtn.setAttribute('aria-label', 'Excluir tarefa');
    deleteBtn.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    rightWrap.appendChild(editBtn);
    rightWrap.appendChild(deleteBtn);

    li.appendChild(leftWrap);
    li.appendChild(rightWrap);

    return li;
  }

  function render() {
    const pendingTotal = state.tasks.filter((t) => !t.completed).length;
    const completedTotal = state.tasks.filter((t) => t.completed).length;
    const filteredTasks = getFilteredTasks();

    els.pendingBadge.textContent = `${pendingTotal} ${pendingTotal === 1 ? 'pendente' : 'pendentes'}`;
    els.completedCount.textContent = `${completedTotal} ${completedTotal === 1 ? 'concluída' : 'concluídas'}`;

    els.taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
      els.emptyState.classList.remove('d-none');
    } else {
      els.emptyState.classList.add('d-none');
      const fragment = document.createDocumentFragment();
      filteredTasks.forEach((task) => {
        fragment.appendChild(createTaskElement(task));
      });
      els.taskList.appendChild(fragment);
    }

    if (state.tasks.length > 0) {
      els.listFooter.classList.remove('d-none');
      els.clearCompletedBtn.classList.toggle('d-none', completedTotal === 0);
    } else {
      els.listFooter.classList.add('d-none');
    }
  }

  // Event Listeners
  function bindEvents() {
    els.themeToggle.addEventListener('click', toggleTheme);

    els.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (addTask(els.taskInput.value)) {
        els.taskInput.value = '';
        els.taskInput.classList.remove('is-invalid');
        els.composerFeedback.classList.add('d-none');
      }
    });

    els.taskInput.addEventListener('input', () => {
      if (els.taskInput.value.trim()) {
        els.taskInput.classList.remove('is-invalid');
        els.composerFeedback.classList.add('d-none');
      }
    });

    els.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });

    els.emptyCtaBtn.addEventListener('click', () => {
      els.taskInput.focus();
    });

    els.clearCompletedBtn.addEventListener('click', clearCompleted);
  }

  // Init
  function init() {
    els.currentDate.textContent = formatHeaderDate();
    loadState();
    applyTheme(state.theme);
    bindEvents();
    render();
  }

  init();
})();
