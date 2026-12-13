// MenuCraft Client Interactions - Improved with AJAX cart updates

(function () {
  'use strict';

  // ---------- Theme ----------
  function applyTheme(theme) {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    try {
      localStorage.setItem('menucraft-theme', theme);
    } catch (e) {}
  }

  function initTheme() {
    let theme = 'light';
    try {
      theme = localStorage.getItem('menucraft-theme') || 
              (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch (e) {}
    applyTheme(theme);
  }

  window.toggleTheme = function () {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(isDark ? 'light' : 'dark');
  };

  // ---------- CSRF ----------
  function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') : '';
  }

  // ---------- Toast ----------
  function showToast(message, tone = 'ok') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${tone}`;
    toast.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.className = 'shrink-0';
    icon.textContent = tone === 'ok' ? '\u2713' : '!';
    const msg = document.createElement('span');
    msg.className = 'flex-1';
    msg.textContent = message;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shrink-0 opacity-70 hover:opacity-100';
    btn.setAttribute('aria-label', 'Dismiss');
    btn.textContent = '\u00d7';
    toast.appendChild(icon);
    toast.appendChild(msg);
    toast.appendChild(btn);

    const dismiss = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(4px)';
      setTimeout(() => toast.remove(), 200);
    };

    btn.addEventListener('click', dismiss);
    container.appendChild(toast);

    setTimeout(dismiss, 4200);
  }

  window.showToast = showToast;

  // ---------- Plate count badge ----------
  function updatePlateBadge(count) {
    const badges = document.querySelectorAll('.plate-count-badge');
    const labels = document.querySelectorAll('.plate-tab-label');
    badges.forEach(badge => {
      if (count > 0) {
        badge.textContent = count;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    });
    labels.forEach(label => {
      label.textContent = count > 0 ? `Plate (${count})` : 'Plate';
    });
  }

  // Update summary totals on plate page
  function updatePlateSummary(count, total) {
    updatePlateBadge(count);
    const portionEls = document.querySelectorAll('[data-plate-portions]');
    portionEls.forEach(el => {
      el.textContent = count + (count === 1 ? ' portion' : ' portions');
    });
    const totalEls = document.querySelectorAll('[data-plate-total]');
    totalEls.forEach(el => {
      // Keep existing currency symbol by replacing only the number part if possible, or just set text
      const symbol = el.getAttribute('data-symbol') || '';
      el.textContent = symbol + total;
    });
  }

  // ---------- Add to plate ----------
  window.addToPlate = async function (id, name, button) {
    if (window._addingToPlate) return;
    window._addingToPlate = true;
    if (!button || button.disabled) {
      window._addingToPlate = false;
      return;
    }
    const originalHtml = button.innerHTML;
    button.classList.add('btn-loading');
    button.disabled = true;

    const formData = new FormData();
    formData.append('action', 'add');
    formData.append('id', id);
    formData.append('csrf_token', getCsrfToken());

    try {
      const res = await fetch('plate.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRF-TOKEN': getCsrfToken(),
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        updatePlateBadge(data.count || 0);
        showToast(`${name} added to your plate`, 'ok');
        button.innerHTML = '<span>\u2713 Added</span>';
        setTimeout(() => {
          button.innerHTML = originalHtml;
          button.classList.remove('btn-loading');
          button.disabled = false;
        }, 1400);
      } else {
        showToast(data.message || 'Could not add dish. Try again.', 'error');
        button.classList.remove('btn-loading');
        button.disabled = false;
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
      button.classList.remove('btn-loading');
      button.disabled = false;
    } finally {
      window._addingToPlate = false;
    }
  };

  // ---------- Update quantity ----------
  window.updatePlateQty = async function (id, qty, button) {
    if (window._updatingPlate) return;
    window._updatingPlate = true;
    if (button) {
      button.disabled = true;
      button.classList.add('btn-loading');
    }

    const formData = new FormData();
    formData.append('action', 'update');
    formData.append('id', id);
    formData.append('qty', qty);
    formData.append('csrf_token', getCsrfToken());

    try {
      const res = await fetch('plate.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRF-TOKEN': getCsrfToken(),
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        updatePlateSummary(data.count || 0, data.total || 0);
        showToast('Quantity updated', 'ok');
        // Soft reload the items area if present, else full reload
        setTimeout(() => location.reload(), 400);
      } else {
        showToast(data.message || 'Could not update quantity.', 'error');
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    } finally {
      window._updatingPlate = false;
      if (button) {
        button.disabled = false;
        button.classList.remove('btn-loading');
      }
    }
  };

  // ---------- Remove from plate ----------
  window.removeFromPlate = async function (id, button) {
    if (window._removingFromPlate) return;
    window._removingFromPlate = true;
    if (button) {
      button.disabled = true;
      button.classList.add('btn-loading');
    }

    const formData = new FormData();
    formData.append('action', 'remove');
    formData.append('id', id);
    formData.append('csrf_token', getCsrfToken());

    try {
      const res = await fetch('plate.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRF-TOKEN': getCsrfToken(),
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        updatePlateSummary(data.count || 0, data.total || 0);
        showToast('Dish removed from plate', 'ok');
        setTimeout(() => location.reload(), 400);
      } else {
        showToast(data.message || 'Could not remove dish.', 'error');
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    } finally {
      window._removingFromPlate = false;
      if (button) {
        button.disabled = false;
        button.classList.remove('btn-loading');
      }
    }
  };

  // ---------- Stock toggle ----------
  window.toggleStock = async function (id, button) {
    if (window._togglingStock) return;
    window._togglingStock = true;
    const originalPressed = button.getAttribute('aria-pressed');
    button.disabled = true;
    button.classList.add('btn-loading');

    const formData = new FormData();
    formData.append('action', 'toggle');
    formData.append('id', id);
    formData.append('csrf_token', getCsrfToken());

    try {
      const res = await fetch('stock.php', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRF-TOKEN': getCsrfToken(),
        },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        const available = !!data.available;
        button.setAttribute('aria-pressed', available ? 'true' : 'false');
        const label = button.querySelector('.stock-label');
        if (label) label.textContent = available ? 'In stock' : 'Sold out';
        showToast(available ? 'Marked in stock' : 'Marked sold out', 'ok');
      } else {
        button.setAttribute('aria-pressed', originalPressed);
        showToast(data.message || 'Could not update stock.', 'error');
      }
    } catch (err) {
      button.setAttribute('aria-pressed', originalPressed);
      showToast('Network error. Please try again.', 'error');
    } finally {
      window._togglingStock = false;
      button.disabled = false;
      button.classList.remove('btn-loading');
    }
  };

  // ---------- Copy to clipboard ----------
  window.copyText = async function (text, message) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message || 'Copied to clipboard', 'ok');
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(message || 'Copied to clipboard', 'ok');
      } catch (e) {
        showToast('Could not copy. Please select and copy manually.', 'error');
      }
      document.body.removeChild(ta);
    }
  };

  // ---------- Download QR ----------
  if (typeof window.downloadQr === 'undefined') {
    window.downloadQr = function () {
      const canvas = document.querySelector('#qrcode-container canvas');
      if (!canvas) {
        showToast('QR code not ready yet.', 'error');
        return;
      }
      const link = document.createElement('a');
      link.download = 'menucraft-qr.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('QR code downloaded', 'ok');
    };
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', initTheme);
  if (document.readyState !== 'loading') {
    initTheme();
  }

  window.initTheme = initTheme;
})();

// Auto-disable submit buttons on form submit to prevent double posts
document.addEventListener('submit', function(e) {
  const form = e.target;
  if (form.tagName !== 'FORM') return;
  // Skip if already handled by AJAX plate actions
  if (form.closest('[data-ajax-plate]')) return;
  const btn = form.querySelector('button[type="submit"], input[type="submit"]');
  if (btn && !btn.classList.contains('btn-loading') && !btn.disabled) {
    btn.classList.add('btn-loading');
    btn.disabled = true;
  }
});

// Image error fallback - improved with better cleanup and layout preservation
document.addEventListener('error', function(e) {
  if (e.target.tagName === 'IMG') {
    const img = e.target;
    img.style.display = 'none';
    const parent = img.parentElement;
    if (parent && !parent.querySelector('.img-fallback')) {
      // Ensure parent can contain absolute fallback
      if (!parent.classList.contains('img-container')) {
        parent.classList.add('img-container');
        parent.style.position = parent.style.position || 'relative';
      }
      const fallback = document.createElement('div');
      fallback.className = 'img-fallback flex items-center justify-center bg-paper text-muted text-2xl';
      fallback.textContent = '\ud83c\udf7d\ufe0f';
      parent.appendChild(fallback);
    }
  }
}, true);
