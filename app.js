import {
  getUserProfile,
  createUserProfile,
  updateUserProfile,
  fetchTasks,
  createTask,
  updateTask,
  removeTask,
  removeCompletedTasks
} from './firestore-service.js';
import {
  subscribeAuthState,
  getCurrentUser,
  getUserProviderId,
  registerWithEmail,
  loginWithEmail,
  loginWithGoogle,
  resendVerificationEmail,
  reloadCurrentUser,
  sendPasswordReset,
  requestEmailChange,
  changeUserPassword,
  updateDisplayName,
  logout
} from './auth-service.js';
import {
  getInitials,
  setButtonLoading,
  showView,
  updateHeaderForAuth,
  bindPasswordToggles,
  showInlineAlert,
  hideInlineAlert
} from './auth-ui.js';

const DEFAULT_FEEDBACK_MSG = 'Por favor, digite uma tarefa antes de adicionar.';
const GENERIC_AUTH_ERROR = 'Não conseguimos concluir sua solicitação. Verifique suas informações e tente novamente.';

const state = {
  user: null,
  profile: null,
  tasks: [],
  filter: 'all',
  theme: document.documentElement.getAttribute('data-theme') || 'light',
  editingId: null,
  isReady: false,
  lastAuthView: 'view-login'
};

// DOM Elements (To-Do App)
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

// Formatters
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

// Theme Management
function applyThemeUI(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('elder_todo_theme', theme);
  } catch (_) {}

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
  if (state.user && state.profile && state.profile.consentAccepted) {
    try {
      await updateUserProfile(state.user.uid, { theme: nextTheme });
    } catch (err) {
      console.error('Erro ao salvar preferência de tema.');
    }
  }
}

// Profile View Population
function populateProfileView() {
  const user = state.user;
  const profile = state.profile;
  if (!user) return;

  const displayName = (profile && profile.name) || user.displayName || 'Usuário';
  const email = user.email || (profile && profile.email) || '';
  const photoURL = (profile && profile.photoURL) || user.photoURL;
  const providerId = getUserProviderId(user);

  const avatarEl = document.getElementById('profile-large-avatar');
  if (photoURL) {
    avatarEl.innerHTML = `<img src="${photoURL}" alt="Foto de ${displayName}" class="profile-avatar-img">`;
  } else {
    avatarEl.textContent = getInitials(displayName, email);
  }

  document.getElementById('profile-display-name').textContent = displayName;
  document.getElementById('profile-display-email').textContent = email;
  document.getElementById('profile-name-input').value = displayName;
  document.getElementById('profile-provider-badge').textContent =
    providerId === 'google.com' ? 'Provedor: Google' : 'Provedor: E-mail e senha';
  document.getElementById('profile-verified-badge').textContent =
    user.emailVerified ? 'E-mail verificado' : 'E-mail pendente';

  const creationTime = user.metadata && user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString('pt-BR')
    : '-';
  document.getElementById('profile-created-badge').textContent = `Criada em: ${creationTime}`;

  const passwordForm = document.getElementById('profile-password-form');
  const emailCurrentPass = document.getElementById('profile-email-current-pass');
  if (providerId === 'google.com') {
    passwordForm.classList.add('d-none');
    emailCurrentPass.classList.add('d-none');
  } else {
    passwordForm.classList.remove('d-none');
    emailCurrentPass.classList.remove('d-none');
  }
}

// Session & Route Protection
async function handleAuthSession(user) {
  state.user = user;
  state.tasks = [];
  state.isReady = false;

  if (!user) {
    state.profile = null;
    updateHeaderForAuth({ user: null, profile: null, isAuthenticated: false });
    showView(state.lastAuthView || 'view-login');
    render();
    return;
  }

  try {
    const profile = await getUserProfile(user.uid);
    state.profile = profile;

    if (!profile || !profile.consentAccepted) {
      updateHeaderForAuth({ user, profile, isAuthenticated: false });
      showView('view-consent');
      return;
    }

    const providerId = getUserProviderId(user);
    if (providerId === 'password' && !user.emailVerified) {
      updateHeaderForAuth({ user, profile, isAuthenticated: false });
      document.getElementById('verify-email-address').textContent = user.email || '';
      showView('view-verify-email');
      return;
    }

    if (profile.theme === 'dark' || profile.theme === 'light') {
      applyThemeUI(profile.theme);
    }

    updateHeaderForAuth({ user, profile, isAuthenticated: true });
    state.tasks = await fetchTasks(user.uid);
    state.isReady = true;
    showView('view-app');
    render();
  } catch (err) {
    console.error('Erro ao validar sessão.');
    updateHeaderForAuth({ user: null, profile: null, isAuthenticated: false });
    showView('view-auth-error');
  }
}

// Task Operations
async function addTask(rawTitle) {
  if (!state.isReady || !state.user) return false;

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
    await createTask(state.user.uid, newTask);
    state.tasks.unshift(newTask);
    clearFeedback();
    render();
    return true;
  } catch (err) {
    console.error('Erro ao cadastrar tarefa.');
    showFeedback('Erro ao salvar a tarefa. Tente novamente.');
    return false;
  }
}

async function toggleTask(id) {
  if (!state.isReady || !state.user) return;
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;

  const nextCompleted = !task.completed;
  try {
    await updateTask(state.user.uid, id, { completed: nextCompleted });
    task.completed = nextCompleted;
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao atualizar tarefa.');
    showFeedback('Erro ao atualizar a tarefa.');
  }
}

async function deleteTask(id) {
  if (!state.isReady || !state.user) return;
  try {
    await removeTask(state.user.uid, id);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (state.editingId === id) {
      state.editingId = null;
    }
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao excluir tarefa.');
    showFeedback('Erro ao excluir a tarefa.');
  }
}

async function updateTaskTitle(id, newTitle) {
  if (!state.isReady || !state.user) return;
  const trimmed = newTitle.trim();
  if (!trimmed) {
    state.editingId = null;
    render();
    return;
  }

  const task = state.tasks.find((t) => t.id === id);
  if (task && task.title !== trimmed) {
    try {
      await updateTask(state.user.uid, id, { title: trimmed });
      task.title = trimmed;
      clearFeedback();
    } catch (err) {
      console.error('Erro ao editar tarefa.');
      showFeedback('Erro ao atualizar o título da tarefa.');
    }
  }
  state.editingId = null;
  render();
}

async function clearCompleted() {
  if (!state.isReady || !state.user) return;
  const completedIds = state.tasks.filter((t) => t.completed).map((t) => t.id);
  if (completedIds.length === 0) return;

  try {
    await removeCompletedTasks(state.user.uid, completedIds);
    state.tasks = state.tasks.filter((t) => !t.completed);
    clearFeedback();
    render();
  } catch (err) {
    console.error('Erro ao limpar tarefas concluídas.');
    showFeedback('Erro ao remover tarefas concluídas.');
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
  if (state.filter === 'pending') return state.tasks.filter((t) => !t.completed);
  if (state.filter === 'completed') return state.tasks.filter((t) => t.completed);
  return state.tasks;
}

function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-card d-flex align-items-center justify-content-between gap-3${task.completed ? ' is-completed' : ''}`;
  li.dataset.id = task.id;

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

// Auth Event Bindings
function bindAuthEvents() {
  bindPasswordToggles();

  // Navigation between auth views
  document.getElementById('go-register-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-register';
    hideInlineAlert('register-alert');
    showView('view-register');
  });

  document.getElementById('go-login-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-login';
    hideInlineAlert('login-alert');
    showView('view-login');
  });

  document.getElementById('go-recovery-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-recovery';
    hideInlineAlert('recovery-alert');
    showView('view-recovery');
  });

  document.getElementById('recovery-back-login-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-login';
    showView('view-login');
  });

  document.getElementById('recovery-open-profile-btn').addEventListener('click', () => {
    if (state.user && state.profile && state.profile.consentAccepted) {
      populateProfileView();
      showView('view-profile');
    } else {
      showInlineAlert('recovery-alert', 'Faça login primeiro para alterar seu e-mail no perfil.', 'danger');
    }
  });

  document.getElementById('error-retry-btn').addEventListener('click', () => {
    showView(state.lastAuthView || 'view-login');
  });

  document.getElementById('error-login-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-login';
    showView('view-login');
  });

  document.getElementById('error-recovery-btn').addEventListener('click', () => {
    state.lastAuthView = 'view-recovery';
    showView('view-recovery');
  });

  // Login Form
  const loginForm = document.getElementById('login-form');
  const loginBtn = document.getElementById('login-submit-btn');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('login-alert');

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      showInlineAlert('login-alert', 'Preencha seu e-mail e senha para continuar.', 'danger');
      return;
    }

    setButtonLoading(loginBtn, true, 'Verificando seus dados...');
    try {
      await loginWithEmail(email, password);
      showInlineAlert('login-alert', 'Login realizado com sucesso!', 'success');
    } catch (err) {
      console.error('Falha interna no login.');
      showView('view-auth-error');
    } finally {
      setButtonLoading(loginBtn, false);
    }
  });

  // Register Form
  const registerForm = document.getElementById('register-form');
  const registerBtn = document.getElementById('register-submit-btn');
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('register-alert');

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;

    if (!name || !email || !password || !confirm) {
      showInlineAlert('register-alert', 'Preencha todos os campos obrigatórios.', 'danger');
      return;
    }
    if (password.length < 6) {
      showInlineAlert('register-alert', 'A senha deve ter pelo menos 6 caracteres.', 'danger');
      return;
    }
    if (password !== confirm) {
      showInlineAlert('register-alert', 'As senhas informadas não coincidem.', 'danger');
      return;
    }

    setButtonLoading(registerBtn, true, 'Criando sua conta...');
    try {
      const { verificationEmailSent } = await registerWithEmail({ name, email, password });
      if (!verificationEmailSent) {
        showInlineAlert(
          'verify-alert',
          'Não foi possível enviar o e-mail de confirmação agora. Use o botão abaixo para tentar novamente.',
          'danger'
        );
      }
    } catch (err) {
      console.error('Falha interna no cadastro.');
      showView('view-auth-error');
    } finally {
      setButtonLoading(registerBtn, false);
    }
  });

  // Google Sign-In
  const handleGoogleAuth = async (btn) => {
    setButtonLoading(btn, true, 'Conectando com Google...');
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Falha interna na autenticação Google.');
      showView('view-auth-error');
    } finally {
      setButtonLoading(btn, false);
    }
  };

  document.getElementById('google-login-btn').addEventListener('click', (e) => {
    handleGoogleAuth(e.currentTarget);
  });
  document.getElementById('google-register-btn').addEventListener('click', (e) => {
    handleGoogleAuth(e.currentTarget);
  });

  // Consent View
  const consentCheckbox = document.getElementById('consent-checkbox');
  const consentAcceptBtn = document.getElementById('consent-accept-btn');
  consentCheckbox.addEventListener('change', () => {
    consentAcceptBtn.disabled = !consentCheckbox.checked;
  });

  consentAcceptBtn.addEventListener('click', async () => {
    const user = getCurrentUser();
    if (!user || !consentCheckbox.checked) return;

    setButtonLoading(consentAcceptBtn, true, 'Salvando consentimento...');
    try {
      await createUserProfile(user.uid, {
        name: user.displayName || 'Usuário',
        email: user.email || '',
        photoURL: user.photoURL || null,
        provider: getUserProviderId(user),
        theme: state.theme
      });
      await handleAuthSession(user);
    } catch (err) {
      console.error('Erro ao registrar consentimento.');
      showInlineAlert('consent-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(consentAcceptBtn, false);
    }
  });

  document.getElementById('consent-decline-btn').addEventListener('click', async () => {
    await logout();
  });

  // Verify Email View
  const verifyResendBtn = document.getElementById('verify-resend-btn');
  verifyResendBtn.addEventListener('click', async () => {
    hideInlineAlert('verify-alert');
    setButtonLoading(verifyResendBtn, true, 'Enviando e-mail de confirmação...');
    try {
      await resendVerificationEmail();
      showInlineAlert(
        'verify-alert',
        'E-mail enviado com sucesso! Verifique sua caixa de entrada e também a pasta de spam.',
        'success'
      );
    } catch (err) {
      console.error('Erro ao reenviar verificação.');
      showInlineAlert('verify-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(verifyResendBtn, false);
    }
  });

  const verifyCheckBtn = document.getElementById('verify-check-btn');
  verifyCheckBtn.addEventListener('click', async () => {
    hideInlineAlert('verify-alert');
    setButtonLoading(verifyCheckBtn, true, 'Verificando status...');
    try {
      const refreshed = await reloadCurrentUser();
      if (refreshed && refreshed.emailVerified) {
        await handleAuthSession(refreshed);
      } else {
        showInlineAlert(
          'verify-alert',
          'Seu e-mail ainda não foi confirmado. Clique no link enviado para sua caixa de entrada.',
          'danger'
        );
      }
    } catch (err) {
      console.error('Erro ao verificar status do e-mail.');
      showInlineAlert('verify-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(verifyCheckBtn, false);
    }
  });

  document.getElementById('verify-logout-btn').addEventListener('click', async () => {
    await logout();
  });

  // Password Recovery
  const recoveryForm = document.getElementById('recovery-form');
  const recoveryBtn = document.getElementById('recovery-submit-btn');
  recoveryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('recovery-alert');
    const email = document.getElementById('recovery-email').value.trim();
    if (!email) {
      showInlineAlert('recovery-alert', 'Informe seu e-mail cadastrado.', 'danger');
      return;
    }

    setButtonLoading(recoveryBtn, true, 'Enviando instruções de recuperação...');
    try {
      await sendPasswordReset(email);
      showInlineAlert(
        'recovery-alert',
        'Se existir uma conta associada a esse e-mail, você receberá as instruções para redefinir sua senha. Verifique também a pasta de spam ou lixo eletrônico.',
        'success'
      );
    } catch (err) {
      console.error('Erro interno na recuperação de senha.');
      showInlineAlert(
        'recovery-alert',
        'Se existir uma conta associada a esse e-mail, você receberá as instruções para redefinir sua senha. Verifique também a pasta de spam ou lixo eletrônico.',
        'success'
      );
    } finally {
      setButtonLoading(recoveryBtn, false);
    }
  });

  // Profile View
  document.getElementById('open-profile-btn').addEventListener('click', () => {
    if (!state.user) return;
    hideInlineAlert('profile-alert');
    populateProfileView();
    showView('view-profile');
  });

  document.getElementById('profile-back-app-btn').addEventListener('click', () => {
    showView('view-app');
  });

  document.getElementById('profile-name-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('profile-alert');
    const name = document.getElementById('profile-name-input').value.trim();
    if (!name) {
      showInlineAlert('profile-alert', 'Informe um nome válido.', 'danger');
      return;
    }

    const btn = document.getElementById('profile-name-save-btn');
    setButtonLoading(btn, true, 'Salvando...');
    try {
      await updateDisplayName(name);
      await updateUserProfile(state.user.uid, { name });
      if (state.profile) state.profile.name = name;
      updateHeaderForAuth({ user: state.user, profile: state.profile, isAuthenticated: true });
      populateProfileView();
      showInlineAlert('profile-alert', 'Nome atualizado com sucesso!', 'success');
    } catch (err) {
      console.error('Erro ao atualizar nome.');
      showInlineAlert('profile-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('profile-email-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('profile-alert');
    const newEmail = document.getElementById('profile-new-email').value.trim();
    const currentPassword = document.getElementById('profile-email-current-pass').value;
    if (!newEmail) {
      showInlineAlert('profile-alert', 'Informe o novo endereço de e-mail.', 'danger');
      return;
    }

    const btn = document.getElementById('profile-email-save-btn');
    setButtonLoading(btn, true, 'Enviando confirmação...');
    try {
      await requestEmailChange({ currentPassword, newEmail });
      showInlineAlert(
        'profile-alert',
        'Enviamos um link de confirmação para o novo e-mail. Após confirmar, o endereço será atualizado.',
        'success'
      );
      document.getElementById('profile-email-form').reset();
    } catch (err) {
      console.error('Erro ao solicitar alteração de e-mail.');
      showInlineAlert('profile-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('profile-password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideInlineAlert('profile-alert');
    const currentPassword = document.getElementById('profile-current-password').value;
    const newPassword = document.getElementById('profile-new-password').value;

    if (!currentPassword || newPassword.length < 6) {
      showInlineAlert('profile-alert', 'Informe a senha atual e uma nova senha com pelo menos 6 caracteres.', 'danger');
      return;
    }

    const btn = document.getElementById('profile-password-save-btn');
    setButtonLoading(btn, true, 'Atualizando...');
    try {
      await changeUserPassword({ currentPassword, newPassword });
      showInlineAlert('profile-alert', 'Senha atualizada com sucesso!', 'success');
      document.getElementById('profile-password-form').reset();
    } catch (err) {
      console.error('Erro ao atualizar senha.');
      showInlineAlert('profile-alert', GENERIC_AUTH_ERROR, 'danger');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.getElementById('profile-logout-btn').addEventListener('click', async () => {
    await logout();
  });
}

// App Event Listeners
function bindAppEvents() {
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
function init() {
  els.currentDate.textContent = formatHeaderDate();
  applyThemeUI(state.theme);
  bindAuthEvents();
  bindAppEvents();

  subscribeAuthState((user) => {
    handleAuthSession(user);
  });
}

init();
