/**
 * Bharat Yatra Sathi — Shared Responsive Navbar & Mobile Menu Drawer
 * Automatically enhances <header class="navbar"> on mobile/tablet (<= 1100px)
 * with a clean hamburger toggle, slide-down menu, and zero-overflow layout.
 */
(function () {
  function initResponsiveNav() {
    const navbar = document.querySelector('header.navbar');
    if (!navbar || document.getElementById('bysNavToggleBtn')) return;

    const inner = navbar.querySelector('.navbar-inner') || navbar;
    const navLinks = navbar.querySelector('.nav-links');
    const navActions = navbar.querySelector('.nav-actions');

    // 1. Inject responsive CSS once
    if (!document.getElementById('bysResponsiveNavStyles')) {
      const style = document.createElement('style');
      style.id = 'bysResponsiveNavStyles';
      style.textContent = `
        header.navbar { width: 100% !important; box-sizing: border-box !important; }
        header.navbar .navbar-inner { min-width: 0; gap: 10px; }
        header.navbar .brand { min-width: 0; flex-shrink: 1; }
        header.navbar .brand img { max-width: 100%; height: 40px; width: auto; object-fit: contain; }
        .bys-nav-toggle {
          display: none;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          border: 1px solid #E2E8F0;
          background: #FFFFFF;
          color: #0F172A;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .bys-nav-toggle:hover { background: #F1F5F9; border-color: #CBD5E1; }
        .bys-mobile-drawer {
          display: none;
          position: fixed;
          top: 62px;
          left: 0;
          right: 0;
          background: #FFFFFF;
          border-bottom: 1px solid #E2E8F0;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
          padding: 14px 18px 18px;
          z-index: 95;
          flex-direction: column;
          gap: 6px;
          max-height: calc(100vh - 64px);
          overflow-y: auto;
        }
        .bys-mobile-drawer.open { display: flex; }
        .bys-mobile-drawer a,
        .bys-mobile-drawer button.bys-drawer-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          box-sizing: border-box;
          text-align: left;
          padding: 12px 14px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: #0F172A;
          font-family: inherit;
          font-size: 14.5px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
        }
        .bys-mobile-drawer a:hover,
        .bys-mobile-drawer button.bys-drawer-link:hover {
          background: #F1F5F9;
          color: #0B7A5C;
        }
        .bys-drawer-divider {
          height: 1px;
          background: #E2E8F0;
          margin: 6px 0;
        }
        @media (max-width: 1100px) {
          header.navbar .nav-links { display: none !important; }
          .bys-nav-toggle { display: inline-flex !important; }
        }
        @media (max-width: 768px) {
          header.navbar .container { padding: 0 14px !important; }
          header.navbar .brand img { height: 34px !important; max-width: 180px !important; }
          header.navbar .nav-actions { gap: 6px !important; }
          header.navbar .nav-pill { padding: 6px 9px !important; }
          header.navbar .nav-pill > span:not(.count-badge) { display: none !important; }
          header.navbar #btn-nav-auth,
          header.navbar .nav-actions .btn {
            padding: 7px 12px !important;
            font-size: 12px !important;
            white-space: nowrap !important;
          }
        }
        @media (max-width: 520px) {
          header.navbar .brand img { height: 30px !important; max-width: 150px !important; }
          header.navbar .nav-pill { display: none !important; }
          header.navbar #btn-nav-auth,
          header.navbar .nav-actions .btn {
            padding: 7px 10px !important;
            font-size: 11.5px !important;
          }
        }
      `;
      document.head.appendChild(style);
    }

    // 2. Build Hamburger Button
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'bysNavToggleBtn';
    toggleBtn.className = 'bys-nav-toggle';
    toggleBtn.setAttribute('aria-label', 'Toggle navigation menu');
    toggleBtn.setAttribute('aria-expanded', 'false');
    const iconMenu = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
    const iconClose = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    toggleBtn.innerHTML = iconMenu;

    if (navActions) {
      navActions.appendChild(toggleBtn);
    } else {
      inner.appendChild(toggleBtn);
    }

    // 3. Build Slide-Down Mobile Menu Drawer
    const drawer = document.createElement('div');
    drawer.id = 'bysMobileNavDrawer';
    drawer.className = 'bys-mobile-drawer';
    drawer.setAttribute('aria-label', 'Mobile navigation');

    function closeDrawer() {
      drawer.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.innerHTML = iconMenu;
    }

    if (navLinks) {
      Array.from(navLinks.children).forEach((el) => {
        const tag = el.tagName.toLowerCase();
        if (tag === 'a') {
          const clone = document.createElement('a');
          clone.href = el.getAttribute('href') || '#';
          clone.textContent = el.textContent.trim();
          clone.addEventListener('click', closeDrawer);
          drawer.appendChild(clone);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bys-drawer-link';
          btn.textContent = el.textContent.trim();
          btn.addEventListener('click', () => {
            closeDrawer();
            el.click();
          });
          drawer.appendChild(btn);
        }
      });
    }

    // Also include Wishlist & My Bookings shortcuts inside drawer for small mobile screens
    if (navActions) {
      const pills = navActions.querySelectorAll('.nav-pill');
      if (pills.length > 0) {
        const div = document.createElement('div');
        div.className = 'bys-drawer-divider';
        drawer.appendChild(div);
        pills.forEach((pill) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bys-drawer-link';
          const labelSpan = pill.querySelector('span:not(.count-badge)');
          btn.textContent = labelSpan ? labelSpan.textContent.trim() : pill.textContent.trim();
          btn.addEventListener('click', () => {
            closeDrawer();
            pill.click();
          });
          drawer.appendChild(btn);
        });
      }
    }

    document.body.appendChild(drawer);

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !drawer.classList.contains('open');
      const rect = navbar.getBoundingClientRect();
      drawer.style.top = Math.max(0, Math.round(rect.bottom)) + 'px';
      drawer.classList.toggle('open', willOpen);
      toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      toggleBtn.innerHTML = willOpen ? iconClose : iconMenu;
    });

    document.addEventListener('click', (e) => {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && !navbar.contains(e.target)) {
        closeDrawer();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100 && drawer.classList.contains('open')) {
        closeDrawer();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResponsiveNav);
  } else {
    initResponsiveNav();
  }
})();
