/**
 * Bharat Yatra Sathi — Centralized Web GST Breakdown Client
 * Single source of truth: POST /api/v1/gst/calculate
 * NEVER hardcodes GST rates or platform fees on the client.
 */
(function () {
  const DEFAULT_BACKEND = 'https://bharatyatrasathi-backend.onrender.com/api/v1/';
  const cache = new Map();
  let lastBreakdown = null;

  function getBaseUrl() {
    if (window.api && (window.api.BASE_URL || window.api.baseUrl)) {
      const b = window.api.BASE_URL || window.api.baseUrl;
      return b.endsWith('/') ? b : b + '/';
    }
    return DEFAULT_BACKEND;
  }

  async function calculateGst({ bookingType = 'HOTEL', partnerId = 0, packageId = 0, unitPrice = 0, units = 1, priceType = 'EXCLUSIVE', customerStateCode = '' }) {
    const cleanUnits = Math.max(1, Number(units) || 1);
    const cleanPrice = Math.max(0, Number(unitPrice) || 0);
    const cleanPartner = Number(partnerId) || 0;
    const cleanPkg = Number(packageId) || 0;
    const key = [bookingType, cleanPartner, cleanPkg, cleanPrice.toFixed(2), cleanUnits, priceType, customerStateCode || ''].join('|');

    if (cache.has(key)) {
      const cached = cache.get(key);
      lastBreakdown = cached;
      window.__bysLastGstBreakdown = cached;
      return cached;
    }

    const resp = await fetch(getBaseUrl() + 'gst/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingType,
        partnerId: cleanPartner,
        packageId: cleanPkg,
        unitPrice: cleanPrice,
        units: cleanUnits,
        priceType,
        customerStateCode: customerStateCode || undefined
      })
    });
    const json = await resp.json();
    if (!resp.ok || !json || !json.data) {
      throw new Error((json && json.message) ? json.message : 'Unable to fetch GST breakdown from server');
    }
    cache.set(key, json.data);
    lastBreakdown = json.data;
    window.__bysLastGstBreakdown = json.data;
    return json.data;
  }

  function renderBreakdownHtml(d) {
    const isHotel = String(d.bookingType || '').toUpperCase() === 'HOTEL';
    const rows = [
      [isHotel ? 'Hotel Room Charges' : 'Tour Package Price', `₹${Number(d.taxableValue || 0).toFixed(2)}`]
    ];
    if (String(d.taxLiabilityType || '').toUpperCase() === 'ECO_SECTION_9_5') {
      rows.push([`Accommodation GST (${d.supplierGstRate || 0}% • Sec 9(5) ECO)`, `₹${Number(d.supplierGstAmount || 0).toFixed(2)}`]);
    } else if (Number(d.supplierGstAmount || 0) > 0) {
      rows.push([`${isHotel ? 'Accommodation' : 'Tour Operator'} GST (${d.supplierGstRate || 0}%)`, `₹${Number(d.supplierGstAmount || 0).toFixed(2)}`]);
    } else {
      rows.push([`${isHotel ? 'Accommodation' : 'Tour Operator'} GST`, `₹0.00`]);
    }
    if (Number(d.platformFee || 0) > 0) {
      rows.push(['Platform Service Charge', `₹${Number(d.platformFee).toFixed(2)}`]);
    }
    if (Number(d.platformGstAmount || 0) > 0) {
      rows.push([`Platform Service GST (${d.platformGstRate || 0}%)`, `₹${Number(d.platformGstAmount).toFixed(2)}`]);
    }
    if (d.supplierGstinDisplay) {
      rows.push(['Verified Supplier GSTIN', d.supplierGstinDisplay]);
    }
    rows.push(['Grand Total (Server Verified)', `₹${Number(d.grandTotal || 0).toFixed(2)}`]);
    return rows.map(([k, v], i) => {
      const bold = i === rows.length - 1 ? 'font-weight:800;border-top:1px solid #cbd5e1;padding-top:7px;margin-top:6px;color:#065f46;font-size:14px;' : '';
      return `<div style="display:flex;justify-content:space-between;font-size:13px;padding:2.5px 0;${bold}"><span>${k}</span><span>${v}</span></div>`;
    }).join('');
  }

  function getInvoicePdfUrl(invoiceId) {
    return `${getBaseUrl()}gst/invoice/${invoiceId}/download`;
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  async function fetchInvoicesByBooking(bookingId) {
    const headers = {};
    try {
      const tok = localStorage.getItem('bys_auth_token');
      if (tok) headers['Authorization'] = 'Bearer ' + tok;
    } catch (e) {}
    const resp = await fetch(`${getBaseUrl()}gst/invoices?bookingId=${encodeURIComponent(bookingId)}`, { headers });
    const json = await resp.json();
    return (resp.ok && json && Array.isArray(json.data)) ? json.data : [];
  }

  function mountBreakdownCard(containerEl, data) {
    if (!containerEl || !data) return;
    let card = containerEl.querySelector('#bysLiveGstBreakdown');
    if (!card) {
      card = document.createElement('div');
      card.id = 'bysLiveGstBreakdown';
      card.style.cssText = 'margin-top:12px;padding:12px 14px;border:1px solid #bbf7d0;background:#f0fdf4;border-radius:12px;color:#0f172a;';
      containerEl.appendChild(card);
    }
    const decl = data.invoiceDeclaration ? `<div style="font-size:11px;color:#065f46;margin-top:6px;">${esc(data.invoiceDeclaration)}</div>` : '';
    const review = data.adminReviewRequired ? `<div style="font-size:11px;color:#b45309;margin-top:4px;font-weight:600;">Note: Final tax classification pending Admin verification.</div>` : '';
    card.innerHTML = `<div style="font-size:12px;font-weight:800;color:#065f46;margin-bottom:6px;">Live GST &amp; Fare Breakdown (Backend Calculated)</div>${renderBreakdownHtml(data)}${decl}${review}`;
  }

  async function syncFareWithBackend(params, targets) {
    try {
      const data = await calculateGst(params);
      const total = Number(data.grandTotal || 0);
      const formatted = '₹' + Math.round(total).toLocaleString('en-IN');
      if (targets && targets.grandTotalEls) {
        targets.grandTotalEls.forEach((el) => {
          if (el) el.textContent = formatted;
        });
      }
      if (targets && targets.containerEl) {
        mountBreakdownCard(targets.containerEl, data);
      }
      if (targets && typeof targets.onResult === 'function') {
        targets.onResult(data);
      }
      return data;
    } catch (err) {
      console.warn('[BYS GST] Backend calculation unavailable:', err.message);
      return null;
    }
  }

  function getLastBreakdown() {
    return lastBreakdown;
  }

  window.bysGstClient = {
    calculateGst,
    renderBreakdownHtml,
    getInvoicePdfUrl,
    fetchInvoicesByBooking,
    mountBreakdownCard,
    syncFareWithBackend,
    getLastBreakdown
  };
})();
