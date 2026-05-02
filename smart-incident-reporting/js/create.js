/**
 * create.js
 * POST /incidents  (потрібен Bearer token)
 * Категорії завантажуються з GET /incidents і витягуються унікальні.
 * (окремого ендпоінту /categories немає, але seed дає: Water Leak, Power Outage, Noise Complaint)
 */

const CATEGORIES = ['Water Leak', 'Power Outage', 'Noise Complaint'];

document.addEventListener('DOMContentLoaded', () => {
  requireAuth();

  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    clearAuth();
    window.location.href = 'index.html';
  });

  // Заповнити select категорій
  const sel = document.getElementById('category');
  CATEGORIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    sel.appendChild(opt);
  });

  document.getElementById('submit-btn').addEventListener('click', handleSubmit);
});

async function handleSubmit() {
  const title       = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const category    = document.getElementById('category').value;
  const address     = document.getElementById('address').value.trim();

  if (!title)    { showError('Введіть назву інциденту'); return; }
  if (!category) { showError('Оберіть категорію'); return; }
  if (!address)  { showError('Введіть локацію'); return; }

  const btn = document.getElementById('submit-btn');
  btn.disabled = true;
  btn.textContent = 'Збереження...';
  clearError();

  try {
    await apiFetch('/incidents', {
      method: 'POST',
      body: JSON.stringify({ title, description, category, address })
    });

    window.location.href = 'dashboard.html';

  } catch (err) {
    showError(err.message);
    btn.disabled = false;
    btn.textContent = 'Create new incident';
  }
}

function showError(msg) {
  const el = document.getElementById('form-error');
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function clearError() {
  const el = document.getElementById('form-error');
  if (el) el.style.display = 'none';
}
