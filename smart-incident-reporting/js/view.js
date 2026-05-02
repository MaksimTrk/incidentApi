/**
 * view.js
 * GET  /incidents/:id         — завантажити інцидент
 * PATCH /incidents/:id/status — змінити статус (тільки Admin, flow: New→In Progress→Resolved)
 * PATCH /incidents/:id/comment — додати коментар (тільки User)
 */

let currentIncident = null;

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();

  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    clearAuth();
    window.location.href = 'index.html';
  });

  const id = getParam('id');
  if (!id) { window.location.href = 'dashboard.html'; return; }

  await loadIncident(id);
});

async function loadIncident(id) {
  try {
    const incident = await apiFetch(`/incidents/${id}`);
    currentIncident = incident;
    renderIncident(incident);
  } catch (err) {
    document.getElementById('incident-box').innerHTML =
      `<p class="empty-state" style="color:#c44;">Помилка: ${esc(err.message)}</p>`;
  }
}

function renderIncident(inc) {
  document.title = `${inc.title} — Smart Incident Reporting`;

  document.getElementById('view-title').textContent    = inc.title;
  document.getElementById('view-desc').textContent     = inc.description;
  document.getElementById('view-category').textContent = inc.category?.name || '—';
  document.getElementById('view-location').textContent = inc.location || '—';
  document.getElementById('view-date').textContent     = formatDate(inc.createdAt);

  // Статус
  const statusEl = document.getElementById('view-status');
  statusEl.innerHTML = '';

  if (isAdmin()) {
    // Admin бачить select тільки з наступним допустимим статусом
    const nextStatus = STATUS_NEXT[inc.status?.name];

    if (nextStatus) {
      // Поточний (disabled)
      const cur = document.createElement('option');
      cur.value = inc.status.name;
      cur.textContent = inc.status.name;
      cur.disabled = true;
      cur.selected = true;
      statusEl.appendChild(cur);

      // Наступний
      const nxt = document.createElement('option');
      nxt.value = nextStatus;
      nxt.textContent = nextStatus;
      statusEl.appendChild(nxt);

      statusEl.addEventListener('change', () => handleStatusChange(inc.id, statusEl.value));
      statusEl.style.display = '';
      document.getElementById('status-readonly')?.remove();
    } else {
      // Resolved — більше не можна міняти
      showStatusReadonly(inc.status?.name);
    }
  } else {
    // User — тільки читання
    showStatusReadonly(inc.status?.name);
  }

  renderComments(inc.comments || []);

  // Показати форму коментаря тільки для User (не Admin)
  const commentForm = document.getElementById('comment-form');
  if (commentForm) {
    commentForm.style.display = isAdmin() ? 'none' : 'block';
    document.getElementById('add-comment-btn')?.addEventListener('click', () => handleAddComment(inc.id));
  }
}

function showStatusReadonly(statusName) {
  const statusEl = document.getElementById('view-status');
  statusEl.style.display = 'none';

  const readonlyEl = document.getElementById('status-readonly');
  if (readonlyEl) {
    readonlyEl.textContent = statusName || '—';
  }
}

async function handleStatusChange(id, newStatus) {
  const statusEl = document.getElementById('view-status');
  statusEl.disabled = true;

  try {
    const updated = await apiFetch(`/incidents/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });
    currentIncident = updated;
    renderIncident(updated);
  } catch (err) {
    alert(`Помилка: ${err.message}`);
    // Повернути попереднє значення
    statusEl.value = currentIncident.status?.name;
    statusEl.disabled = false;
  }
}

async function handleAddComment(id) {
  const textarea = document.getElementById('comment-input');
  const content  = textarea?.value.trim();

  if (!content) { alert('Введіть текст коментаря'); return; }

  const btn = document.getElementById('add-comment-btn');
  btn.disabled = true;
  btn.textContent = 'Надсилання...';

  try {
    const updated = await apiFetch(`/incidents/${id}/comment`, {
      method: 'PATCH',
      body: JSON.stringify({ content })
    });
    textarea.value = '';
    renderComments(updated.comments || []);
  } catch (err) {
    alert(`Помилка: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Надіслати';
  }
}

function renderComments(comments) {
  const el = document.getElementById('comments-list');
  if (!comments.length) {
    el.innerHTML = '<p class="empty-state">Коментарів поки немає.</p>';
    return;
  }
  el.innerHTML = comments.map(c => `
    <div class="comment-box">
      <div class="comment-header">
        <span class="comment-author">${esc(c.author?.firstName)} ${esc(c.author?.lastName)}</span>
        <span class="comment-date">${formatDate(c.createdAt)}</span>
      </div>
      <p class="comment-text">${esc(c.content)}</p>
    </div>
  `).join('');
}
