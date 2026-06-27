requireAuth();

document.getElementById('sidebarUser').textContent =
  localStorage.getItem('nad_user') || 'admin';

const showFeedback = (msg, success = true) => {
  const el = document.getElementById('saveFeedback');
  el.textContent = msg;
  el.className = `save-feedback ${success ? 'feedback-success' : 'feedback-error'} visible`;
  setTimeout(() => el.classList.remove('visible'), 3000);
};

const loadConfigs = async () => {
  try {
    const res = await fetch(`${API}/config`, { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    const configs = await res.json();

    configs.forEach(config => {
      const el = document.getElementById(`cfg-${config.key}`);
      if (!el) return;

      if (config.key === 'email.recipients') {
        el.value = Array.isArray(config.value)
          ? config.value.join(', ')
          : config.value;
      } else {
        el.value = config.value;
      }
    });
  } catch (err) {
    console.error('Config load error:', err);
  }
};

const saveConfig = async (key) => {
  const el = document.getElementById(`cfg-${key}`);
  const value = parseFloat(el.value);

  if (isNaN(value)) {
    showFeedback('Please enter a valid number.', false);
    return;
  }

  try {
    const res = await fetch(`${API}/config/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ value })
    });

    if (res.ok) showFeedback(`"${key}" updated successfully.`);
    else showFeedback('Failed to save. Try again.', false);
  } catch (err) {
    showFeedback('Connection error.', false);
  }
};

const saveEmailConfig = async () => {
  const el = document.getElementById('cfg-email.recipients');
  const raw = el.value;
  const emails = raw.split(',').map(e => e.trim()).filter(Boolean);

  if (!emails.length) {
    showFeedback('Enter at least one email address.', false);
    return;
  }

  try {
    const res = await fetch(`${API}/config/${encodeURIComponent('email.recipients')}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ value: emails })
    });

    if (res.ok) showFeedback('Email recipients updated successfully.');
    else showFeedback('Failed to save recipients.', false);
  } catch (err) {
    showFeedback('Connection error.', false);
  }
};

loadConfigs();