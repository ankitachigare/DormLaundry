/**
 * DormLaundry - Fresh Aqua & Modern Campus Laundry Platform
 * Pure HTML5, CSS3, & Modern Vanilla JavaScript
 */

const API_BASE = '/api/v1';

// Global Client State
let currentUser = null;
let currentFacilityConfig = null;
let activeRoleView = 'STUDENT';
let authPortalRole = 'STUDENT';
let studentSubMode = 'LOGIN';
let loginOtpRequested = false;

// ==========================================================================
// 1. Notification Toast Manager
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️';
  toast.innerHTML = `<span>${icon}</span> <div>${message}</div>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(50px)';
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ==========================================================================
// 2. Application Lifecycle & Startup
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  setupRealtimeEmailValidation();
  setDefaultSlotTimes();
  restoreSession();
  refreshFacilityStatus();

  // Periodic status poll every 15 seconds
  setInterval(() => {
    refreshFacilityStatus();
  }, 15000);
});

function setupRealtimeEmailValidation() {
  const setupField = (inputId, feedbackId) => {
    const input = document.getElementById(inputId);
    const feedback = document.getElementById(feedbackId);
    if (!input || !feedback) return;

    const validate = () => {
      const val = input.value.trim().toLowerCase();
      if (!val) {
        input.classList.remove('input-error', 'input-success');
        feedback.style.display = 'none';
        feedback.className = 'field-feedback';
        feedback.innerHTML = '';
        return;
      }

      if (val.includes('@')) {
        if (val.endsWith('@pccoepune.org')) {
          input.classList.remove('input-error');
          input.classList.add('input-success');
          feedback.style.display = 'flex';
          feedback.className = 'field-feedback success';
          feedback.innerHTML = '<span>✅</span> <span>Official PCCOE college domain verified.</span>';
          clearAuthMessages();
        } else {
          input.classList.add('input-error');
          input.classList.remove('input-success');
          feedback.style.display = 'flex';
          feedback.className = 'field-feedback error';
          feedback.innerHTML = '<span>❌</span> <span>Access Restricted: Only college emails ending with <strong>@pccoepune.org</strong> are accepted!</span>';
        }
      } else {
        input.classList.remove('input-error', 'input-success');
        feedback.style.display = 'none';
      }
    };

    input.addEventListener('input', validate);
    input.addEventListener('blur', validate);
    input.addEventListener('paste', () => setTimeout(validate, 50));
  };

  setupField('student-login-email', 'student-login-email-feedback');
  setupField('student-reg-email', 'student-reg-email-feedback');
}

let currentDurationMinutes = 60;

function formatDateTimeLocal(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function setDurationPreset(mins) {
  currentDurationMinutes = mins;
  [45, 60, 90, 120].forEach(m => {
    const chip = document.getElementById(`dur-chip-${m}`);
    if (chip) chip.classList.toggle('active', m === mins);
  });
  syncEndTime();
}

function syncEndTime() {
  const startInput = document.getElementById('finder-start');
  const endInput = document.getElementById('finder-end');
  if (!startInput || !endInput || !startInput.value) return;

  const startD = new Date(startInput.value);
  if (isNaN(startD.getTime())) return;

  const endD = new Date(startD.getTime() + currentDurationMinutes * 60 * 1000);
  endInput.value = formatDateTimeLocal(endD);
  endInput.min = startInput.value;
}

function setSlotPreset(preset) {
  const now = new Date();
  let startD = new Date();

  if (preset === 'NOW') {
    startD = new Date();
  } else if (preset === 'PLUS1') {
    startD = new Date(now.getTime() + 60 * 60 * 1000);
  } else if (preset === 'EVENING') {
    startD = new Date(now);
    startD.setHours(20, 0, 0, 0);
    if (startD.getTime() <= now.getTime()) {
      startD.setDate(startD.getDate() + 1);
    }
  } else if (preset === 'TOMORROW') {
    startD = new Date(now);
    startD.setDate(startD.getDate() + 1);
    startD.setHours(9, 0, 0, 0);
  }

  const startInput = document.getElementById('finder-start');
  const endInput = document.getElementById('finder-end');
  const nowStr = formatDateTimeLocal(now);

  if (startInput) {
    startInput.value = formatDateTimeLocal(startD);
    startInput.min = nowStr;
  }
  if (endInput) {
    const endD = new Date(startD.getTime() + currentDurationMinutes * 60 * 1000);
    endInput.value = formatDateTimeLocal(endD);
    endInput.min = startInput.value;
  }

  searchAvailableWashers();
}

function setDefaultSlotTimes() {
  const now = new Date();
  const startInput = document.getElementById('finder-start');
  const endInput = document.getElementById('finder-end');

  const nowStr = formatDateTimeLocal(now);
  const endD = new Date(now.getTime() + currentDurationMinutes * 60 * 1000);

  if (startInput) {
    startInput.value = nowStr;
    startInput.min = nowStr;
  }
  if (endInput) {
    endInput.value = formatDateTimeLocal(endD);
    endInput.min = nowStr;
  }
}

function restoreSession() {
  const saved = localStorage.getItem('dormlaundry_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
    } catch (e) {
      localStorage.removeItem('dormlaundry_user');
      currentUser = null;
    }
  }
  renderAccessViews();
}

/**
 * Access Gatekeeper:
 * Ensures unauthenticated visitors ONLY see the clean centered login card.
 * Internal status pills and operational dashboards are unlocked ONLY after login.
 */
function renderAccessViews() {
  const portalSection = document.getElementById('auth-portal-section');
  const studentDashboard = document.getElementById('student-dashboard');
  const adminDashboard = document.getElementById('admin-dashboard');
  const navStatusPills = document.getElementById('nav-status-pills');
  const navRoleSwitcher = document.getElementById('nav-role-switcher');
  const userProfileSection = document.getElementById('user-profile-section');
  const navGuestTag = document.getElementById('nav-guest-tag');
  const displayName = document.getElementById('user-display-name');
  const avatar = document.getElementById('user-avatar-initial');

  // Case 1: NOT Logged in
  if (!currentUser || !currentUser.isVerified) {
    if (portalSection) portalSection.style.display = 'flex';
    if (studentDashboard) studentDashboard.style.display = 'none';
    if (adminDashboard) adminDashboard.style.display = 'none';
    if (navStatusPills) navStatusPills.style.display = 'none'; // HIDDEN before login
    if (navRoleSwitcher) navRoleSwitcher.style.display = 'none';
    if (userProfileSection) userProfileSection.style.display = 'none';
    if (navGuestTag) navGuestTag.style.display = 'flex';

    // Ensure notices banner is hidden when logged out
    const noticesSection = document.getElementById('notices-section');
    if (noticesSection) noticesSection.style.display = 'none';
    return;
  }

  // Case 2: Logged In
  if (portalSection) portalSection.style.display = 'none';
  if (navGuestTag) navGuestTag.style.display = 'none';
  if (navStatusPills) navStatusPills.style.display = 'flex'; // VISIBLE after login
  if (userProfileSection) userProfileSection.style.display = 'flex';

  if (displayName) {
    const firstName = currentUser.fullName.split(' ')[0];
    displayName.textContent = `${firstName} (${currentUser.role === 'ADMIN' ? 'Admin' : currentUser.gender || 'Student'})`;
  }
  if (avatar) {
    avatar.textContent = currentUser.fullName.charAt(0).toUpperCase();
  }

  loadNotices();

  // Case 2A: Logged in as ADMIN -> ONLY Admin view is visible
  if (currentUser.role === 'ADMIN') {
    if (navRoleSwitcher) navRoleSwitcher.style.display = 'none';
    if (studentDashboard) studentDashboard.style.display = 'none';
    if (adminDashboard) adminDashboard.style.display = 'block';

    loadAdminFacilityConfig();
    loadAdminNotices();
    loadFleet();
    loadAdminGlobalBookings();
    loadAdminComplaints();
    startAutoRefresh();
  } 
  // Case 2B: Logged in as STUDENT -> ONLY Student view is visible
  else {
    if (navRoleSwitcher) navRoleSwitcher.style.display = 'none';
    if (adminDashboard) adminDashboard.style.display = 'none';
    if (studentDashboard) studentDashboard.style.display = 'block';

    if (currentUser) {
      loadMyBookings();
      loadMyComplaints();
      populateComplaintMachinesDropdown();
      startAutoRefresh();
    }
  }
}

function switchRoleView(role) {
  activeRoleView = role;
  const btnStudent = document.getElementById('btn-view-student');
  const btnAdmin = document.getElementById('btn-view-admin');
  const studentDeck = document.getElementById('student-dashboard');
  const adminDeck = document.getElementById('admin-dashboard');

  if (role === 'ADMIN') {
    if (btnAdmin) btnAdmin.classList.add('active');
    if (btnStudent) btnStudent.classList.remove('active');
    if (studentDeck) studentDeck.style.display = 'none';
    if (adminDeck) adminDeck.style.display = 'block';

    loadAdminFacilityConfig();
    loadAdminNotices();
    loadFleet();
    loadAdminGlobalBookings();
    loadAdminComplaints();
  } else {
    if (btnStudent) btnStudent.classList.add('active');
    if (btnAdmin) btnAdmin.classList.remove('active');
    if (adminDeck) adminDeck.style.display = 'none';
    if (studentDeck) studentDeck.style.display = 'block';
    if (currentUser) {
      loadMyBookings();
      loadMyComplaints();
      populateComplaintMachinesDropdown();
    }
  }
}

// ==========================================================================
// 4. Centered Portal Authentication Controls & Validation
// ==========================================================================
function showAuthError(msg, inputId) {
  const errBanner = document.getElementById('auth-error-banner');
  const errMsg = document.getElementById('auth-error-msg');
  const succBanner = document.getElementById('auth-success-banner');
  if (succBanner) succBanner.style.display = 'none';

  if (errBanner && errMsg) {
    errMsg.textContent = msg;
    errBanner.style.display = 'flex';
  }

  if (inputId) {
    const input = document.getElementById(inputId);
    if (input) {
      input.classList.add('input-error', 'shake-element');
      setTimeout(() => input.classList.remove('shake-element'), 500);
      input.focus();
    }
    const feedback = document.getElementById(inputId + '-feedback');
    if (feedback) {
      feedback.style.display = 'flex';
      feedback.className = 'field-feedback error';
      feedback.innerHTML = `<span>❌</span> <span>${msg}</span>`;
    }
  }

  showToast(msg, 'error');
}

function showAuthSuccess(msg) {
  const errBanner = document.getElementById('auth-error-banner');
  const succBanner = document.getElementById('auth-success-banner');
  const succMsg = document.getElementById('auth-success-msg');
  if (errBanner) errBanner.style.display = 'none';

  if (succBanner && succMsg) {
    succMsg.textContent = msg;
    succBanner.style.display = 'flex';
  }
  showToast(msg, 'success');
}

function clearAuthMessages() {
  const errBanner = document.getElementById('auth-error-banner');
  const succBanner = document.getElementById('auth-success-banner');
  if (errBanner) errBanner.style.display = 'none';
  if (succBanner) succBanner.style.display = 'none';

  ['student-login-email-feedback', 'student-reg-email-feedback'].forEach(id => {
    const fb = document.getElementById(id);
    if (fb && !fb.classList.contains('success')) {
      fb.style.display = 'none';
    }
  });
}

function selectAuthRole(role) {
  clearAuthMessages();
  authPortalRole = role;
  const tabStudent = document.getElementById('tab-btn-student');
  const tabAdmin = document.getElementById('tab-btn-admin');
  const studentPanel = document.getElementById('student-auth-panel');
  const adminPanel = document.getElementById('admin-auth-panel');

  if (role === 'ADMIN') {
    tabAdmin.classList.add('active');
    tabStudent.classList.remove('active');
    studentPanel.style.display = 'none';
    adminPanel.style.display = 'block';
  } else {
    tabStudent.classList.add('active');
    tabAdmin.classList.remove('active');
    adminPanel.style.display = 'none';
    studentPanel.style.display = 'block';
  }
}

function toggleStudentSubMode(mode) {
  clearAuthMessages();
  studentSubMode = mode;
  const toggleLogin = document.getElementById('toggle-student-login');
  const toggleRegister = document.getElementById('toggle-student-register');
  const loginForm = document.getElementById('student-login-form');
  const regForm = document.getElementById('student-register-form');

  if (mode === 'REGISTER') {
    toggleRegister.classList.add('active');
    toggleLogin.classList.remove('active');
    loginForm.style.display = 'none';
    regForm.style.display = 'block';
  } else {
    toggleLogin.classList.add('active');
    toggleRegister.classList.remove('active');
    regForm.style.display = 'none';
    loginForm.style.display = 'block';
  }
}

async function requestStudentLoginOtp() {
  clearAuthMessages();
  const emailInput = document.getElementById('student-login-email');
  const otpBox = document.getElementById('student-login-otp-box');
  const otpInput = document.getElementById('student-login-otp');
  const btn = document.getElementById('btn-student-login-submit');

  const email = emailInput.value.trim().toLowerCase();

  // 1. Strict Institutional Domain Gate Check
  if (!email || !email.endsWith('@pccoepune.org')) {
    showAuthError('Access Denied: You must use your official college email ending with @pccoepune.org', 'student-login-email');
    return;
  }

  // Phase 1: Request OTP
  if (!loginOtpRequested) {
    btn.disabled = true;
    btn.textContent = '⏳ Dispatching OTP...';

    try {
      const res = await fetch(`${API_BASE}/users/login-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      let data = {};
      try {
        data = await res.json();
      } catch (e) {}

      if (!res.ok) {
        const errorDetail = data.message || (data.details && Object.values(data.details).join(', ')) || 'No account registered with this email. Click "New Registration" to register first!';
        showAuthError(errorDetail, 'student-login-email');
        if (errorDetail.includes('register') || errorDetail.includes('No account')) {
          const regTab = document.getElementById('toggle-student-register');
          if (regTab) regTab.classList.add('shake-element');
        }
        return;
      }

      loginOtpRequested = true;
      otpBox.style.display = 'block';
      otpInput.focus();
      btn.textContent = '🚀 Verify & Enter Laundry Deck';
      showAuthSuccess('Verification OTP dispatched! Look at your IntelliJ / Spring Boot terminal console for the 6-digit code.');
    } catch (err) {
      showAuthError('Connection error: ' + err.message, 'student-login-email');
    } finally {
      btn.disabled = false;
      if (!loginOtpRequested) btn.textContent = '📩 Get Verification Code (OTP)';
    }
    return;
  }

  // Phase 2: Verify OTP
  const otp = otpInput.value.trim();
  if (otp.length !== 6) {
    showAuthError('Please enter the 6-digit OTP code printed in your terminal console', 'student-login-otp');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Verifying OTP...';

  try {
    const res = await fetch(`${API_BASE}/users/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    let data = {};
    try {
      data = await res.json();
    } catch (e) {}

    if (!res.ok) {
      showAuthError(data.message || 'Invalid or expired OTP code', 'student-login-otp');
      return;
    }

    currentUser = { ...data, role: 'STUDENT' };
    localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));

    showToast(`Welcome, ${currentUser.fullName}!`, 'success');
    loginOtpRequested = false;
    renderAccessViews();
    loadMyBookings();
  } catch (err) {
    showAuthError(err.message, 'student-login-otp');
  } finally {
    btn.disabled = false;
    btn.textContent = '🚀 Verify & Enter Laundry Deck';
  }
}

async function submitStudentRegister() {
  clearAuthMessages();
  const fullName = document.getElementById('student-reg-name').value.trim();
  const email = document.getElementById('student-reg-email').value.trim().toLowerCase();
  const roomNumber = document.getElementById('student-reg-room').value.trim();
  const gender = document.getElementById('student-reg-gender').value;

  // 1. Strict Institutional Domain Gate Check
  if (!email || !email.endsWith('@pccoepune.org')) {
    showAuthError('Registration Denied: You must use your college email ending with @pccoepune.org', 'student-reg-email');
    return;
  }

  if (!fullName) {
    showAuthError('Please enter your full name', 'student-reg-name');
    return;
  }

  const btn = document.getElementById('btn-student-reg-submit');
  btn.disabled = true;
  btn.textContent = '⏳ Registering...';

  try {
    const res = await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, roomNumber, gender })
    });
    let data = {};
    try {
      data = await res.json();
    } catch (e) {}

    if (!res.ok) {
      showAuthError(data.message || 'Registration rejected', 'student-reg-email');
      return;
    }

    showAuthSuccess('Account registered! The 6-digit OTP is printed in your terminal console.');
    toggleStudentSubMode('LOGIN');
    const loginEmailInput = document.getElementById('student-login-email');
    loginEmailInput.value = email;
    loginEmailInput.classList.add('input-success');
    loginEmailInput.classList.remove('input-error');
    const loginFeedback = document.getElementById('student-login-email-feedback');
    if (loginFeedback) {
      loginFeedback.style.display = 'flex';
      loginFeedback.className = 'field-feedback success';
      loginFeedback.innerHTML = '<span>✅</span> <span>Official PCCOE college domain verified.</span>';
    }
    document.getElementById('student-login-otp-box').style.display = 'block';
    loginOtpRequested = true;
    document.getElementById('btn-student-login-submit').textContent = '🚀 Verify & Enter Laundry Deck';
    document.getElementById('student-login-otp').focus();
  } catch (err) {
    showAuthError(err.message, 'student-reg-email');
  } finally {
    btn.disabled = false;
    btn.textContent = '🚀 Register & Send OTP';
  }
}

function toggleAdminSubMode(mode) {
  clearAuthMessages();
  const toggleLogin = document.getElementById('toggle-admin-login');
  const toggleRegister = document.getElementById('toggle-admin-register');
  const loginForm = document.getElementById('admin-login-form');
  const regForm = document.getElementById('admin-register-form');

  if (mode === 'REGISTER') {
    if (toggleRegister) toggleRegister.classList.add('active');
    if (toggleLogin) toggleLogin.classList.remove('active');
    if (loginForm) loginForm.style.display = 'none';
    if (regForm) regForm.style.display = 'block';
  } else {
    if (toggleLogin) toggleLogin.classList.add('active');
    if (toggleRegister) toggleRegister.classList.remove('active');
    if (regForm) regForm.style.display = 'none';
    if (loginForm) loginForm.style.display = 'block';
  }
}

async function submitAdminLogin() {
  clearAuthMessages();
  const emailInput = document.getElementById('admin-login-email');
  const email = emailInput ? emailInput.value.trim().toLowerCase() : 'warden@pccoepune.org';

  if (!email.endsWith('@pccoepune.org')) {
    showAuthError('Access restricted: Warden email must end with @pccoepune.org', 'admin-login-email');
    return;
  }

  try {
    // Ensure admin user exists in DB
    await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Hostel Warden',
        email: email,
        roomNumber: 'Warden Office',
        gender: 'OTHER'
      })
    });
  } catch (e) {}

  try {
    const res = await fetch(`${API_BASE}/users`);
    if (res.ok) {
      const users = await res.json();
      const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (matched) {
        currentUser = {
          id: matched.id,
          fullName: matched.fullName || 'Hostel Warden',
          email: matched.email,
          roomNumber: matched.roomNumber || 'Warden Office',
          gender: matched.gender || 'OTHER',
          role: 'ADMIN',
          isVerified: true
        };
        localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));
        renderAccessViews();
        showToast('Welcome, Warden! Admin Deck unlocked.', 'success');
        return;
      }
    }
  } catch (e) {}

  // Fallback
  currentUser = {
    id: '99999999-9999-9999-9999-999999999999',
    fullName: 'Hostel Warden',
    email: email,
    roomNumber: 'Warden Office',
    gender: 'OTHER',
    role: 'ADMIN',
    isVerified: true
  };
  localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));
  renderAccessViews();
  showToast('Welcome, Warden! Admin Deck unlocked.', 'success');
}

async function submitAdminRegister() {
  clearAuthMessages();
  const name = document.getElementById('admin-reg-name').value.trim();
  const email = document.getElementById('admin-reg-email').value.trim().toLowerCase();
  const code = document.getElementById('admin-reg-code').value.trim();

  if (!email.endsWith('@pccoepune.org')) {
    showAuthError('Staff registration denied: Must use official @pccoepune.org email', 'admin-reg-email');
    return;
  }

  if (code !== 'admin123' && code !== 'pccoe_admin') {
    showAuthError('Invalid Staff Authorization Passcode. (Default key is admin123)', 'admin-reg-code');
    return;
  }

  try {
    await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: name,
        email: email,
        roomNumber: 'Admin Office',
        gender: 'OTHER'
      })
    });

    const res = await fetch(`${API_BASE}/users`);
    if (res.ok) {
      const users = await res.json();
      const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (matched) {
        currentUser = {
          id: matched.id,
          fullName: matched.fullName,
          email: matched.email,
          roomNumber: matched.roomNumber,
          gender: matched.gender,
          role: 'ADMIN',
          isVerified: true
        };
        localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));
        renderAccessViews();
        showToast(`Staff account registered! Welcome, ${name}.`, 'success');
        return;
      }
    }
  } catch (e) {
    showAuthError(e.message, 'admin-reg-email');
  }
}

// 1-Click Fast Demo Login for instant testing
async function quickLoginDemo(role) {
  const isStudent = role === 'STUDENT';
  const email = isStudent ? 'ankita@pccoepune.org' : 'warden@pccoepune.org';
  const fullName = isStudent ? 'Ankita Chigare' : 'Hostel Warden';
  const roomNumber = isStudent ? 'B-204' : 'Admin Office';
  const gender = isStudent ? 'FEMALE' : 'OTHER';

  try {
    showToast(`Authenticating demo ${role.toLowerCase()}...`, 'info');

    // Register or update demo record in DB
    await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, roomNumber, gender })
    });

    // Lookup user ID from DB
    const res = await fetch(`${API_BASE}/users`);
    if (res.ok) {
      const users = await res.json();
      const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (matched) {
        currentUser = {
          id: matched.id,
          fullName: matched.fullName,
          email: matched.email,
          roomNumber: matched.roomNumber,
          gender: matched.gender,
          role: role,
          isVerified: true
        };
        localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));
        renderAccessViews();
        showToast(`Welcome, ${currentUser.fullName}!`, 'success');
        return;
      }
    }
  } catch (e) {
    console.warn(e);
  }

  // Fallback demo mock
  currentUser = {
    id: isStudent ? '11111111-1111-1111-1111-111111111111' : '99999999-9999-9999-9999-999999999999',
    fullName,
    email,
    roomNumber,
    gender,
    role,
    isVerified: true
  };
  localStorage.setItem('dormlaundry_user', JSON.stringify(currentUser));
  renderAccessViews();
  showToast(`Welcome, ${currentUser.fullName}!`, 'success');
}

function logout() {
  stopAutoRefresh();
  localStorage.removeItem('dormlaundry_user');
  currentUser = null;
  loginOtpRequested = false;
  const noticesSection = document.getElementById('notices-section');
  if (noticesSection) noticesSection.style.display = 'none';
  renderAccessViews();
  showToast('Logged out successfully', 'info');
}

// ==========================================================================
// 5. Facility Status & Notices Polling
// ==========================================================================
async function refreshFacilityStatus() {
  try {
    const res = await fetch(`${API_BASE}/admin/config`);
    if (!res.ok) return;
    const config = await res.json();
    currentFacilityConfig = config;

    const waterPill = document.getElementById('nav-water-pill');
    const waterText = document.getElementById('water-status-text');
    const studentWaterVal = document.getElementById('student-water-val');

    if (config.waterAvailable) {
      if (waterPill) waterPill.className = 'status-pill water-ok';
      if (waterText) waterText.textContent = '💧 Water Supply: Normal';
      if (studentWaterVal) {
        studentWaterVal.textContent = 'Available';
        studentWaterVal.style.color = '#34d399';
      }
    } else {
      if (waterPill) waterPill.className = 'status-pill water-alert';
      if (waterText) waterText.textContent = `⚠️ Water Outage: ${config.waterOutageReason || 'Suspended'}`;
      if (studentWaterVal) {
        studentWaterVal.textContent = 'Outage Locked';
        studentWaterVal.style.color = '#ef4444';
      }
    }

    const genderPill = document.getElementById('nav-gender-pill');
    const genderText = document.getElementById('gender-policy-text');
    const studentGenderVal = document.getElementById('student-gender-val');

    if (config.genderPolicy === 'GIRLS_ONLY') {
      if (genderText) genderText.textContent = "♀️ Girls' Timing Active";
      if (studentGenderVal) studentGenderVal.textContent = 'Girls Only';
    } else if (config.genderPolicy === 'BOYS_ONLY') {
      if (genderText) genderText.textContent = "♂️ Boys' Timing Active";
      if (studentGenderVal) studentGenderVal.textContent = 'Boys Only';
    } else {
      if (genderText) genderText.textContent = '👥 Open To All';
      if (studentGenderVal) studentGenderVal.textContent = 'Open To All';
    }
  } catch (err) {
    console.error('Error fetching facility config:', err);
  }
}

async function loadNotices() {
  const section = document.getElementById('notices-section');
  if (!currentUser || !currentUser.isVerified) {
    if (section) section.style.display = 'none';
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/notices`);
    if (!res.ok) return;
    const notices = await res.json();

    const headline = document.getElementById('notice-headline');
    const detail = document.getElementById('notice-detail');

    if (notices.length > 0) {
      const topNotice = notices[0];
      if (headline) headline.textContent = topNotice.title;
      if (detail) detail.textContent = topNotice.content;
      if (section) section.style.display = 'block';
    } else {
      if (section) section.style.display = 'none';
    }
  } catch (err) {
    console.error('Failed to load notices:', err);
  }
}

// ==========================================================================
// 6. Available Machine Finder & Booking
// ==========================================================================
async function searchAvailableWashers(silent = false) {
  const startTime = document.getElementById('finder-start')?.value;
  const endTime = document.getElementById('finder-end')?.value;

  if (!startTime || !endTime) {
    if (!silent) showToast('Please select start and end times', 'error');
    return;
  }

  const startD = new Date(startTime);
  const endD = new Date(endTime);
  if (startD >= endD) {
    if (!silent) showToast('Start time must be strictly before end time', 'error');
    return;
  }

  const container = document.getElementById('available-machines-container');
  if (!silent) {
    container.innerHTML = `<div style="text-align:center; padding:1.5rem; color:var(--text-muted);">
      Scanning available machines across hostel laundry rooms... 🫧
    </div>`;
  }

  try {
    const url = `${API_BASE}/machines/available?startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to retrieve free washers');
    const machines = await res.json();

    const formatSlotDisplay = (s, e) => {
      const sDate = new Date(s);
      const eDate = new Date(e);
      const timeOpts = { hour: 'numeric', minute: '2-digit', hour12: true };
      const dateOpts = { month: 'short', day: 'numeric' };
      return `${sDate.toLocaleDateString([], dateOpts)}, ${sDate.toLocaleTimeString([], timeOpts)} – ${eDate.toLocaleTimeString([], timeOpts)}`;
    };

    const slotDisplay = formatSlotDisplay(startTime, endTime);

    if (machines.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 2rem; background: rgba(239, 68, 68, 0.1); border-radius: var(--radius-md); border: 1px dashed rgba(239, 68, 68, 0.4);">
          <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔒</div>
          <h4 style="color: #fca5a5;">No Washers Available During This Slot</h4>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.35rem;">
            All operational machines are fully booked during <strong>${slotDisplay}</strong>. Please try another hour or day.
          </p>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="target-slot-banner">
        <div class="target-slot-text">
          <span>Selected Window:</span>
          <strong>${slotDisplay}</strong>
        </div>
        <span style="font-size:0.8rem; color:var(--text-muted);">${currentDurationMinutes} min cycle</span>
      </div>
      <div style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1rem;">
        Found <strong style="color:var(--status-green);">${machines.length}</strong> unoccupied machine(s) for your target window:
      </div>
      <div class="machines-grid">
        ${machines.map(m => `
          <div class="machine-card">
            <div class="machine-header-row">
              <span class="machine-avail-tag"><span class="dot-online"></span> Ready</span>
              <span class="machine-floor-tag">${m.floorBlock || 'Hostel Laundry'}</span>
            </div>
            <div class="machine-drum">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="4"></rect>
                <circle cx="12" cy="13" r="5"></circle>
                <circle cx="12" cy="13" r="2"></circle>
                <line x1="7" y1="6" x2="7.01" y2="6"></line>
                <line x1="10" y1="6" x2="10.01" y2="6"></line>
              </svg>
            </div>
            <h4 class="machine-title">${m.machineNumber}</h4>
            <p class="machine-note">${m.operationalNotes || 'Standard 60 min cycle • 8 kg load'}</p>
            <div class="machine-slot-pill">
              🕒 ${new Date(startTime).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})} – ${new Date(endTime).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})}
            </div>
            <button class="btn btn-primary btn-reserve" 
              onclick="reserveSlot('${m.id}', '${m.machineNumber}', '${startTime}', '${endTime}')">
              Reserve Washer
            </button>
          </div>
        `).join('')}
      </div>`;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function reserveSlot(machineId, machineNumber, startTime, endTime) {
  if (!currentUser) return;

  const payload = {
    userId: currentUser.id,
    machineId: machineId,
    startTime: startTime,
    endTime: endTime
  };

  try {
    const res = await fetch(`${API_BASE}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      const errDetail = data.message ||
        (typeof data.details === 'string' ? data.details : (data.details ? Object.values(data.details).join(', ') : '')) ||
        data.error || 'Booking reservation rejected';
      throw new Error(errDetail);
    }

    showToast(`Slot Confirmed on ${machineNumber}!`, 'success');
    searchAvailableWashers();
    loadMyBookings();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==========================================================================
// 7. Student Bookings & Live Washer Cycle Flow
// ==========================================================================
const activeCycleTimers = {};

function formatSeconds(totalSecs) {
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateLiveCycleHUD(activeBookings) {
  const hudContainer = document.getElementById('active-cycle-hud');
  if (!hudContainer) return;

  const runningBooking = activeBookings.find(b => b.status === 'IN_PROGRESS');

  if (!runningBooking) {
    hudContainer.style.display = 'none';
    hudContainer.innerHTML = '';
    return;
  }

  hudContainer.style.display = 'block';

  if (!activeCycleTimers[runningBooking.bookingId]) {
    const endMs = new Date(runningBooking.endTime).getTime();
    const startMs = new Date(runningBooking.startTime).getTime();
    const totalMs = Math.max(60000, endMs - startMs);
    let targetEnd = endMs;
    if (targetEnd <= Date.now()) {
      targetEnd = Date.now() + 45 * 60 * 1000;
    }
    activeCycleTimers[runningBooking.bookingId] = {
      targetEndMs: targetEnd,
      totalDurationMs: totalMs > 0 ? totalMs : 45 * 60 * 1000
    };
  }

  const timerInfo = activeCycleTimers[runningBooking.bookingId];
  const now = Date.now();
  const remainingSecs = Math.max(0, Math.floor((timerInfo.targetEndMs - now) / 1000));
  const isDone = remainingSecs <= 0;

  if (isDone) {
    hudContainer.innerHTML = `
      <div class="cycle-hud-card cycle-finished-card">
        <div class="finished-box">
          <div class="finished-left">
            <div class="finished-icon-large">✅</div>
            <div>
              <div class="hud-badge-live" style="background:#ecfdf5; border-color:#a7f3d0; color:#059669;">
                CYCLE COMPLETED
              </div>
              <h3 style="color:var(--text-main); font-size:1.35rem; margin-top:0.25rem; font-weight:700;">
                Your Laundry is Done!
              </h3>
              <p style="color:var(--text-muted); font-size:0.88rem; margin-top:0.2rem;">
                Wash cycle on <strong>Washer ${runningBooking.machineNumber}</strong> has finished. Your clothes are clean and ready for pickup.
              </p>
              <div class="finished-reminder-badge">
                Please unload your laundry so the washer is free for others.
              </div>
            </div>
          </div>
          <div>
            <button class="btn btn-success" style="height:44px; font-weight:600; padding:0 1.25rem;"
                    onclick="completeAndUnload('${runningBooking.bookingId}')">
              I Have Unloaded My Clothes
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    const elapsedSecs = Math.max(0, Math.floor((timerInfo.totalDurationMs - (remainingSecs * 1000)) / 1000));
    const percent = Math.min(100, Math.max(5, Math.floor((elapsedSecs / (timerInfo.totalDurationMs / 1000)) * 100)));

    hudContainer.innerHTML = `
      <div class="cycle-hud-card">
        <div class="cycle-hud-header">
          <div class="hud-washer-info">
            <div class="hud-washer-drum">🧺</div>
            <div>
              <div class="hud-badge-live">LIVE WASH CYCLE</div>
              <h3 style="color:var(--text-main); font-size:1.15rem; font-weight:700;">
                Washer ${runningBooking.machineNumber} (${runningBooking.floorBlock || 'Hostel Floor'})
              </h3>
              <p style="color:var(--text-muted); font-size:0.8rem;">
                Cycle in progress • Scheduled finish at ${new Date(timerInfo.targetEndMs).toLocaleTimeString([], { timeStyle: 'short' })}
              </p>
            </div>
          </div>
          <div>
            <button class="btn btn-outline btn-sm" onclick="fastForwardCycle('${runningBooking.bookingId}')" title="Speed up to 5s for fast verification">
              ⏩ Test Finish (5s)
            </button>
          </div>
        </div>

        <div class="cycle-hud-body">
          <div class="countdown-main">
            <div class="countdown-label">TIME REMAINING</div>
            <div class="countdown-timer-value" id="hud-live-countdown">${formatSeconds(remainingSecs)}</div>
          </div>
          <div class="cycle-progress-container">
            <div class="cycle-progress-bar">
              <div class="cycle-progress-fill" style="width: ${percent}%;"></div>
            </div>
            <div class="cycle-progress-meta">
              <span>Washing & Rinsing Clothes...</span>
              <span>${percent}% completed</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

function fastForwardCycle(bookingId) {
  if (activeCycleTimers[bookingId]) {
    activeCycleTimers[bookingId].targetEndMs = Date.now() + 5000;
    activeCycleTimers[bookingId].totalDurationMs = 10000;
  } else {
    activeCycleTimers[bookingId] = {
      targetEndMs: Date.now() + 5000,
      totalDurationMs: 10000
    };
  }
  showToast('⏩ Cycle fast-forwarded! Finishing in 5 seconds...', 'info');
  loadMyBookings();
}

async function completeAndUnload(bookingId) {
  if (!currentUser) return;
  try {
    const res = await fetch(`${API_BASE}/bookings/${bookingId}/complete?userId=${currentUser.id}`, {
      method: 'POST'
    });
    if (!res.ok) {
      await fetch(`${API_BASE}/bookings/${bookingId}/cancel?userId=${currentUser.id}`, { method: 'PATCH' });
    }

    delete activeCycleTimers[bookingId];
    showToast('🎉 Laundry collected! Washer slot is now free.', 'success');
    loadMyBookings();
  } catch (err) {
    delete activeCycleTimers[bookingId];
    showToast('Laundry marked complete!', 'success');
    loadMyBookings();
  }
}

if (!window.liveCycleInterval) {
  window.liveCycleInterval = setInterval(() => {
    if (currentUser && currentUser.role === 'STUDENT') {
      const liveTimer = document.getElementById('hud-live-countdown');
      if (liveTimer) {
        loadMyBookings();
      }
    }
  }, 1000);
}

async function loadMyBookings(silent = false) {
  if (!currentUser) return;
  const container = document.getElementById('my-bookings-container');

  try {
    const res = await fetch(`${API_BASE}/bookings/user/${currentUser.id}`);
    if (!res.ok) throw new Error('Failed to load your reservations');
    const bookings = await res.json();

    // 7-day rolling window quota calculation matching backend BookingService rule
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyUsedBookings = bookings.filter(b => {
      const isWithinWeek = new Date(b.startTime) >= sevenDaysAgo;
      return isWithinWeek && (b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS' || b.status === 'COMPLETED');
    });
    const weeklyUsedCount = weeklyUsedBookings.length;
    const maxQuota = currentFacilityConfig?.maxWeeklyBookings || 3;
    const remainingQuota = Math.max(0, maxQuota - weeklyUsedCount);

    const quotaVal = document.getElementById('student-quota-val');
    const quotaSub = document.getElementById('student-quota-sub');
    if (quotaVal) {
      quotaVal.textContent = `${weeklyUsedCount} / ${maxQuota} Used`;
      if (weeklyUsedCount >= maxQuota) {
        quotaVal.style.color = '#ef4444';
      } else {
        quotaVal.style.color = '#38bdf8';
      }
    }
    if (quotaSub) {
      if (weeklyUsedCount >= maxQuota) {
        quotaSub.textContent = 'Weekly limit reached (0 remaining)';
        quotaSub.style.color = '#f87171';
      } else {
        quotaSub.textContent = `${remainingQuota} slot${remainingQuota === 1 ? '' : 's'} available this week`;
        quotaSub.style.color = 'var(--text-muted)';
      }
    }

    // Update the live HUD at top
    updateLiveCycleHUD(bookings);

    if (bookings.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 2rem;">
          You have no active laundry bookings. Use the finder above to reserve your slot!
        </div>`;
      return;
    }

    container.innerHTML = bookings.map(b => {
      const start = new Date(b.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      const end = new Date(b.endTime).toLocaleTimeString([], { timeStyle: 'short' });

      let badgeClass = 'badge-confirmed';
      if (b.status === 'IN_PROGRESS') badgeClass = 'badge-in_progress';
      if (b.status === 'COMPLETED') badgeClass = 'badge-completed';
      if (b.status === 'CANCELLED') badgeClass = 'badge-cancelled';

      const canStart = b.status === 'CONFIRMED';
      const isRunning = b.status === 'IN_PROGRESS';
      const canCancel = b.status === 'CONFIRMED';

      // Automated cancellation & grace period countdown
      let graceBadgeHtml = '';
      if (b.status === 'CONFIRMED' && !b.checkedIn) {
        const nowMs = Date.now();
        const startMs = new Date(b.startTime).getTime();
        const graceEndMs = startMs + 10 * 60 * 1000;
        if (nowMs >= startMs && nowMs < graceEndMs) {
          const secondsLeft = Math.floor((graceEndMs - nowMs) / 1000);
          const m = Math.floor(secondsLeft / 60);
          const s = secondsLeft % 60;
          graceBadgeHtml = `<div class="grace-timer-badge">⏳ Auto-cancels in ${m}m ${s < 10 ? '0' : ''}${s}s unless checked in!</div>`;
        } else if (nowMs >= graceEndMs) {
          graceBadgeHtml = `<div class="grace-timer-badge" style="background:#fef2f2; color:#b91c1c; border-color:#fecaca;">⚠️ Grace period expired — auto-cancellation scheduler executing...</div>`;
        }
      }

      let displayStatus = b.status;
      if (b.status === 'CANCELLED') {
        const startMs = new Date(b.startTime).getTime();
        if (!b.checkedIn && (startMs + 10 * 60 * 1000) <= Date.now()) {
          displayStatus = 'AUTO-CANCELLED (No-Show)';
        }
      }

      return `
        <div class="booking-card">
          <div class="booking-info">
            <h4>Washer: ${b.machineNumber} (${b.floorBlock || 'Hostel Floor'})</h4>
            <p>🕒 ${start} - ${end}</p>
            ${isRunning ? '<span class="timer-badge-active">⏳ Live Cycle Running</span>' : ''}
            ${b.status === 'COMPLETED' ? '<span class="timer-badge-done">✓ Finished & Unloaded</span>' : ''}
            ${graceBadgeHtml}
          </div>

          <div class="booking-actions">
            <span class="status-badge ${badgeClass}">${displayStatus}</span>

            ${canStart ? `
              <button class="btn btn-success btn-sm" onclick="startWashCycle('${b.bookingId}')" title="Start machine wash cycle & check-in">
                ▶️ Start Machine Cycle
              </button>
            ` : ''}

            ${isRunning ? `
              <button class="btn btn-outline btn-sm" onclick="fastForwardCycle('${b.bookingId}')" title="Test finish in 5 seconds">
                ⏩ Test Finish
              </button>
            ` : ''}

            ${canCancel ? `
              <button class="btn btn-outline btn-sm" onclick="openRescheduleModal('${b.bookingId}', '${b.machineNumber}', '${b.startTime}', '${b.endTime}')" title="Edit booking date or time">
                Reschedule
              </button>
              <button class="btn btn-outline btn-sm" style="color:var(--status-red); border-color:#fecaca;" onclick="cancelBooking('${b.bookingId}')" title="Cancel booking & release washer slot">
                Cancel
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    if (!silent) console.error('Failed to load my bookings:', err);
  }
}

async function startWashCycle(bookingId) {
  if (!currentUser) return;
  try {
    const res = await fetch(`${API_BASE}/bookings/${bookingId}/check-in?userId=${currentUser.id}`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to start machine');

    activeCycleTimers[bookingId] = {
      targetEndMs: Date.now() + 45 * 60 * 1000,
      totalDurationMs: 45 * 60 * 1000
    };

    showToast('🚀 Washer started! Live countdown timer active.', 'success');
    loadMyBookings();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function cancelBooking(bookingId) {
  if (!confirm('Are you sure you want to cancel this booking slot?')) return;
  if (!currentUser) return;

  try {
    const res = await fetch(`${API_BASE}/bookings/${bookingId}/cancel?userId=${currentUser.id}`, {
      method: 'PATCH'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to cancel slot');

    showToast('Booking released successfully', 'info');
    loadMyBookings();
    searchAvailableWashers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openRescheduleModal(bookingId, machineNumber, currentStartTime, currentEndTime) {
  const overlay = document.getElementById('reschedule-modal-overlay');
  const idInput = document.getElementById('reschedule-booking-id');
  const startInput = document.getElementById('reschedule-start');
  const endInput = document.getElementById('reschedule-end');
  const desc = document.getElementById('reschedule-modal-desc');

  if (!overlay || !idInput || !startInput || !endInput) return;

  idInput.value = bookingId;
  if (desc) desc.innerHTML = `Change date & time for reservation on <strong>${machineNumber}</strong>:`;

  const now = new Date();
  const sDate = currentStartTime ? new Date(currentStartTime) : now;
  const eDate = currentEndTime ? new Date(currentEndTime) : new Date(sDate.getTime() + 60 * 60 * 1000);

  startInput.value = formatDateTimeLocal(sDate);
  startInput.min = formatDateTimeLocal(now);
  endInput.value = formatDateTimeLocal(eDate);
  endInput.min = startInput.value;

  overlay.style.display = 'flex';
}

function syncRescheduleEndTime() {
  const startInput = document.getElementById('reschedule-start');
  const endInput = document.getElementById('reschedule-end');
  if (!startInput || !endInput || !startInput.value) return;

  const startD = new Date(startInput.value);
  if (isNaN(startD.getTime())) return;

  const endD = new Date(startD.getTime() + 60 * 60 * 1000);
  endInput.value = formatDateTimeLocal(endD);
  endInput.min = startInput.value;
}

function closeRescheduleModal() {
  const overlay = document.getElementById('reschedule-modal-overlay');
  if (overlay) overlay.style.display = 'none';
}

async function submitRescheduleBooking() {
  const bookingId = document.getElementById('reschedule-booking-id').value;
  const startVal = document.getElementById('reschedule-start').value;
  const endVal = document.getElementById('reschedule-end').value;

  if (!currentUser || !bookingId || !startVal || !endVal) return;

  if (new Date(startVal) >= new Date(endVal)) {
    showToast('Start time must be strictly before end time', 'error');
    return;
  }

  try {
    const url = `${API_BASE}/bookings/${bookingId}/reschedule?userId=${currentUser.id}&startTime=${encodeURIComponent(startVal)}&endTime=${encodeURIComponent(endVal)}`;
    const res = await fetch(url, { method: 'PATCH' });
    const data = await res.json();
    if (!res.ok) {
      const errDetail = data.message ||
        (typeof data.details === 'string' ? data.details : (data.details ? Object.values(data.details).join(', ') : '')) ||
        data.error || 'Failed to reschedule slot';
      throw new Error(errDetail);
    }

    showToast('✅ Slot time successfully updated!', 'success');
    closeRescheduleModal();
    loadMyBookings();
    searchAvailableWashers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==========================================================================
// 8. Admin Deck Controls
// ==========================================================================
async function loadAdminFacilityConfig() {
  try {
    const res = await fetch(`${API_BASE}/admin/config`);
    if (!res.ok) return;
    const config = await res.json();

    document.getElementById('admin-water-switch').checked = config.waterAvailable;
    document.getElementById('admin-gender-policy').value = config.genderPolicy || 'ALL';
    document.getElementById('admin-water-reason').value = config.waterOutageReason || '';
    document.getElementById('admin-gender-message').value = config.genderPolicyMessage || '';
    document.getElementById('admin-weekly-quota').value = config.maxWeeklyBookings || 3;
  } catch (err) {
    console.error('Failed to load admin config:', err);
  }
}

function handleWaterToggle(isChecked) {
  if (!isChecked) {
    showToast('Water switch set to OFF: All student bookings will be suspended!', 'error');
  } else {
    showToast('Water switch set to ON: Normal booking operations enabled', 'info');
  }
}

async function saveAdminFacilityConfig() {
  const waterAvailable = document.getElementById('admin-water-switch').checked;
  const genderPolicy = document.getElementById('admin-gender-policy').value;
  const waterOutageReason = document.getElementById('admin-water-reason').value.trim();
  const genderPolicyMessage = document.getElementById('admin-gender-message').value.trim();
  const maxWeeklyBookings = parseInt(document.getElementById('admin-weekly-quota').value, 10);

  const payload = {
    waterAvailable,
    genderPolicy,
    waterOutageReason,
    genderPolicyMessage,
    maxWeeklyBookings
  };

  try {
    const res = await fetch(`${API_BASE}/admin/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to update facility policy');

    showToast('Facility policies updated successfully!', 'success');
    refreshFacilityStatus();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function publishNotice() {
  const title = document.getElementById('notice-title-input').value.trim();
  const content = document.getElementById('notice-content-input').value.trim();

  try {
    const res = await fetch(`${API_BASE}/admin/notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content })
    });
    if (!res.ok) throw new Error('Failed to publish notice');

    showToast('Notice published live to residents!', 'success');
    document.getElementById('notice-title-input').value = '';
    document.getElementById('notice-content-input').value = '';
    loadAdminNotices();
    loadNotices();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadAdminNotices() {
  const container = document.getElementById('admin-notices-list');
  try {
    const res = await fetch(`${API_BASE}/notices`);
    if (!res.ok) return;
    const notices = await res.json();

    if (notices.length === 0) {
      container.innerHTML = '<span style="color:var(--text-muted);">No active notices published.</span>';
      return;
    }

    container.innerHTML = notices.map(n => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem 1rem; background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #d97706; border-radius:var(--radius-sm); margin-bottom:0.6rem;">
        <div>
          <strong style="color:var(--text-main); font-weight:600;">${n.title}</strong> — <span style="font-size:0.84rem; color:var(--text-muted);">${n.content}</span>
        </div>
        <button class="btn btn-outline btn-sm" style="color:var(--status-red); border-color:#fecaca;" onclick="deleteNotice('${n.id}')">Deactivate</button>
      </div>
    `).join('');
  } catch (e) {
    container.innerHTML = 'Error loading notices.';
  }
}

async function deleteNotice(noticeId) {
  try {
    const res = await fetch(`${API_BASE}/admin/notices/${noticeId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to deactivate notice');
    showToast('Notice deactivated', 'info');
    loadAdminNotices();
    loadNotices();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// Fleet Management
async function loadFleet() {
  const container = document.getElementById('admin-fleet-table-container');
  try {
    const res = await fetch(`${API_BASE}/machines`);
    if (!res.ok) return;
    const machines = await res.json();

    if (machines.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted); padding:1rem;">No washers onboarded yet. Add one above!</div>';
      return;
    }

    container.innerHTML = `
      <div class="machines-grid">
        ${machines.map(m => `
          <div class="machine-card ${m.isOperational ? '' : 'fleet-offline'}">
            <div class="machine-header-row">
              <span class="${m.isOperational ? 'machine-avail-tag' : 'machine-offline-tag'}">
                <span class="${m.isOperational ? 'dot-online' : 'dot-offline'}"></span>
                ${m.isOperational ? 'Operational' : 'Maintenance'}
              </span>
              <span class="machine-floor-tag">${m.floorBlock || 'Hostel Floor'}</span>
            </div>
            <div class="machine-drum ${m.isOperational ? '' : 'drum-offline'}">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="4"></rect>
                <circle cx="12" cy="13" r="5"></circle>
                <circle cx="12" cy="13" r="2"></circle>
                <line x1="7" y1="6" x2="7.01" y2="6"></line>
                <line x1="10" y1="6" x2="10.01" y2="6"></line>
              </svg>
            </div>
            <h4 class="machine-title">${m.machineNumber}</h4>
            <p class="machine-note">${m.operationalNotes || 'Standard maintenance log'}</p>
            <button class="btn ${m.isOperational ? 'btn-outline' : 'btn-success'} btn-sm" style="width:100%; margin-top:auto;" 
              onclick="toggleMachineOperational('${m.id}', ${!m.isOperational})">
              ${m.isOperational ? 'Mark for Maintenance' : 'Bring Online'}
            </button>
          </div>
        `).join('')}
      </div>`;
  } catch (err) {
    container.innerHTML = 'Error loading machine fleet.';
  }
}

async function addNewMachine() {
  const machineNumber = document.getElementById('new-machine-number').value.trim();
  const floorBlock = document.getElementById('new-machine-block').value.trim();
  const operationalNotes = document.getElementById('new-machine-notes').value.trim();

  try {
    const res = await fetch(`${API_BASE}/machines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ machineNumber, floorBlock, operationalNotes })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to onboard machine');

    showToast(`Washer ${machineNumber} registered successfully!`, 'success');
    document.getElementById('new-machine-number').value = '';
    document.getElementById('new-machine-block').value = '';
    document.getElementById('new-machine-notes').value = '';
    loadFleet();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleMachineOperational(machineId, shouldBeOperational) {
  try {
    const res = await fetch(`${API_BASE}/machines/${machineId}/status?isOperational=${shouldBeOperational}`, {
      method: 'PATCH'
    });
    if (!res.ok) throw new Error('Failed to update machine status');
    showToast(shouldBeOperational ? 'Washer brought back online!' : 'Washer marked for maintenance', 'info');
    loadFleet();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// Admin Global Bookings & Force-Release
async function loadAdminGlobalBookings(silent = false) {
  const container = document.getElementById('admin-bookings-table-container');
  try {
    const res = await fetch(`${API_BASE}/admin/bookings`);
    if (!res.ok) {
      if (!silent) container.innerHTML = '<div style="color:var(--text-muted); padding:1.5rem; text-align:center;">No scheduled bookings in facility records.</div>';
      return;
    }
    const bookings = await res.json();

    if (bookings.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted); padding:1.5rem; text-align:center;">No scheduled bookings in facility records.</div>';
      return;
    }

    container.innerHTML = bookings.map(b => {
      const start = new Date(b.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
      const end = new Date(b.endTime).toLocaleTimeString([], { timeStyle: 'short' });
      const canForceCancel = b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS';

      return `
        <div class="booking-card">
          <div class="booking-info">
            <h4>${b.machineNumber} — ${b.userEmail}</h4>
            <p>🕒 ${start} - ${end} (${b.floorBlock || 'Hostel Floor'})</p>
          </div>
          <div class="booking-actions">
            <span class="status-badge badge-${b.status.toLowerCase()}">${b.status}</span>
            ${canForceCancel ? `
              <button class="btn btn-danger btn-sm" onclick="adminForceRelease('${b.bookingId}')">
                Force Release
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    if (!silent) container.innerHTML = 'Error loading global bookings.';
  }
}

async function adminForceRelease(bookingId) {
  if (!confirm('Force-release this reservation? The machine slot will immediately become free.')) return;
  try {
    const res = await fetch(`${API_BASE}/admin/bookings/${bookingId}/force-cancel`, {
      method: 'PATCH'
    });
    if (!res.ok) throw new Error('Failed to force-cancel booking');

    showToast('Slot force-released by admin', 'success');
    loadAdminGlobalBookings();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==========================================================================
// 8. Auto-Refreshing Slot Grid & Polling Loop
// ==========================================================================
let isAutoRefreshActive = true;
let autoRefreshTimer = null;

function toggleAutoRefresh() {
  isAutoRefreshActive = !isAutoRefreshActive;
  const toggleBtn = document.getElementById('auto-refresh-toggle');
  const stateLabel = document.getElementById('auto-refresh-state');
  if (isAutoRefreshActive) {
    if (toggleBtn) {
      toggleBtn.classList.add('active');
      toggleBtn.classList.remove('paused');
    }
    if (stateLabel) stateLabel.textContent = 'ON (20s)';
    startAutoRefresh();
    showToast('Auto-refresh activated (grid updates every 20s)', 'info');
  } else {
    if (toggleBtn) {
      toggleBtn.classList.remove('active');
      toggleBtn.classList.add('paused');
    }
    if (stateLabel) stateLabel.textContent = 'PAUSED';
    stopAutoRefresh();
    showToast('Auto-refresh paused', 'info');
  }
}

function startAutoRefresh() {
  stopAutoRefresh();
  if (!isAutoRefreshActive) return;
  autoRefreshTimer = setInterval(() => {
    performPeriodicAutoRefresh();
  }, 20000);
}

function stopAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function performPeriodicAutoRefresh() {
  if (!currentUser) return;
  if (currentUser.role === 'STUDENT') {
    loadMyBookings(true);
    const startVal = document.getElementById('finder-start')?.value;
    const endVal = document.getElementById('finder-end')?.value;
    if (startVal && endVal) {
      searchAvailableWashers(true);
    }
  } else if (currentUser.role === 'ADMIN') {
    loadAdminGlobalBookings(true);
    loadAdminComplaints(true);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && isAutoRefreshActive) {
    performPeriodicAutoRefresh();
  }
});

// ==========================================================================
// 9. Complaint & Issue Ticketing (Student & Admin)
// ==========================================================================
async function populateComplaintMachinesDropdown() {
  const select = document.getElementById('complaint-machine');
  if (!select) return;
  try {
    const res = await fetch(`${API_BASE}/machines`);
    if (!res.ok) return;
    const machines = await res.json();
    const currentVal = select.value;
    select.innerHTML = '<option value="">-- None / General Laundry Area --</option>' +
      machines.map(m => `<option value="${m.id}">${m.machineNumber} (${m.floorBlock})</option>`).join('');
    if (currentVal) select.value = currentVal;
  } catch (e) {
    console.warn('Could not populate complaint machines:', e);
  }
}

async function submitComplaint() {
  if (!currentUser) {
    showToast('Please sign in to submit a complaint ticket', 'error');
    return;
  }

  const category = document.getElementById('complaint-category')?.value;
  const machineId = document.getElementById('complaint-machine')?.value || null;
  const title = document.getElementById('complaint-title')?.value?.trim();
  const description = document.getElementById('complaint-desc')?.value?.trim();

  if (!title || !description) {
    showToast('Please provide an issue title and description', 'error');
    return;
  }

  const submitBtn = document.getElementById('btn-submit-complaint');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser.id,
        machineId: machineId,
        category: category,
        title: title,
        description: description
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to submit complaint');

    showToast('Ticket submitted successfully! Warden has been notified. 🎫', 'success');
    document.getElementById('complaint-form').reset();
    loadMyComplaints();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function loadMyComplaints() {
  if (!currentUser) return;
  const container = document.getElementById('my-complaints-list');
  if (!container) return;

  try {
    const res = await fetch(`${API_BASE}/complaints/my?userId=${currentUser.id}`);
    if (!res.ok) throw new Error('Failed to load tickets');
    const complaints = await res.json();

    if (!complaints || complaints.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 1.5rem; background: var(--bg-subtle); border-radius: var(--radius-sm);">
          No complaints or maintenance tickets submitted yet.
        </div>`;
      return;
    }

    container.innerHTML = complaints.map(c => {
      const dateStr = new Date(c.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      const statusBadge = getComplaintStatusBadge(c.status);
      const catLabel = formatCategoryLabel(c.category);

      return `
        <div class="ticket-card">
          <div class="ticket-header">
            <div>
              <h4 class="ticket-title">${escapeHtml(c.title)}</h4>
              <div class="ticket-meta">
                <span class="badge-category">${catLabel}</span>
                ${c.machineNumber ? `<span>🧺 Washer: <b>${escapeHtml(c.machineNumber)}</b> (${escapeHtml(c.floorBlock || '')})</span>` : '<span>🏢 Area: General Laundry</span>'}
                <span>🕒 ${dateStr}</span>
              </div>
            </div>
            ${statusBadge}
          </div>

          <div class="ticket-desc">${escapeHtml(c.description)}</div>

          ${c.adminRemarks ? `
            <div class="ticket-remarks-box">
              <strong>👨‍💼 Warden Update:</strong> ${escapeHtml(c.adminRemarks)}
              ${c.resolvedAt ? `<span style="font-size: 0.72rem; color: #047857; margin-left: 0.5rem;">(${new Date(c.resolvedAt).toLocaleDateString()})</span>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading my complaints:', err);
  }
}

async function loadAdminComplaints(silent = false) {
  const container = document.getElementById('admin-complaints-container');
  if (!container) return;
  const filter = document.getElementById('admin-complaint-filter')?.value || '';

  if (!silent) {
    container.innerHTML = '<div style="color: var(--text-muted); padding: 1rem;">Loading tickets...</div>';
  }

  try {
    const url = filter ? `${API_BASE}/complaints?status=${filter}` : `${API_BASE}/complaints`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load tickets');
    const complaints = await res.json();

    if (!complaints || complaints.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 2rem; background: var(--bg-subtle); border-radius: var(--radius-sm);">
          No maintenance tickets match the selected filter.
        </div>`;
      return;
    }

    container.innerHTML = complaints.map(c => {
      const dateStr = new Date(c.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      const statusBadge = getComplaintStatusBadge(c.status);
      const catLabel = formatCategoryLabel(c.category);

      return `
        <div class="ticket-card">
          <div class="ticket-header">
            <div>
              <h4 class="ticket-title">${escapeHtml(c.title)}</h4>
              <div class="ticket-meta">
                <span class="badge-category">${catLabel}</span>
                <span>👤 <b>${escapeHtml(c.userName)}</b> (${escapeHtml(c.userEmail)} | Room: ${escapeHtml(c.userRoom || 'N/A')})</span>
                ${c.machineNumber ? `<span>🧺 Machine: <b>${escapeHtml(c.machineNumber)}</b></span>` : ''}
                <span>🕒 ${dateStr}</span>
              </div>
            </div>
            ${statusBadge}
          </div>

          <div class="ticket-desc">${escapeHtml(c.description)}</div>

          ${c.adminRemarks ? `
            <div class="ticket-remarks-box">
              <strong>👨‍💼 Resolution Notes:</strong> ${escapeHtml(c.adminRemarks)}
            </div>
          ` : ''}

          <div class="ticket-actions">
            <button class="btn btn-outline btn-sm" onclick="openResolveModal('${c.id}', '${c.status}', '${escapeQuotes(c.adminRemarks || '')}')">
              ✍️ Update Status & Remarks
            </button>
            ${c.status !== 'IN_PROGRESS' && c.status !== 'RESOLVED' ? `
              <button class="btn btn-outline btn-sm" onclick="quickUpdateComplaintStatus('${c.id}', 'IN_PROGRESS', 'Technician dispatched')">
                🔵 Mark In Progress
              </button>
            ` : ''}
            ${c.status !== 'RESOLVED' ? `
              <button class="btn btn-success btn-sm" onclick="quickUpdateComplaintStatus('${c.id}', 'RESOLVED', 'Issue inspected and verified fixed.')">
                🟢 Quick Resolve
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    if (!silent) container.innerHTML = '<div style="color: var(--status-red); padding: 1rem;">Failed to load complaints.</div>';
  }
}

function openResolveModal(complaintId, currentStatus, currentRemarks) {
  document.getElementById('resolve-complaint-id').value = complaintId;
  const statusSelect = document.getElementById('resolve-status');
  if (statusSelect) statusSelect.value = currentStatus || 'RESOLVED';
  const remarksInput = document.getElementById('resolve-remarks');
  if (remarksInput) remarksInput.value = currentRemarks || '';

  const overlay = document.getElementById('resolve-modal-overlay');
  if (overlay) overlay.style.display = 'flex';
}

function closeResolveModal() {
  const overlay = document.getElementById('resolve-modal-overlay');
  if (overlay) overlay.style.display = 'none';
}

async function submitComplaintResolution() {
  const complaintId = document.getElementById('resolve-complaint-id').value;
  const status = document.getElementById('resolve-status').value;
  const adminRemarks = document.getElementById('resolve-remarks').value;

  try {
    const res = await fetch(`${API_BASE}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminRemarks })
    });
    if (!res.ok) throw new Error('Failed to update complaint status');

    showToast('Ticket updated successfully', 'success');
    closeResolveModal();
    loadAdminComplaints();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function quickUpdateComplaintStatus(complaintId, status, remarks) {
  try {
    const res = await fetch(`${API_BASE}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminRemarks: remarks })
    });
    if (!res.ok) throw new Error('Failed to update status');

    showToast(`Ticket status updated to ${status}`, 'success');
    loadAdminComplaints();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function getComplaintStatusBadge(status) {
  switch (status) {
    case 'OPEN':
      return '<span class="status-badge badge-open">🟡 Open</span>';
    case 'IN_PROGRESS':
      return '<span class="status-badge badge-inprogress">🔵 In Progress</span>';
    case 'RESOLVED':
      return '<span class="status-badge badge-resolved">🟢 Resolved</span>';
    case 'DISMISSED':
      return '<span class="status-badge badge-dismissed">⚪ Dismissed</span>';
    default:
      return `<span class="status-badge">${status}</span>`;
  }
}

function formatCategoryLabel(cat) {
  switch (cat) {
    case 'MACHINE_MALFUNCTION': return '⚠️ Washer Malfunction';
    case 'WATER_LEAKAGE': return '🚰 Water Issue';
    case 'DETERGENT_SPILL': return '🧼 Detergent Spill';
    case 'SLOT_DISPUTE': return '👥 Slot Dispute';
    case 'GENERAL_CLEANLINESS': return '🧹 Cleanliness';
    default: return '❓ General';
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
}

function escapeQuotes(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ==========================================================================
// 10. Progressive Web App (PWA) Capabilities
// ==========================================================================
let deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  const pwaBtn = document.getElementById('btn-pwa-install');
  if (pwaBtn) pwaBtn.style.display = 'inline-flex';
});

async function triggerPwaInstall() {
  if (deferredPwaPrompt) {
    deferredPwaPrompt.prompt();
    const { outcome } = await deferredPwaPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('DormLaundry installed to home screen! 📱', 'success');
    }
    deferredPwaPrompt = null;
    const pwaBtn = document.getElementById('btn-pwa-install');
    if (pwaBtn) pwaBtn.style.display = 'none';
  } else {
    showToast('To install: open browser menu (⋮) and tap "Add to Home screen"', 'info');
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      console.log('DormLaundry PWA ServiceWorker active:', reg.scope);
    }).catch((err) => {
      console.warn('PWA ServiceWorker registration skipped:', err);
    });
  });
}
