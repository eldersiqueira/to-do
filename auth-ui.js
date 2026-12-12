export function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function setButtonLoading(btn, isLoading, loadingText, defaultHtml) {
  if (!btn) return;
  if (isLoading) {
    if (!btn.dataset.defaultHtml) {
      btn.dataset.defaultHtml = defaultHtml || btn.innerHTML;
    }
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span><span>${loadingText}</span>`;
  } else {
    btn.disabled = false;
    if (btn.dataset.defaultHtml) {
      btn.innerHTML = btn.dataset.defaultHtml;
    }
  }
}

export function showView(viewId) {
  const views = [
    'view-login',
    'view-register',
    'view-consent',
    'view-verify-email',
    'view-recovery',
    'view-auth-error',
    'view-profile',
    'view-app'
  ];

  views.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.toggle('d-none', id !== viewId);
    }
  });
}

export function updateHeaderForAuth({ user, profile, isAuthenticated }) {
  const headerProfileWrap = document.getElementById('header-profile-wrap');
  const headerUserName = document.getElementById('header-user-name');
  const headerUserAvatar = document.getElementById('header-user-avatar');

  if (!headerProfileWrap) return;

  if (!isAuthenticated || !user) {
    headerProfileWrap.classList.add('d-none');
    return;
  }

  headerProfileWrap.classList.remove('d-none');
  const displayName = (profile && profile.name) || user.displayName || user.email || 'Usuário';
  if (headerUserName) {
    headerUserName.textContent = displayName;
  }

  if (headerUserAvatar) {
    const photoURL = (profile && profile.photoURL) || user.photoURL;
    if (photoURL) {
      headerUserAvatar.innerHTML = `<img src="${photoURL}" alt="Foto de ${displayName}" class="profile-avatar-img">`;
    } else {
      headerUserAvatar.textContent = getInitials(displayName, user.email);
    }
  }
}

export function bindPasswordToggles() {
  document.querySelectorAll('.password-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = document.getElementById(targetId);
      const icon = btn.querySelector('i');
      if (!input) return;

      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      if (icon) {
        icon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
      }
    });
  });
}

export function showInlineAlert(elId, message, type = 'danger') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = `auth-alert auth-alert-${type} mt-3`;
  el.classList.remove('d-none');
}

export function hideInlineAlert(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.add('d-none');
  el.textContent = '';
}
