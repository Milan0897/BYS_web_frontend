/**
 * Bharat Yatra Sathi - Shared Common Utilities & State
 */

class AppCommon {
  constructor() {
    this.user = this.getUser();
  }

  getUser() {
    try {
      const data = localStorage.getItem('bys_user');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  setUser(user, token = null) {
    this.user = user;
    if (user) {
      localStorage.setItem('bys_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('bys_user');
    }
    if (token) {
      localStorage.setItem('bys_auth_token', token);
    } else if (!user) {
      localStorage.removeItem('bys_auth_token');
    }
  }

  isLoggedIn() {
    return !!(this.user && this.user.id);
  }

  logout() {
    this.setUser(null);
    localStorage.removeItem('bys_user_phone');
    localStorage.removeItem('bys_user_name');
    this.showToast('Logged out successfully.', 'info');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 600);
  }

  // Active Pending Item for Checkout Flow
  setPendingCheckout(itemData) {
    sessionStorage.setItem('bys_pending_checkout', JSON.stringify(itemData));
  }

  getPendingCheckout() {
    try {
      const data = sessionStorage.getItem('bys_pending_checkout');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  // Active Booking for Success / Invoice / Chat / Tracking
  setTargetBooking(bookingData) {
    sessionStorage.setItem('bys_target_booking', JSON.stringify(bookingData));
  }

  getTargetBooking() {
    try {
      const data = sessionStorage.getItem('bys_target_booking');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  showToast(message, type = 'info') {
    if (!message || typeof message !== 'string') return;
    if (message.toLowerCase().includes('failed to fetch') || message.toLowerCase().includes('network error')) {
      return; // Suppress technical network error toasts
    }
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 space-y-2 pointer-events-none max-w-sm w-full';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    const isError = type === 'error';

    toast.className = `flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold pointer-events-auto transition-all duration-300 transform translate-y-3 opacity-0 ${
      isSuccess ? 'bg-emerald-600 text-white border-emerald-500' :
      isError ? 'bg-rose-600 text-white border-rose-500' :
      'bg-slate-900 text-white border-slate-800'
    }`;

    const escToast = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    toast.innerHTML = `
      <span>${isSuccess ? '✓' : isError ? '✕' : 'ℹ'}</span>
      <span class="flex-1">${escToast(message)}</span>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Inject Mobile Bottom Bar
  injectBottomNav(activePage) {
    const nav = document.createElement('div');
    nav.className = 'md:hidden mobile-bottom-nav';
    nav.innerHTML = `
      <a href="explore.html" class="bottom-nav-link ${activePage === 'explore' ? 'active' : ''}">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
        <span>Explore</span>
      </a>
      <a href="hotels.html" class="bottom-nav-link ${activePage === 'hotels' ? 'active' : ''}">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
        <span>Hotels</span>
      </a>
      <a href="tours.html" class="bottom-nav-link ${activePage === 'tours' ? 'active' : ''}">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        <span>Tours</span>
      </a>
      <a href="bookings.html" class="bottom-nav-link ${activePage === 'bookings' ? 'active' : ''}">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>
        <span>Bookings</span>
      </a>
      <a href="profile.html" class="bottom-nav-link ${activePage === 'profile' ? 'active' : ''}">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        <span>Profile</span>
      </a>
    `;
    document.body.appendChild(nav);
  }
}

window.app = new AppCommon();

(function initCommonNetworkBanner() {
  if (window.__bysNetworkBannerInit) return;
  window.__bysNetworkBannerInit = true;

  let wasOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  let hideTimer = null;

  function ensureBanner() {
    let el = document.getElementById('bys-network-banner');
    if (el) return el;
    if (!document.body) return null;
    el = document.createElement('div');
    el.id = 'bys-network-banner';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;display:none;text-align:center;color:#ffffff;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:600;padding:10px 16px;box-shadow:0 -2px 10px rgba(0,0,0,0.18);transition:background-color 0.2s ease;';
    document.body.appendChild(el);
    return el;
  }

  function showOffline() {
    wasOffline = true;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    const el = ensureBanner();
    if (!el) return;
    el.textContent = 'No internet connection';
    el.style.backgroundColor = '#242526';
    el.style.display = 'block';
  }

  function showRestored() {
    if (!wasOffline) return;
    wasOffline = false;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    const el = ensureBanner();
    if (!el) return;
    el.textContent = 'Network connection is restored';
    el.style.backgroundColor = '#16a34a';
    el.style.display = 'block';
    hideTimer = setTimeout(function () {
      const b = document.getElementById('bys-network-banner');
      if (b && !wasOffline) b.style.display = 'none';
    }, 3000);
  }

  function attach() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showOffline();
    }
    window.addEventListener('offline', showOffline);
    window.addEventListener('online', showRestored);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attach);
  } else {
    attach();
  }
})();
