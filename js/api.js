/**
 * Bharat Yatra Sathi - REST API Client
 * Connects directly to Spring Boot REST Backend Server (Port 8080 or Cloud URL)
 * Matches exact Android ApiClient.java endpoints and data models
 */
const API_BASE_URL = 'https://bharatyatrasathi-backend.onrender.com/api/v1';

window.resolveBysImageUrl = function (raw, fallback) {
  const fb = fallback || 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E';
  if (!raw) return fb;
  let candidate = '';
  if (Array.isArray(raw)) {
    candidate = raw.map(s => String(s || '').trim()).filter(s => s && s !== 'null' && s !== 'undefined')[0] || '';
  } else {
    candidate = String(raw)
      .split(/;{2,}/)
      .map(s => s.replace(/^;+|;+$/g, '').trim())
      .filter(s => s && s !== 'null' && s !== 'undefined')[0] || '';
  }
  if (!candidate) return fb;
  if (/^(https?:\/\/|data:image\/|blob:|assets\/|\/assets\/)/i.test(candidate)) {
    return candidate;
  }
  if (/^\/\/.+/.test(candidate)) {
    return 'https:' + candidate;
  }
  if (/^\/?(uploads|images|media|files)\//i.test(candidate)) {
    return 'https://bharatyatrasathi-backend.onrender.com/' + candidate.replace(/^\/+/, '');
  }
  if (candidate.length > 100 && !/\s/.test(candidate) && !candidate.includes('/') && !candidate.includes('.')) {
    return 'data:image/jpeg;base64,' + candidate;
  }
  if (/^[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$/i.test(candidate)) {
    return fb;
  }
  return candidate;
};

class ApiService {
  constructor() {
    this.token = localStorage.getItem('bys_auth_token') || null;
    this.BASE_URL = API_BASE_URL;
    this.baseUrl = API_BASE_URL;
  }

  getToken() {
    return this.token || (typeof localStorage !== 'undefined' ? localStorage.getItem('bys_auth_token') : null);
  }

  getJwtUserId() {
    try {
      const tok = this.getToken();
      if (!tok || tok.split('.').length < 2) return null;
      const b64 = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const claims = JSON.parse(atob(pad));
      const sub = Number(claims && (claims.sub || claims.id || claims.userId));
      return sub > 0 ? sub : null;
    } catch {
      return null;
    }
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('bys_auth_token', token);
    } else {
      localStorage.removeItem('bys_auth_token');
    }
  }

  isAuthenticated() {
    const tok = this.token || (typeof localStorage !== 'undefined' ? localStorage.getItem('bys_auth_token') : null);
    const usr = typeof localStorage !== 'undefined' ? localStorage.getItem('bys_user') : null;
    return Boolean(tok && String(tok).trim().length > 0 && usr);
  }

  requireLoginOrRedirect(returnUrl = null) {
    if (this.isAuthenticated()) return true;
    if (typeof window !== 'undefined') {
      const rel = (window.location.pathname.split('/').pop() || 'index.html') + window.location.search + window.location.hash;
      const target = returnUrl || rel;
      window.location.href = 'login.html?redirect=' + encodeURIComponent(target);
    }
    return false;
  }

  getHeaders(hasBody = false) {
    const headers = {};
    if (hasBody) {
      headers['Content-Type'] = 'application/json';
    }
    const tok = this.getToken();
    if (tok) {
      headers['Authorization'] = `Bearer ${tok}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const isLocal = typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' || 
      window.location.hostname === '127.0.0.1' || 
      window.location.protocol === 'file:'
    );
    const localBase = 'http://localhost:8080/api/v1';
    const cloudBase = 'https://bharatyatrasathi-backend.onrender.com/api/v1';

    const mergedHeaders = {
      ...this.getHeaders(Boolean(options && options.body)),
      ...(options.headers || {})
    };
    const config = {
      cache: 'no-store',
      ...options
    };
    if (Object.keys(mergedHeaders).length > 0) {
      config.headers = mergedHeaders;
    }

    // Safe fetch helper with timeout and JSON parsing
    const tryFetch = async (baseUrl, timeoutMs) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(`${baseUrl}${endpoint}`, {
          ...config,
          signal: controller.signal
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => null);
        if (data && typeof data === 'object') {
          return data; // Return backend's ApiResponse: { success, message, data }
        }
        return {
          success: res.ok,
          message: res.statusText || (res.ok ? 'Success' : `HTTP ${res.status}`),
          data: null
        };
      } catch (e) {
        clearTimeout(timer);
        return null;
      }
    };

    // 1. If local, quickly check if local port 8080 is reachable (1200ms)
    if (isLocal) {
      const localResult = await tryFetch(localBase, 1200);
      if (localResult) return localResult;
    }

    // 2. Query production cloud backend (75000ms to allow Render cold-start wake-up)
    const cloudResult = await tryFetch(cloudBase, 75000);
    if (cloudResult) return cloudResult;

    // 2b. Retry once after brief pause in case Render was mid-wakeup
    await new Promise(r => setTimeout(r, 2000));
    const retryResult = await tryFetch(cloudBase, 45000);
    if (retryResult) return retryResult;

    // Never send Bearer tokens to plaintext http://localhost:8080 from production origins
    return {
      success: false,
      message: 'Unable to reach backend server. Please check your internet connection.',
      data: null
    };
  }

  // Auth Endpoints (Matching Android LoginActivity & Spring Boot /api/v1/auth)
  async sendOtp(mobile, channel = 'SMS') {
    return this.request('/auth/send-login-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, channel })
    });
  }

  async verifyOtp(mobile, otp, name = '') {
    const res = await this.request('/auth/verify-login-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp, fullName: name })
    });
    if (res && res.success && res.data) {
      const u = res.data.user || res.data;
      if (res.data.token) this.setToken(res.data.token);
      localStorage.setItem('bys_user_phone', u.phone || mobile);
      localStorage.setItem('bys_user_name', u.fullName || u.name || name || 'User');
      localStorage.setItem('bys_user', JSON.stringify(u));
    }
    return res;
  }

  async login(identifier, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    if (res && res.success && res.data) {
      const u = res.data.user || res.data;
      if (res.data.token) this.setToken(res.data.token);
      localStorage.setItem('bys_user_phone', u.phone || u.mobile || identifier);
      localStorage.setItem('bys_user_name', u.fullName || u.name || 'User');
      localStorage.setItem('bys_user', JSON.stringify(u));
    }
    return res;
  }

  async register(fullName, mobile, email, password) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, mobile, email, password })
    });
    if (res && res.success && res.data) {
      const u = res.data.user || res.data;
      if (res.data.token) this.setToken(res.data.token);
      localStorage.setItem('bys_user_phone', u.phone || mobile);
      localStorage.setItem('bys_user_name', u.fullName || fullName);
      localStorage.setItem('bys_user', JSON.stringify(u));
    }
    return res;
  }

  // Catalog Endpoints matching Android ApiClient.java
  async getHotels() {
    try {
      // 1. Fetch live registered partner hotels
      const res = await this.request('/partners/hotels');
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        res.data = res.data.map(h => ({
          ...h,
          name: h.businessName || h.name || 'Hotel',
          businessName: h.businessName || h.name || 'Hotel',
          city: h.city || '',
          address: h.address || h.city || '',
          startingPrice: Number(h.startingPrice || h.price1Day || 0),
          price1Day: Number(h.price1Day || h.startingPrice || 0),
          rating: Number(h.rating) || 0,
          verified: h.verified !== undefined ? h.verified : true,
          imageUrl: window.resolveBysImageUrl(h.photoPath || h.imageUrl, 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E'),
          photoPath: window.resolveBysImageUrl(h.photoPath || h.imageUrl, 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E')
        }));
        return res;
      }
      // 2. Fallback to /hotels if partners is empty
      const fallbackRes = await this.request('/hotels');
      if (fallbackRes && fallbackRes.success && Array.isArray(fallbackRes.data)) {
        fallbackRes.data = fallbackRes.data.map(h => ({
          ...h,
          name: h.businessName || h.name || 'Hotel',
          businessName: h.businessName || h.name || 'Hotel',
          imageUrl: window.resolveBysImageUrl(h.photoPath || h.imageUrl, 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E'),
          startingPrice: Number(h.startingPrice || h.price1Day || 0)
        }));
      }
      return fallbackRes;
    } catch (e) {
      console.warn('Error fetching hotels:', e);
      return { success: false, data: [] };
    }
  }

  async getAgencies() {
    return this.request('/partners/agencies');
  }

  async getRooms(partnerId = null) {
    try {
      const endpoint = partnerId ? `/rooms/partner/${partnerId}` : '/rooms';
      const res = await this.request(endpoint);
      if (res && res.success && Array.isArray(res.data)) {
        res.data = res.data.filter(r => { const st = String((r && r.status) || 'AVAILABLE').toUpperCase(); return st !== 'DELETED' && st !== 'REMOVED'; }).map(r => {
          const rawImgSource = r.imageUrl || r.photoPath || (Array.isArray(r.images) ? r.images.join(';;;') : '') || (Array.isArray(r.photos) ? r.photos.join(';;;') : '');
          const imgList = String(rawImgSource || '').split(/;{2,}/).map(s => s.replace(/^;+|;+$/g, '').trim()).filter(s => s && s !== 'null' && s !== 'undefined').map(s => window.resolveBysImageUrl(s, 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E'));
          const primaryImg = imgList[0] || 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E';
          return {
            ...r,
            partnerId: Number(r.partnerId || 0),
            hotelId: Number(r.partnerId || r.hotelId || 0),
            hotelName: r.hotelName || '',
            roomNumber: r.roomNumber || '',
            roomType: r.roomType || 'Standard Room',
            price1Day: Number(r.price1Day || r.pricePerNight || r.basePrice || 0),
            price2Day: Number(r.price2Day || 0),
            price3Day: Number(r.price3Day || 0),
            price7Day: Number(r.price7Day || 0),
            pricePerNight: Number(r.price1Day || r.pricePerNight || r.basePrice || 0),
            basePrice: Number(r.price1Day || r.basePrice || r.pricePerNight || 0),
            maxGuests: Number(r.maxGuests || r.capacity || 2),
            capacity: Number(r.maxGuests || r.capacity || 2),
            imageUrl: primaryImg,
            images: imgList.length > 0 ? imgList : [primaryImg]
          };
        });
      }
      return res;
    } catch (e) {
      console.warn('Error fetching rooms:', e);
      return { success: false, data: [] };
    }
  }

  async getTours(partnerId = null) {
    try {
      const endpoint = partnerId ? `/tours/partner/${partnerId}` : '/tours';
      const res = await this.request(endpoint);
      if (res && res.success && Array.isArray(res.data)) {
        res.data = res.data.map(t => {
          const imgList = (t.imageUrl || '').split(';;;').filter(Boolean);
          const primaryImg = imgList[0] || t.imageUrl || 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 400 260%27%3E%3Crect width=%27400%27 height=%27260%27 fill=%27%23F1F5F9%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 fill=%27%2394A3B8%27 font-family=%27sans-serif%27 font-size=%2716%27%3EPhoto%20Unavailable%3C/text%3E%3C/svg%3E';
          return {
            ...t,
            partnerId: Number(t.partnerId || 0),
            agencyName: t.agencyName || '',
            title: t.title || '',
            destination: t.destination || '',
            duration: t.durationText || t.duration || '',
            durationText: t.durationText || t.duration || '',
            pricePerPerson: Number(t.pricePerPerson || t.price || 0),
            couplePrice: Number(t.couplePrice || 0),
            groupPrice: Number(t.groupPrice || 0),
            rating: Number(t.rating) || 0,
            imageUrl: primaryImg,
            images: imgList.length > 0 ? imgList : [primaryImg]
          };
        });
      }
      return res;
    } catch (e) {
      console.warn('Error fetching tours:', e);
      return { success: false, data: [] };
    }
  }

  async getPopularItems() {
    return this.request('/catalog/popular');
  }

  async searchTours(query) {
    return this.request(`/tours/search?q=${encodeURIComponent(query)}`);
  }

  // Booking & Reservation Endpoints
  async getUserProfile(userId) {
    return this.request(`/users/${userId}/profile?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async updateUserProfile(userId, profilePayload) {
    return this.request(`/users/${userId}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profilePayload)
    });
  }

  async uploadImage(file, folder = 'avatars', fileName = null) {
    const formData = new FormData();
    formData.append('folder', folder);
    formData.append('file', file, fileName || file.name || 'avatar.jpg');
    const token = this.getToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${this.baseUrl}/storage/upload`, {
      method: 'POST',
      headers,
      body: formData
    });
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : { success: res.ok };
    } catch {
      return { success: res.ok, data: text };
    }
  }

  async getUserBookings(userId) {
    return this.request(`/bookings/user/${userId}?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async createBooking(bookingPayload) {
    return this.request('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingPayload)
    });
  }

  async lockRoom(lockPayload) {
    return this.request('/bookings/lock-room', {
      method: 'POST',
      body: JSON.stringify(lockPayload)
    });
  }

  async getPaymentConfig() {
    return this.request('/payments/config');
  }

  async createPaymentOrder(orderPayload) {
    return this.request('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(orderPayload)
    });
  }

  async verifyPayment(verifyPayload) {
    return this.request('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(verifyPayload)
    });
  }

  async calculatePrice(payload) {
    return this.request('/bookings/calculate-price', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async cancelBooking(bookingId, reason = '') {
    return this.request(`/bookings/${bookingId}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason })
    });
  }

  async getUserHotelFeedbacks(userId) {
    return this.request(`/hotels/feedbacks/user/${userId}?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async getHotelFeedbacks(partnerId) {
    return this.request(`/hotels/${partnerId}/feedbacks?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async submitHotelFeedback(payload) {
    return this.request('/hotels/feedbacks', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  // Active bookings for room availability check (matching Android ApiClient.java)
  async getActiveBookingsForRoom(roomId) {
    const cleanId = String(roomId).replace(/\D/g, '') || roomId;
    return this.request(`/bookings/room/${cleanId}/active`);
  }

  async checkRoomAvailability(roomId, checkIn, checkOut) {
    const cleanId = String(roomId).replace(/\D/g, '') || roomId;
    return this.request(`/bookings/room/${cleanId}/availability?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`);
  }

  // Coupon Endpoints (public active coupons for travelers & guests)
  async getCouponsByPartner(partnerId) {
    if (!partnerId || Number(partnerId) <= 0) return { success: true, data: [] };
    return this.request(`/coupons/public/partner/${encodeURIComponent(partnerId)}`);
  }

  async getCouponsByHotel(hotelName) {
    if (!hotelName) return { success: true, data: [] };
    return this.request(`/coupons/hotel/${encodeURIComponent(hotelName)}`);
  }

  async getCoupons(partnerId = null, hotelName = '') {
    try {
      if (partnerId && Number(partnerId) > 0) {
        const res = await this.getCouponsByPartner(partnerId);
        if (res && res.success && Array.isArray(res.data)) {
          if (res.data.length > 0 || !hotelName) return res;
        }
      }
      if (hotelName) {
        const res = await this.getCouponsByHotel(hotelName);
        if (res && res.success && Array.isArray(res.data)) return res;
      }
    } catch (e) {
      console.warn('Error fetching coupons:', e);
    }
    return { success: true, data: [] };
  }

  async validateCoupon(code, amount, partnerId = 0) {
    return this.request('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ couponCode: code, bookingAmount: Number(amount) || 0, partnerId: Number(partnerId) || 0 })
    });
  }

  // Live Chat Endpoints
  async getChatMessages(bookingId) {
    return this.request(`/chat/booking/${bookingId}?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async getChatMessagesSince(bookingId, lastId) {
    return this.request(`/chat/booking/${bookingId}/since/${lastId}?_t=${Date.now()}`, {
      cache: 'no-store'
    });
  }

  async sendChatMessage(payload) {
    return this.request('/chat/send', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  // Notifications
  async getNotifications(userId) {
    return this.request(`/notifications/user/${userId}`);
  }

  // Live Tour Driver Tracking (with starting-date gate)
  async getCustomerTourTracking(tourId) {
    return this.request(`/tracking/tour/${tourId}/customer-status`);
  }

  async markAllNotificationsRead(userId) {
    return this.request(`/notifications/user/${userId}/read-all`, {
      method: 'PUT'
    });
  }
}

window.api = new ApiService();

window.applyNavProfileButton = function (btn) {
  if (!btn) return;
  const userJson = localStorage.getItem('bys_user');
  const userPhone = localStorage.getItem('bys_user_phone');
  if (userJson || userPhone) {
    let u = null;
    let name = localStorage.getItem('bys_user_name') || userPhone || 'Traveller';
    try {
      if (userJson) {
        u = JSON.parse(userJson);
        if (u && (u.fullName || u.name)) {
          name = u.fullName || u.name;
        }
      }
    } catch (e) {}

    const userSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>' +
      '<circle cx="12" cy="7" r="4"></circle>' +
      '</svg>';

    const renderBtn = function (fullName, avatarVal) {
      const cleanName = String(fullName || 'Profile').trim();
      const firstName = cleanName.split(/\s+/)[0] || 'Profile';

      btn.textContent = '';
      btn.style.display = 'inline-flex';
      btn.style.alignItems = 'center';
      btn.style.gap = '8px';

      const avatarWrap = document.createElement('span');
      avatarWrap.className = 'bys-nav-avatar-wrap';
      avatarWrap.style.cssText =
        'width:24px;height:24px;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(255,255,255,0.22);border:1.5px solid rgba(255,255,255,0.75);color:currentColor;';

      const src = typeof avatarVal === 'string' ? avatarVal.trim() : '';
      if (src && (/^https?:\/\//i.test(src) || /^data:image\//i.test(src) || /^\/\//.test(src))) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = firstName;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
        img.onerror = function () {
          avatarWrap.innerHTML = userSvg;
        };
        avatarWrap.appendChild(img);
      } else {
        avatarWrap.innerHTML = userSvg;
      }

      const nameSpan = document.createElement('span');
      nameSpan.className = 'bys-nav-username';
      nameSpan.textContent = firstName;

      btn.appendChild(avatarWrap);
      btn.appendChild(nameSpan);
      btn.title = 'Logged in as ' + cleanName + ' (Click to view Profile)';
      btn.onclick = function () {
        window.location.href = 'profile.html';
      };
    };

    const cachedAvatar = (u && (u.avatarName || u.avatarUrl || u.profileImage || u.photoUrl)) || '';
    renderBtn(name, cachedAvatar);

    const token = localStorage.getItem('bys_auth_token');
    if (u && u.id && !cachedAvatar && token && !window.__bysNavProfileFetched && window.api && typeof window.api.getUserProfile === 'function') {
      window.__bysNavProfileFetched = true;
      window.api.getUserProfile(u.id).then(function (res) {
        const p = (res && (res.data || res.user)) || res;
        if (!p || typeof p !== 'object') return;
        const liveAvatar = p.avatarName || p.avatarUrl || p.profileImage || p.photoUrl || '';
        const liveName = p.fullName || p.name || name;
        if (liveAvatar || liveName !== name) {
          try {
            const updatedUser = Object.assign({}, u, {
              fullName: liveName,
              avatarName: liveAvatar || u.avatarName
            });
            localStorage.setItem('bys_user', JSON.stringify(updatedUser));
          } catch (e) {}
          renderBtn(liveName, liveAvatar);
        }
      }).catch(function () {});
    }
  } else {
    btn.style.display = '';
    btn.style.alignItems = '';
    btn.style.gap = '';
    btn.innerHTML = 'Sign In / Sign Up';
    btn.title = 'Sign In / Sign Up';
    btn.onclick = function () {
      if (typeof openAuthModal === 'function') {
        openAuthModal('traveler');
      }
    };
  }
};

window.fetchRealHotelRatingsMap = async function (hotelIds) {
  const hotelStats = {};
  const roomStats = {};
  if (!window.api || typeof window.api.getHotelFeedbacks !== 'function' || !Array.isArray(hotelIds)) {
    return { hotelStats, roomStats };
  }
  const uniqueIds = Array.from(new Set(hotelIds.map(Number).filter(id => id > 0)));
  if (uniqueIds.length === 0) return { hotelStats, roomStats };

  await Promise.all(uniqueIds.map(async function (pid) {
    try {
      const res = await window.api.getHotelFeedbacks(pid);
      if (!res || !res.success || !Array.isArray(res.data)) return;
      let hSum = 0;
      let hCnt = 0;
      res.data.forEach(function (f) {
        const score = Number(f.rating || 0);
        if (score <= 0) return;
        hSum += score;
        hCnt += 1;
        const rmId = Number(f.room_id || f.roomId || 0);
        if (rmId > 0) {
          if (!roomStats[rmId]) roomStats[rmId] = { sum: 0, count: 0, avg: 0 };
          roomStats[rmId].sum += score;
          roomStats[rmId].count += 1;
          roomStats[rmId].avg = Math.round((roomStats[rmId].sum / roomStats[rmId].count) * 10) / 10;
        }
      });
      if (hCnt > 0) {
        hotelStats[pid] = {
          avg: Math.round((hSum / hCnt) * 10) / 10,
          count: hCnt
        };
      }
    } catch (e) {}
  }));

  return { hotelStats, roomStats };
};

(function initGlobalNetworkBanner() {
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
