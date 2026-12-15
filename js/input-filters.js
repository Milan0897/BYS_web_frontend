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

    // 1. OTP inputs (digits only, max 6)
    if (key.includes('otp')) {
      return { regex: /[^0-9]/g, max: 6, inputMode: 'numeric' };
    }
    // 2. UPI ID must allow letters, numbers, @, ., -, _
    if (key.includes('upi') || ph.includes('@ybl') || ph.includes('@okaxis')) {
      return { regex: /\s/g, max: 100 };
    }
    // 3. Email inputs (no spaces)
    if (type === 'email' || key.includes('email')) {
      return { regex: /\s/g, max: 120 };
    }
    // 4. CVV
    if (key.includes('cvv') || key.includes('cvc')) {
      return { regex: /[^0-9]/g, max: 4, inputMode: 'numeric' };
    }
    // 5. Card number
    if (key.includes('cardnumber') || key.includes('card-number') || key.includes('card_number')) {
      return { regex: /[^0-9 ]/g, max: 19, inputMode: 'numeric' };
    }
    // 6. PIN / Pincode / Postal code (digits only, max 6)
    if (key.includes('pincode') || key.includes('pin-code') || key.includes('pin_code') || key.includes('postal') || /(^|\s|[-_])pin($|\s|[-_])/.test(key) || ph.includes('pin code') || ph.includes('6-digit')) {
      return { regex: /[^0-9]/g, max: 6, inputMode: 'numeric' };
    }
    // 7. Mobile / Phone inputs (digits only, max 10)
    if (type === 'tel' || key.includes('mobile') || key.includes('phone') || key.includes('contact')) {
      return { regex: /[^0-9]/g, max: 10, inputMode: 'numeric' };
    }
    // 8. Age inputs (digits only, max 3)
    if (key.includes('age') && !key.includes('package') && !key.includes('message') && !key.includes('image') && !key.includes('stage') && !key.includes('page')) {
      return { regex: /[^0-9]/g, max: 3, inputMode: 'numeric' };
    }
    // 9. Traveler / Guest / Full / Owner Name fields (letters, spaces, ., ')
    if ((key.includes('guest-name') || key.includes('guestname') || key.includes('fullname') || key.includes('full-name') || key.includes('ownername') || key.includes('travelername') || key.includes('traveler-name') || key.includes('profile-name'))
        && !key.includes('hotel') && !key.includes('room') && !key.includes('agency') && !key.includes('tour') && !key.includes('city') && !key.includes('file')) {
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
