(async function () {
  // helpers
  function el(id) { return document.getElementById(id); }
  function createUserNode(u) {
    const div = document.createElement('div');
    div.className = 'user';
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = (u.name || u.email || 'U').slice(0,1).toUpperCase();
    const info = document.createElement('div');
    info.style.flex = '1';
    info.innerHTML = `<div style="font-weight:600">${escapeHtml(u.name || u.email)}</div><div style="font-size:12px;color:#666">${escapeHtml(u.email || '')}</div>`;
    const status = document.createElement('div');
    status.className = 'status ' + (u.status === 'Disponible' ? 'disponible' : 'ocupado');
    status.textContent = u.status;
    div.appendChild(avatar);
    div.appendChild(info);
    div.appendChild(status);
    return div;
  }
  function escapeHtml(s) {
    if (!s) return '';
    return s.replace(/[&<>"'\/]/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;'}[c];
    });
  }

  const loginLink = el('login-link');
  const logoutBtn = el('logout-btn');
  const main = el('main');
  const meInfo = el('me-info');
  const toggleBtn = el('toggle-btn');
  const usersDiv = el('users');

  // check if logged in by calling /api/profile
  async function fetchProfile() {
    try {
      const r = await fetch('/api/profile', { credentials: 'same-origin' });
      if (!r.ok) throw new Error('not auth');
      const data = await r.json();
      return data.user;
    } catch (e) {
      return null;
    }
  }

  const me = await fetchProfile();
  if (!me) {
    // not logged
    main.style.display = 'none';
    loginLink.style.display = 'inline-block';
    logoutBtn.style.display = 'none';
    // still show public users
    try {
      const r = await fetch('/api/users');
      const j = await r.json();
      usersDiv.innerHTML = '';
      j.users.forEach(u => usersDiv.appendChild(createUserNode(u)));
    } catch (e) {}
    return;
  }

  // logged in
  loginLink.style.display = 'none';
  logoutBtn.style.display = 'inline-block';
  main.style.display = 'block';
  meInfo.innerHTML = `<strong>${escapeHtml(me.name || me.email)}</strong> — Estado: <span id="my-state">${me.status}</span>`;

  toggleBtn.addEventListener('click', async () => {
    toggleBtn.disabled = true;
    try {
      const res = await fetch('/api/toggle-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin'
      });
      const j = await res.json();
      if (res.ok) {
        document.getElementById('my-state').textContent = j.user.status;
      } else {
        alert('Error: ' + (j.error || ''));
      }
    } catch (e) {
      alert('Error toggling status');
    } finally {
      toggleBtn.disabled = false;
    }
  });

  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/';
  });

  // connect socket.io
  const socket = io({ transports: ['websocket'] });

  socket.on('connect_error', (err) => {
    console.error('Socket connect error', err);
  });

  socket.on('users:update', (list) => {
    usersDiv.innerHTML = '';
    list.forEach(u => {
      usersDiv.appendChild(createUserNode(u));
    });
    // update my state on page if included
    const mine = list.find(x => x.id === me.id);
    if (mine) {
      document.getElementById('my-state').textContent = mine.status;
    }
  });

})();
