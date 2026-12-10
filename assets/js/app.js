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

  // ---------- AJAX Plate quantity / remove ----------
  window.updatePlateQty = async function (id, qty, button) {
    if (!button || button.disabled) return;
    button.disabled = true;
    button.classList.add('opacity-50');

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
        showToast('Quantity updated', 'ok');
        // Soft update without full reload for better UX
        updatePlateSummary(data.count || 0, data.total || 0);
        // Update the specific item's qty display and line total if possible
        const itemArticle = button.closest('article');
        if (itemArticle) {
          const qtySpan = itemArticle.querySelector('span.w-8');
          if (qtySpan) qtySpan.textContent = qty;
          // Update line total roughly (server is source of truth, but for instant feedback)
          const priceText = itemArticle.querySelector('p.text-xs.text-muted');
          if (priceText) {
            const priceMatch = priceText.textContent.match(/[\d,.]+/);
            if (priceMatch) {
              const unitPrice = parseFloat(priceMatch[0].replace(/,/g, ''));
              const lineTotalEl = itemArticle.querySelector('p.font-extrabold.text-pine');
              if (lineTotalEl && !isNaN(unitPrice)) {
                const symbol = document.querySelector('[data-symbol]')?.getAttribute('data-symbol') || '';
                lineTotalEl.textContent = symbol + (unitPrice * qty).toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2});
              }
            }
          }
          // Handle max state
          const plusBtn = itemArticle.querySelector('button[aria-label="Increase quantity"]');
          if (plusBtn) {
            if (qty >= 20) {
              plusBtn.disabled = true;
              if (!itemArticle.querySelector('.max-limit-msg')) {
                const msg = document.createElement('p');
                msg.className = 'text-[10px] font-bold text-clay max-limit-msg';
                msg.textContent = 'Maximum limit of 20 portions reached for this dish.';
                itemArticle.querySelector('.space-y-2').appendChild(msg);
              }
            } else {
              plusBtn.disabled = false;
              const msg = itemArticle.querySelector('.max-limit-msg');
              if (msg) msg.remove();
            }
          }
        }
      } else {
        showToast(data.message || 'Could not update quantity.', 'error');
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    } finally {
      button.disabled = false;
      button.classList.remove('opacity-50');
    }
  };

  window.removeFromPlate = async function (id, button) {
    if (!button || button.disabled) return;
    if (!confirm('Remove this dish from your plate?')) return;
    button.disabled = true;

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
        showToast('Dish removed', 'ok');
        updatePlateSummary(data.count || 0, data.total || 0);
        const itemArticle = button.closest('article');
        if (itemArticle) {
          itemArticle.style.opacity = '0';
          itemArticle.style.transform = 'scale(0.95)';
          setTimeout(() => itemArticle.remove(), 200);
        }
        // If plate is now empty, reload to show empty state cleanly
        if ((data.count || 0) === 0) {
          setTimeout(() => location.reload(), 400);
        }
      } else {
        showToast(data.message || 'Could not remove dish.', 'error');
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    } finally {
      button.disabled = false;
    }
  };

  // ---------- Stock toggle ----------
  window.toggleStock = async function (id, name, button) {
    if (!button || button.disabled) return;
    const isCurrentlyOn = button.classList.contains('bg-pine');
    const newAvailable = isCurrentlyOn ? 0 : 1;

    const formData = new FormData();
    formData.append('id', id);
    formData.append('is_available', newAvailable);
    formData.append('csrf_token', getCsrfToken());

    button.classList.add('btn-loading');
    button.disabled = true;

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
        showToast(data.message || (newAvailable ? `${name} marked in stock` : `${name} marked sold out`), 'ok');

        // Update UI in place — keep track and dot in sync with the server state
        const dot = button.querySelector('.stock-dot');
        const label = document.getElementById(`stock-label-${id}`);
        if (dot) {
          dot.classList.toggle('bg-white', newAvailable);
          dot.classList.toggle('text-pine', newAvailable);
          dot.classList.toggle('bg-ink', !newAvailable);
          dot.classList.toggle('text-canvas', !newAvailable);
          dot.classList.toggle('ml-auto', newAvailable);
          dot.classList.toggle('ml-0', !newAvailable);
          dot.textContent = newAvailable ? 'ON' : 'OFF';
        }
        if (label) {
          label.textContent = newAvailable ? '● In stock' : '○ Sold out';
          label.classList.toggle('text-pine', newAvailable);
          label.classList.toggle('text-danger', !newAvailable);
        }
        // Track color: on = pine, off = card (matches initial markup)
        button.classList.toggle('bg-pine', newAvailable);
        button.classList.toggle('border-pine', newAvailable);
        button.classList.toggle('bg-card', !newAvailable);
        button.classList.toggle('border-line', !newAvailable);
        button.setAttribute('aria-pressed', newAvailable ? 'true' : 'false');
        button.setAttribute('aria-label', newAvailable ? `Mark ${name} sold out` : `Put ${name} back in stock`);
      } else {
        showToast(data.message || 'Could not update stock.', 'error');
      }
    } catch (err) {
      showToast('Network error. Please try again.', 'error');
    } finally {
      button.classList.remove('btn-loading');
      button.disabled = false;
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

// Image error fallback - improved with better cleanup
document.addEventListener('error', function(e) {
  if (e.target.tagName === 'IMG') {
    e.target.style.display = 'none';
    const parent = e.target.parentElement;
    if (parent && !parent.querySelector('.img-fallback')) {
      const fallback = document.createElement('div');
      fallback.className = 'img-fallback flex items-center justify-center bg-paper text-muted text-xs font-medium rounded';
      fallback.textContent = '\ud83c\udf7d\ufe0f';
      fallback.style.minHeight = e.target.offsetHeight ? e.target.offsetHeight + 'px' : '8rem';
      fallback.style.width = e.target.offsetWidth ? e.target.offsetWidth + 'px' : '100%';
      parent.appendChild(fallback);
    }
  }
}, true);
