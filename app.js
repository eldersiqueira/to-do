import {
  fetchTasks,
  createTask,
  updateTask,
  removeTask,
  removeCompletedTasks,
  fetchTheme,
  saveThemePreference,
  migrateLocalStorageData
} from './firestore-service.js';

const DEFAULT_FEEDBACK_MSG = 'Por favor, digite uma tarefa antes de adicionar.';

const state = {
  tasks: [],
  filter: 'all',
  theme: 'light',
  editingId: null,
  isReady: false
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

function showFeedback(message) {
  els.composerFeedback.textContent = message;
  els.composerFeedback.classList.remove('d-none');
}

function clearFeedback() {
  els.composerFeedback.textContent = DEFAULT_FEEDBACK_MSG;
  els.composerFeedback.classList.add('d-none');
  els.taskInput.classList.remove('is-invalid');
}

function formatFirestoreError(err, fallbackMsg) {
  if (err && err.code === 'permission-denied') {
    return 'Permissão negada no Firestore. Verifique as regras de segurança do banco.';
  }
  if (err && err.code === 'unavailable') {
    return 'Sem conexão com o Firestore. Verifique sua internet e tente novamente.';
  }
  return fallbackMsg;
}

// Theme Management
function applyThemeUI(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    els.themeIcon.className = 'bi bi-sun';
    els.themeLabel.textContent = 'Claro';
  } else {
    els.themeIcon.className = 'bi bi-moon';
    els.themeLabel.textContent = 'Escuro';
  }
}

async function toggleTheme() {
  const nextTheme = state.theme === 'light' ? 'dark' : 'light';
  applyThemeUI(nextTheme);
  try {
    await saveThemePreference(nextTheme);
  } catch (err) {
    console.error('Erro ao salvar tema no Firestore:', err);
    showFeedback(formatFirestoreError(err, 'Não foi possível salvar a preferência de tema na nuvem.'));
  }
}

// Task Operations
async function addTask(rawTitle) {
  if (!state.isReady) return false;

  const title = rawTitle.trim();
  if (!title) {
    els.taskInput.classList.add('is-invalid');
    showFeedback(DEFAULT_FEEDBACK_MSG);
    els.taskInput.focus();
    return false;
  }

  const newTask = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    completed: false,
    createdAt: formatTime(),
    createdAtTimestamp: Date.now()
  };

  try {
    await createTask(newTask);
    state.tasks.unshift(newTask);
    clearFeedback();
    render();
    return true;
  } catch (err) {
    console.error('Erro ao cadastrar tarefa no Firestore:', err);
    showFeedback(formatFirestoreError(err, 'Erro ao salvar a tarefa no Firestore. Tente novamente.'));
    return false;
  }
}

async function toggleTask(id) {
  if (!state.isReady) return;
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;

  const nextCompleted = !task.completed;
  try {
    await updateTask(id, { completed: nextCompleted });
    task.completed = nextCompleted;
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao atualizar status da tarefa no Firestore:', err);
    showFeedback(formatFirestoreError(err, 'Erro ao atualizar a tarefa no Firestore.'));
  }
}

async function deleteTask(id) {
  if (!state.isReady) return;
  try {
    await removeTask(id);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (state.editingId === id) {
      state.editingId = null;
    }
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao excluir tarefa no Firestore:', err);
    showFeedback(formatFirestoreError(err, 'Erro ao excluir a tarefa no Firestore.'));
  }
}

async function updateTaskTitle(id, newTitle) {
  if (!state.isReady) return;
  const trimmed = newTitle.trim();
  if (!trimmed) {
    state.editingId = null;
    render();
    return;
  }

  const task = state.tasks.find((t) => t.id === id);
  if (task && task.title !== trimmed) {
    try {
      await updateTask(id, { title: trimmed });
      task.title = trimmed;
      clearFeedback();
    } catch (err) {
      console.error('Erro ao editar tarefa no Firestore:', err);
      showFeedback(formatFirestoreError(err, 'Erro ao atualizar o título da tarefa no Firestore.'));
    }
  }
  state.editingId = null;
  render();
}

async function clearCompleted() {
  if (!state.isReady) return;
  const completedIds = state.tasks.filter((t) => t.completed).map((t) => t.id);
  if (completedIds.length === 0) return;

  try {
    await removeCompletedTasks(completedIds);
    state.tasks = state.tasks.filter((t) => !t.completed);
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao limpar tarefas concluídas no Firestore:', err);
    showFeedback(formatFirestoreError(err, 'Erro ao remover tarefas concluídas no Firestore.'));
  }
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

  els.taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const added = await addTask(els.taskInput.value);
    if (added) {
      els.taskInput.value = '';
      clearFeedback();
    }
  });

  els.taskInput.addEventListener('input', () => {
    if (els.taskInput.value.trim()) {
      clearFeedback();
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
async function init() {
  els.currentDate.textContent = formatHeaderDate();
  bindEvents();

  try {
    await migrateLocalStorageData();
    const [tasks, savedTheme] = await Promise.all([fetchTasks(), fetchTheme()]);
    state.tasks = tasks;
    if (savedTheme === 'dark' || savedTheme === 'light') {
      applyThemeUI(savedTheme);
    } else {
      applyThemeUI(state.theme);
    }
    state.isReady = true;
  } catch (err) {
    console.error('Erro ao inicializar dados do Firestore:', err);
    applyThemeUI(state.theme);
    state.isReady = true;
    showFeedback(formatFirestoreError(err, 'Erro ao conectar com o Cloud Firestore.'));
  }

  render();
}

init();
