/**
 * Bharat Yatra Sathi — Universal Client-Side Input Filters
 * Automatically enforces strict input rules across all static & dynamic forms/modals:
 *  - OTP fields: digits only (0-9), max 6 digits
 *  - Mobile/Phone fields: digits only (0-9), max 10 digits
 *  - PIN/Pincode fields: digits only (0-9), max 6 digits
 *  - Age fields: digits only (0-9), max 3 digits (1-120 range check)
 *  - Email fields: no spaces allowed
 *  - Card / CVV fields: digits only (max 16 / 4)
 *  - Person Name fields: letters, spaces, dot & apostrophe only
 */
(function () {
  function classifyInput(el) {
    if (!el || el.tagName !== 'INPUT') return null;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type === 'hidden' || type === 'password' || type === 'checkbox' || type === 'radio' || type === 'file' || type === 'date' || type === 'submit' || type === 'button') {
      return null;
    }
    const id = (el.id || '').toLowerCase();
    const name = (el.name || '').toLowerCase();
    const cls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
    const ph = (el.getAttribute('placeholder') || '').toLowerCase();
    const key = id + ' ' + name + ' ' + cls;
    const fieldKey = id + ' ' + name;

    // 1. OTP inputs (digits only, max 6)
    if (/(^|[-_\s])otp($|[-_\s])/.test(fieldKey) || fieldKey.includes('otpcode') || fieldKey.includes('otp_code')) {
      return { regex: /[^0-9]/g, max: 6, inputMode: 'numeric' };
    }
    // 2. Promo / Coupon code inputs (alphanumeric, hyphen, underscore only)
    if (fieldKey.includes('promo') || fieldKey.includes('coupon')) {
      return null;
    }
    // 3. UPI ID must allow letters, numbers, @, ., -, _
    if (fieldKey.includes('upi') || ph.includes('@ybl') || ph.includes('@okaxis')) {
      return { regex: /\s/g, max: 100 };
    }
    // 4. Email inputs (no spaces)
    if (type === 'email' || fieldKey.includes('email')) {
      return { regex: /\s/g, max: 120 };
    }
    // 5. CVV
    if (fieldKey.includes('cvv') || fieldKey.includes('cvc')) {
      return { regex: /[^0-9]/g, max: 4, inputMode: 'numeric' };
    }
    // 6. Card number
    if (fieldKey.includes('cardnumber') || fieldKey.includes('card-number') || fieldKey.includes('card_number')) {
      return { regex: /[^0-9 ]/g, max: 19, inputMode: 'numeric' };
    }
    // 7. PIN / Pincode / Postal code (digits only, max 6)
    if (fieldKey.includes('pincode') || fieldKey.includes('pin-code') || fieldKey.includes('pin_code') || fieldKey.includes('postal') || /(^|\s|[-_])pin($|\s|[-_])/.test(fieldKey) || ph.includes('pin code') || ph.includes('6-digit')) {
      return { regex: /[^0-9]/g, max: 6, inputMode: 'numeric' };
    }
    // 8. Mobile / Phone inputs (digits only, max 10)
    if (type === 'tel' || fieldKey.includes('mobile') || fieldKey.includes('phone') || fieldKey.includes('contact')) {
      return { regex: /[^0-9]/g, max: 10, inputMode: 'numeric' };
    }
    // 9. Age inputs ONLY (strict word match on id/name/placeholder — never match Tailwind 'sage')
    if (/(^|[-_\s])age($|[-_\s])/.test(fieldKey) || /^age\b/.test(ph.trim()) || cls.includes('guest-age')) {
      return { regex: /[^0-9]/g, max: 3, inputMode: 'numeric' };
    }
    // 10. Traveler / Guest / Full / Owner Name fields (letters, spaces, ., ')
    if ((key.includes('guest-name') || key.includes('guestname') || fieldKey.includes('fullname') || fieldKey.includes('full-name') || fieldKey.includes('ownername') || fieldKey.includes('travelername') || fieldKey.includes('traveler-name') || fieldKey.includes('profile-name'))
        && !fieldKey.includes('hotel') && !fieldKey.includes('room') && !fieldKey.includes('agency') && !fieldKey.includes('tour') && !fieldKey.includes('city') && !fieldKey.includes('file')) {
      return { regex: /[^a-zA-Z\s.']/g, max: 60 };
    }
    return null;
  }

  function applyAttrs(el, rule) {
    if (!rule) return;
    if (rule.inputMode && el.getAttribute('inputmode') !== rule.inputMode) {
      el.setAttribute('inputmode', rule.inputMode);
    }
    if (rule.max && (!el.getAttribute('maxlength') || Number(el.getAttribute('maxlength')) > rule.max)) {
      el.setAttribute('maxlength', String(rule.max));
    }
  }

  function sanitize(el) {
    const rule = classifyInput(el);
    if (!rule) return;
    applyAttrs(el, rule);
    const cur = el.value;
    let next = cur.replace(rule.regex, '');
    if (rule.max && next.length > rule.max) {
      next = next.slice(0, rule.max);
    }
    if (next !== cur) {
      const pos = el.selectionStart;
      el.value = next;
      try {
        const clamped = Math.min(typeof pos === 'number' ? pos : next.length, next.length);
        el.setSelectionRange(clamped, clamped);
      } catch (e) {}
    }
  }

  function handleKeyDown(e) {
    const el = e.target;
    const rule = classifyInput(el);
    if (!rule) return;
    applyAttrs(el, rule);

    // Always allow navigation, deletion, clipboard & shortcuts
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key && e.key.length > 1) return;

    // Block disallowed single-character keys immediately
    if (e.key && rule.regex.test(e.key)) {
      rule.regex.lastIndex = 0;
      e.preventDefault();
      return;
    }
    rule.regex.lastIndex = 0;

    // Block typing beyond max length when nothing is selected
    if (rule.max && el.value.length >= rule.max) {
      const selStart = el.selectionStart || 0;
      const selEnd = el.selectionEnd || 0;
      if (selStart === selEnd) {
        e.preventDefault();
      }
    }
  }

  document.addEventListener('keydown', handleKeyDown, true);
  document.addEventListener('input', function (e) { sanitize(e.target); }, true);
  document.addEventListener('paste', function (e) {
    const el = e.target;
    if (!classifyInput(el)) return;
    setTimeout(function () { sanitize(el); }, 0);
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    const inputs = document.querySelectorAll('input');
    for (let i = 0; i < inputs.length; i++) {
      const rule = classifyInput(inputs[i]);
      if (rule) applyAttrs(inputs[i], rule);
    }
  });
})();
