// MenuCraft client-side interactivity
(function () {
  'use strict';

  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';

  // Theme
  function applyTheme(theme) {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    localStorage.setItem('menucraft-theme', theme);
  }

  function initTheme() {
    const saved = localStorage.getItem('menucraft-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  window.toggleTheme = function () {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(isDark ? 'light' : 'dark');
  };

  initTheme();

  // Toast
  function showToast(message, tone = 'ok') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${tone}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(120%)';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  window.showToast = showToast;

  // Update plate badges across the page
  function updatePlateUI(count) {
    document.querySelectorAll('.plate-count-badge').forEach(el => {
      el.textContent = count;
      if (count > 0) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
    document.querySelectorAll('.plate-tab-label').forEach(el => {
      el.textContent = count > 0 ? `Plate (${count})` : 'Plate';
    });
  }

  async function plateAction(action, id, extra = {}) {
    const form = new FormData();
    form.append('action', action);
    form.append('id', id);
    form.append('csrf_token', csrfToken);
    if (extra.qty !== undefined) form.append('qty', extra.qty);

    try {
      const res = await fetch('plate.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: form,
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.message || 'Something went wrong', 'error');
        return false;
      }
      if (typeof data.count === 'number') {
        updatePlateUI(data.count);
      }
      return data;
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
      return false;
    }
  }

  window.addToPlate = async function (id, name, button) {
    if (button) {
      button.disabled = true;
      const original = button.innerHTML;
      button.innerHTML = '<span>Adding…</span>';
      const data = await plateAction('add', id);
      button.disabled = false;
      button.innerHTML = original;
      if (data) {
        showToast(`${name} added to plate`);
      }
    } else {
      const data = await plateAction('add', id);
      if (data) showToast(`${name} added to plate`);
    }
  };

  window.updatePlateQty = async function (id, qty, button) {
    if (qty < 0) qty = 0;
    if (qty > 20) qty = 20;
    if (button) button.disabled = true;
    const data = await plateAction('update', id, { qty });
    if (button) button.disabled = false;
    if (data && qty === 0) {
      const card = button?.closest('article');
      if (card) card.remove();
      if (data.count === 0) location.reload();
    } else if (data) {
      const qtySpan = button?.parentElement?.querySelector('span');
      if (qtySpan) qtySpan.textContent = qty;
    }
  };

  window.removeFromPlate = async function (id, button) {
    if (button) button.disabled = true;
    const data = await plateAction('remove', id);
    if (data) {
      const card = button?.closest('article');
      if (card) card.remove();
      showToast('Removed from plate');
      if (data.count === 0) location.reload();
    }
  };

  // Kitchen stock toggle
  window.toggleStock = async function (id, name, button) {
    const currentlyOn = button.getAttribute('aria-pressed') === 'true';
    const newState = currentlyOn ? 0 : 1;
    button.disabled = true;

    const form = new FormData();
    form.append('id', id);
    form.append('is_available', newState);
    form.append('csrf_token', csrfToken);

    try {
      const res = await fetch('stock.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: form,
      });
      const data = await res.json();
      if (!data.ok) {
        showToast(data.message || 'Could not update stock', 'error');
        button.disabled = false;
        return;
      }

      // Update UI
      const isAvail = data.is_available === 1 || data.is_available === true;
      button.setAttribute('aria-pressed', isAvail ? 'true' : 'false');
      button.className = button.className.replace(/border-pine bg-pine|border-line bg-card/g, '');
      button.classList.add(isAvail ? 'border-pine' : 'border-line', isAvail ? 'bg-pine' : 'bg-card');

      const dot = button.querySelector('.stock-dot');
      if (dot) {
        dot.className = `stock-dot flex h-9 w-9 items-center justify-center rounded-full shadow-md font-extrabold text-xs transition-all duration-200 ${isAvail ? 'ml-auto bg-white text-pine' : 'ml-0 bg-ink text-canvas'}`;
        dot.textContent = isAvail ? 'ON' : 'OFF';
      }

      const label = document.getElementById(`stock-label-${id}`);
      if (label) {
        label.className = `text-xs font-bold mt-0.5 ${isAvail ? 'text-pine' : 'text-red-600'}`;
        label.textContent = isAvail ? '● In stock' : '○ Sold out';
      }

      showToast(data.message || (isAvail ? `${name} back in stock` : `${name} marked sold out`));
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    }
    button.disabled = false;
  };
})();
