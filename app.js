// --- Initial Setup & Dummy Data ---
// Seed dummy donors if not present
if (!localStorage.getItem('donors')) {
  const dummyDonors = [
    { id: 1, name: "Rahul Sharma", phone: "9876543210", blood: "O+", location: "T-Nagar" },
    { id: 2, name: "Priya Singh", phone: "9123456780", blood: "A+", location: "Velachery" },
    { id: 3, name: "Arvind Kumar", phone: "9988776655", blood: "B+", location: "Adyar" },
    { id: 4, name: "Sneha Reddy", phone: "9876501234", blood: "AB+", location: "T-Nagar" }
  ];
  localStorage.setItem('donors', JSON.stringify(dummyDonors));
}

// Current User State
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

// DOM Elements
const wrapperLogin = document.getElementById('view-login');
const wrapperMain = document.getElementById('main-app');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  if (currentUser && currentUser.isLoggedIn) {
    showMainApp();
  } else {
    wrapperLogin.classList.add('active');
    wrapperLogin.style.display = 'flex';
  }
});

// --- Toast System ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'danger') icon = 'fa-triangle-exclamation';
  if (type === 'emergency') icon = 'fa-truck-medical';

  toast.innerHTML = `<i class="fa-solid ${icon}"></i><div class="toast-body">${message}</div>`;
  container.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    toast.style.animation = 'fade-out 0.3s forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function clearSmsFeed(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '<div class="sms-placeholder">No SMS activity yet</div>';
}

function addSmsToFeed(containerId, message, direction = 'incoming') {
  const container = document.getElementById(containerId);
  if (!container) return;
  const placeholder = container.querySelector('.sms-placeholder');
  if (placeholder) placeholder.remove();
  const bubble = document.createElement('div');
  bubble.className = `sms-message ${direction}`;
  bubble.innerHTML = `<p>${message}</p>`;
  container.appendChild(bubble);
  container.scrollTop = container.scrollHeight;
}

function showLoginSms(message) {
  addSmsToFeed('sms-login-feed', message, 'incoming');
}

function showMainSms(message) {
  addSmsToFeed('sms-feed', message, 'outgoing');
}

// --- Login Flow (Mock OTP) ---
const OTP_LENGTH = 4;

const AuthService = {
  generatedOTP: '',
  currentPhone: '',

  requestOtp(phone) {
    // Replace this mock implementation with Firebase / Twilio integration later.
    this.currentPhone = phone;
    this.generatedOTP = generateOtp(OTP_LENGTH);
    return this.generatedOTP;
  },

  verifyOtp(enteredOtp) {
    return enteredOtp === this.generatedOTP;
  },

  reset() {
    this.generatedOTP = '';
    this.currentPhone = '';
  }
};

function generateOtp(digits = 4) {
  const min = 10 ** (digits - 1);
  return Math.floor(min + Math.random() * 9 * min).toString();
}

function showMockOtpDelivery(phone, otp) {
  showLoginSms(`Sending OTP to +91 ${phone}...`);
  setTimeout(() => {
    showLoginSms(`OTP received: <strong>${otp}</strong>`);
    showToast(`Demo OTP for +91 ${phone}: ${otp}`, 'info');
  }, 500);
}

function resetLoginFlow() {
  loginStep2.style.display = 'none';
  loginStep1.style.display = 'block';
  loginPhoneField.value = '';
  loginOtpField.value = '';
  clearSmsFeed('sms-login-feed');
  AuthService.reset();
}

const loginPhoneField = document.getElementById('login-phone');
const loginOtpField = document.getElementById('login-otp');
const loginStep1 = document.getElementById('login-step-1');
const loginStep2 = document.getElementById('login-step-2');

function startPhoneLogin(phone) {
  clearSmsFeed('sms-login-feed');
  const otp = AuthService.requestOtp(phone);
  document.getElementById('display-phone').innerText = `+91 ${phone}`;
  loginStep1.style.display = 'none';
  loginStep2.style.display = 'block';
  showMockOtpDelivery(phone, otp);
}

document.getElementById('btn-get-otp').addEventListener('click', () => {
  const phone = loginPhoneField.value.trim();
  if (phone.length === 10 && /^[0-9]{10}$/.test(phone)) {
    startPhoneLogin(phone);
  } else {
    showToast('Please enter a valid 10-digit mobile number.', 'danger');
  }
});

document.getElementById('btn-back-phone').addEventListener('click', () => {
  resetLoginFlow();
});

document.getElementById('btn-verify-otp').addEventListener('click', () => {
  const enteredOTP = loginOtpField.value.trim();
  if (!enteredOTP) {
    showToast('Enter the 4-digit OTP.', 'danger');
    return;
  }

  if (AuthService.verifyOtp(enteredOTP)) {
    showToast('Login successful!', 'success');
    currentUser = { phone: loginPhoneField.value.trim(), isLoggedIn: true };
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    setTimeout(showMainApp, 500);
  } else {
    showToast('Invalid OTP. Please try again.', 'danger');
  }
});

document.getElementById('btn-logout').addEventListener('click', () => {
  localStorage.removeItem('currentUser');
  currentUser = null;
  wrapperMain.style.display = 'none';
  loginStep2.style.display = 'none';
  loginStep1.style.display = 'block';
  loginPhoneField.value = "";
  wrapperLogin.classList.add('active');
  wrapperLogin.style.display = 'flex';
  showToast("Logged out successfully.", "info");
});

// --- SPA Navigation & Rendering ---
function showMainApp() {
  wrapperLogin.classList.remove('active');
  wrapperLogin.style.display = 'none';
  wrapperMain.style.display = 'flex';
  loadProfile();
  loadFindDonors(); // pre-load
}

// Bottom Nav handling
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.main-view');

navItems.forEach(item => {
  item.addEventListener('click', () => {
    // Nav UI
    navItems.forEach(nav => nav.classList.remove('active'));
    item.classList.add('active');
    
    // View Switch
    const targetId = item.getAttribute('data-target');
    views.forEach(view => {
      view.classList.remove('active');
    });
    document.getElementById(targetId).classList.add('active');
  });
});

// --- Donate Form Handler ---
document.getElementById('donor-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('donor-name').value;
  const blood = document.getElementById('donor-blood').value;
  const location = document.getElementById('donor-location').value;

  const newDonor = {
    id: Date.now(),
    name: name,
    phone: currentUser.phone,
    blood: blood,
    location: location
  };

  const donors = JSON.parse(localStorage.getItem('donors')) || [];
  donors.push(newDonor);
  localStorage.setItem('donors', JSON.stringify(donors));

  // Update Current User profile
  currentUser.name = name;
  currentUser.blood = blood;
  currentUser.location = location;
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  
  showToast("You are now registered as a Donor hero!", "success");
  showMainSms(`SMS sent: Blood donation completed successfully`);
  document.getElementById('donor-form').reset();
  loadProfile();
  loadFindDonors();
  
  // Switch to Home View automatically
  navItems[0].click(); // Simulate clicking home
});

// --- Find Blood Feature ---
const searchBlood = document.getElementById('search-blood');
const searchLocation = document.getElementById('search-location');
const resultsContainer = document.getElementById('search-results');

function loadFindDonors() {
  const donors = JSON.parse(localStorage.getItem('donors')) || [];
  const bGroup = searchBlood.value;
  const loc = searchLocation.value.toLowerCase();

  const filtered = donors.filter(d => {
    const matchBlood = bGroup === 'Any' || d.blood === bGroup;
    const matchLoc = d.location.toLowerCase().includes(loc);
    // Don't show current user in search results ideally, but keeping it simple
    return matchBlood && matchLoc;
  });

  resultsContainer.innerHTML = '';
  if (filtered.length === 0) {
    resultsContainer.innerHTML = `<p class="text-center mt-4">No donors found matching criteria.</p>`;
    return;
  }

  filtered.forEach(donor => {
    const card = document.createElement('div');
    card.className = 'glass-card donor-card';
    card.innerHTML = `
      <div class="blood-badge">${donor.blood}</div>
      <div class="donor-info">
        <h4>${donor.name}</h4>
        <p><i class="fa-solid fa-location-dot"></i> ${donor.location}</p>
      </div>
      <div class="donor-action">
        <button class="call-btn" onclick="requestDonor('${donor.name}', '${donor.phone}')">
           <i class="fa-solid fa-phone"></i>
        </button>
      </div>
    `;
    resultsContainer.appendChild(card);
  });
}

searchBlood.addEventListener('change', loadFindDonors);
searchLocation.addEventListener('input', loadFindDonors);

// Global function for call button click
window.requestDonor = function(name, phone) {
  showToast(`Request sent to ${name}. They will be notified.`, 'success');
  showMainSms(`SMS sent to donor: Your blood is requested`);
  // In a real app, this would send an SMS/push notification
};

// --- Emergency Button ---
document.getElementById('btn-emergency').addEventListener('click', () => {
  // Check if we already have a location locally
  let loc = currentUser && currentUser.location ? currentUser.location : 'your location';
  showToast(`🚨 Emergency Alert! Notifying nearby donors around ${loc}...`, 'emergency');
});

// --- Profile Rendering ---
function loadProfile() {
  if (!currentUser) return;
  document.getElementById('profile-phone').innerText = `+91 ${currentUser.phone}`;
  
  if (currentUser.name) {
    document.getElementById('profile-name').innerText = currentUser.name;
    document.getElementById('profile-status').className = 'status-badge text-green';
    document.getElementById('profile-status').style.background = 'rgba(16, 185, 129, 0.2)';
    document.getElementById('profile-status').innerHTML = '<i class="fa-solid fa-check-circle"></i> Active Donor';
  } else {
    document.getElementById('profile-name').innerText = "User";
    document.getElementById('profile-status').className = 'status-badge text-secondary';
    document.getElementById('profile-status').innerText = 'Not a Donor Yet';
    document.getElementById('profile-status').style.background = 'rgba(255, 255, 255, 0.1)';
  }
}
