/**
 * Shared 15-minute OTP lockout handler for in-page login modals.
 * Mirrors login.html and Android LoginActivity.java.
 */
(function () {
  window.bysIsLockoutError = function (msg) {
    const l = String(msg || '').toLowerCase();
    return l.includes('locked for 15 minutes') || l.includes('too many wrong otp') || l.includes('otp entry is locked');
  };

  window.bysHandleModalLockout = function (msg, inputEl, btnEl) {
    const m = /(\d+)m\s*(\d+)s/.exec(msg || '');
    const s = /after\s+(\d+)s/.exec(msg || '');
    let rem = m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : (s ? parseInt(s[1], 10) : 900);
    if (inputEl) { inputEl.value = ''; inputEl.disabled = true; }
    if (btnEl) btnEl.disabled = true;
    const fmt = (sec) => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0')}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`;
    const tick = setInterval(() => {
      rem--;
      if (rem <= 0) {
        clearInterval(tick);
        if (inputEl) inputEl.disabled = false;
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = 'Verify OTP'; }
      } else if (btnEl) {
        btnEl.textContent = `Locked (${fmt(rem)})`;
      }
    }, 1000);
  };
})();
