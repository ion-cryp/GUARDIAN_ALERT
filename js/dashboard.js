// dashboard.js - FIXED VERSION - REMOVED DUPLICATE LISTENERS
console.log('Dashboard.js loaded - FIXED VERSION');

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  console.log('Dashboard.js DOM loaded');
  initializeDashboard();
});

function initializeDashboard() {
  const username = getQueryParam('user');
  console.log('Dashboard loaded for user:', username);
  
  if (!username) {
    console.log('No username found, redirecting to index.html');
    window.location.href = 'index.html';
    return;
  }

  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user) {
    console.log('User not found in localStorage:', username);
    console.log('Available users:', Object.keys(users));
    window.location.href = 'index.html';
    return;
  }

  sessionStorage.setItem('currentUser', username);
  sessionStorage.setItem('userRole', 'student');

  updateUserProfile(user, username);
  generateQR('sms');
  loadUserStats(username);
  loadRecentActivities(username);
  setupDarkMode();
  setupEventListeners();
  updateDateTime();
  addNotificationStyles();
}

function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

function updateUserProfile(user, username) {
  const fullName = `${user.firstName || ''} ${user.middleName || ''} ${user.lastName || ''}`.trim() || 'User Name';
  
  const displayName = document.getElementById('display-name');
  if (displayName) displayName.textContent = fullName;
  
  const welcomeName = document.getElementById('welcome-name');
  if (welcomeName) welcomeName.textContent = user.firstName || 'Student';
  
  const userRole = document.getElementById('user-role');
  if (userRole) userRole.textContent = 'Student';
  
  const infoFullname = document.getElementById('info-fullname');
  if (infoFullname) infoFullname.textContent = fullName;
  
  const infoLrn = document.getElementById('info-lrn');
  if (infoLrn) infoLrn.textContent = user.lrn || 'Not set';
  
  const infoStrand = document.getElementById('info-strand');
  if (infoStrand) infoStrand.textContent = user.strand || user.schoolYear || 'Not set';
  
  const infoYear = document.getElementById('info-year');
  if (infoYear) infoYear.textContent = user.schoolYear || 'Not set';
  
  const infoAdviser = document.getElementById('info-adviser');
  if (infoAdviser) infoAdviser.textContent = user.adviser || 'Not set';
  
  const parentName = document.getElementById('parent-name');
  if (parentName) parentName.textContent = user.parentGuardian || 'Not set';
  
  const parentPhone = document.getElementById('parent-phone');
  if (parentPhone) parentPhone.textContent = user.parentPhone || 'Not set';
  
  const parentEmail = document.getElementById('parent-email');
  if (parentEmail) parentEmail.textContent = user.parentEmail || 'Not set';
  
  const activities = JSON.parse(localStorage.getItem('userActivities') || '{}');
  const userActivities = activities[username] || [];
  const lastContact = userActivities.find(act => 
    act.message.includes('sent') || act.message.includes('contact')
  );
  
  const lastContactEl = document.getElementById('last-contact');
  if (lastContactEl) {
    if (lastContact) {
      const time = new Date(lastContact.timestamp);
      lastContactEl.textContent = time.toLocaleDateString() + ' ' + 
        time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    } else {
      lastContactEl.textContent = 'Never';
    }
  }
}

function loadUserStats(username) {
  const activities = JSON.parse(localStorage.getItem('userActivities') || '{}');
  const userActivities = activities[username] || [];
  
  const qrCount = userActivities.filter(act => 
    act.message.includes('QR') || act.message.includes('generated')
  ).length;
  
  const alertCount = userActivities.filter(act => 
    act.message.includes('sent') && 
    (act.message.includes('SMS') || act.message.includes('message') || act.message.includes('alert'))
  ).length;
  
  const lastLogin = userActivities.find(act => act.message.includes('Logged in'));
  
  const qrCountEl = document.getElementById('qr-count');
  if (qrCountEl) qrCountEl.textContent = qrCount;
  
  const alertCountEl = document.getElementById('alert-count');
  if (alertCountEl) alertCountEl.textContent = alertCount;
  
  const lastLoginEl = document.getElementById('last-login');
  if (lastLoginEl) {
    if (lastLogin) {
      const time = new Date(lastLogin.timestamp);
      const now = new Date();
      const diffHours = Math.floor((now - time) / (1000 * 60 * 60));
      
      if (diffHours < 1) {
        lastLoginEl.textContent = 'Just now';
      } else if (diffHours < 24) {
        lastLoginEl.textContent = `${diffHours} hours ago`;
      } else if (time.toDateString() === now.toDateString()) {
        lastLoginEl.textContent = 'Today';
      } else {
        lastLoginEl.textContent = time.toLocaleDateString();
      }
    } else {
      lastLoginEl.textContent = 'Today';
    }
  }
}

function loadRecentActivities(username) {
  const activities = JSON.parse(localStorage.getItem('userActivities') || '{}');
  const userActivities = activities[username] || [];
  const activityList = document.getElementById('activity-list');
  
  if (!activityList) return;
  
  activityList.innerHTML = '';
  
  if (userActivities.length === 0) {
    activityList.innerHTML = `
      <div class="activity-item">
        <i class="fas fa-info-circle"></i>
        <div>
          <span>No activities yet</span>
          <div>Start using the dashboard to see activities</div>
        </div>
      </div>
    `;
    return;
  }
  
  userActivities.slice(0, 10).forEach(activity => {
    const time = new Date(activity.timestamp);
    const timeString = time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    const activityItem = document.createElement('div');
    activityItem.className = 'activity-item';
    activityItem.innerHTML = `
      <i class="fas fa-${getActivityIcon(activity.type)}"></i>
      <div>
        <span>${activity.message}</span>
        <div>${timeString}</div>
      </div>
    `;
    
    activityList.appendChild(activityItem);
  });
}

function getActivityIcon(type) {
  switch(type) {
    case 'user_action': return 'user-check';
    case 'message_sent': return 'paper-plane';
    case 'qr_generated': return 'qrcode';
    case 'profile_updated': return 'user-edit';
    default: return 'history';
  }
}

function setupEventListeners() {
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  
  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      sidebar.classList.toggle('active');
    });
    
    document.addEventListener('click', function(event) {
      if (window.innerWidth <= 768 && 
          sidebar && 
          !sidebar.contains(event.target) && 
          menuToggle && 
          !menuToggle.contains(event.target)) {
        sidebar.classList.remove('active');
      }
    });
  }
  
  const searchBar = document.getElementById('search-bar');
  if (searchBar) {
    searchBar.addEventListener('input', function() {
      const query = this.value.toLowerCase().trim();
      if (query.length < 2) {
        const searchResults = document.getElementById('search-results');
        if (searchResults) searchResults.style.display = 'none';
        return;
      }
      performSearch(query);
    });
  }
  
  const darkModeToggle = document.getElementById('dark-mode-toggle');
  if (darkModeToggle) {
    darkModeToggle.addEventListener('change', function(e) {
      e.preventDefault();
      toggleDarkMode(this.checked);
    });
  }
  
  const clinicAlertType = document.getElementById('clinic-alert-type');
  if (clinicAlertType) {
    clinicAlertType.addEventListener('change', function() {
      const clinicMessage = document.getElementById('clinic-message');
      if (!clinicMessage) return;
      
      const templates = {
        'injury': 'I have sustained an injury at school.',
        'illness': 'I am feeling unwell and need medical attention.',
        'fever': 'I have a fever and need to see the clinic staff.',
        'emergency': 'EMERGENCY: I need immediate medical attention.'
      };
      
      if (this.value in templates && clinicMessage.value === '') {
        clinicMessage.value = templates[this.value];
      }
    });
  }
}

function performSearch(query) {
  const searchResults = document.getElementById('search-results');
  if (!searchResults) return;
  
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const results = [];
  
  Object.entries(users).forEach(([username, user]) => {
    const fullName = `${user.firstName || ''} ${user.middleName || ''} ${user.lastName || ''}`.toLowerCase();
    const lrn = user.lrn || '';
    if (fullName.includes(query) || lrn.includes(query)) {
      results.push({ username, user });
    }
  });
  
  if (results.length === 0) {
    searchResults.innerHTML = '<div class="result-item" style="padding: 12px; text-align: center;">No users found</div>';
    searchResults.style.display = 'block';
    return;
  }
  
  searchResults.innerHTML = '';
  
  results.slice(0, 5).forEach(({ username, user }) => {
    const fullName = `${user.firstName || ''} ${user.middleName || ''} ${user.lastName || ''}`.trim();
    const resultItem = document.createElement('div');
    resultItem.className = 'result-item';
    resultItem.style.cssText = 'display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; border-bottom: 1px solid var(--gray-light);';
    resultItem.innerHTML = `
      <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold;">
        ${fullName.charAt(0) || 'U'}
      </div>
      <div style="flex: 1;">
        <strong>${fullName}</strong>
        <div style="font-size: 0.8rem; color: var(--gray);">${user.schoolYear || ''}</div>
      </div>
    `;
    
    resultItem.addEventListener('click', function() {
      window.location.href = `dashboard.html?user=${encodeURIComponent(username)}`;
    });
    
    searchResults.appendChild(resultItem);
  });
  
  searchResults.style.display = 'block';
  
  document.addEventListener('click', function(event) {
    if (searchResults && !searchResults.contains(event.target) && event.target.id !== 'search-bar') {
      searchResults.style.display = 'none';
    }
  }, { once: true });
}

function addNotificationStyles() {
  if (document.getElementById('notification-styles')) return;
  
  const style = document.createElement('style');
  style.id = 'notification-styles';
  style.textContent = `
    .notification {
      position: fixed;
      top: 80px;
      right: 20px;
      background: white;
      padding: 15px 20px;
      border-radius: 12px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
      display: flex;
      align-items: center;
      gap: 10px;
      z-index: 9999;
      animation: slideIn 0.3s ease;
      max-width: 300px;
    }
    .dark-mode .notification {
      background: #1e293b;
    }
    .notification.success {
      border-left: 4px solid #10b981;
    }
    .notification.info {
      border-left: 4px solid #4f46e5;
    }
    .notification.warning {
      border-left: 4px solid #f59e0b;
    }
    .notification i {
      font-size: 1.2rem;
    }
    .notification.success i {
      color: #10b981;
    }
    .notification.info i {
      color: #4f46e5;
    }
    .notification.warning i {
      color: #f59e0b;
    }
    .close-notification {
      background: none;
      border: none;
      color: #64748b;
      cursor: pointer;
      margin-left: auto;
      padding: 0;
      font-size: 0.9rem;
    }
    .close-notification:hover {
      color: #1e293b;
    }
    .dark-mode .close-notification:hover {
      color: #f8fafc;
    }
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
}

function showNotification(message, type = 'info', duration = 3000) {
  const existingNotifications = document.querySelectorAll('.notification');
  existingNotifications.forEach(notification => notification.remove());
  
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
    <span>${message}</span>
    <button class="close-notification" onclick="this.parentElement.remove()">
      <i class="fas fa-times"></i>
    </button>
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, duration);
}

window.generateQR = function(type = 'sms', silent = false) {
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user) return;
  
  const fullName = `${user.firstName || ''} ${user.middleName || ''} ${user.lastName || ''}`.trim();
  const parentNumber = user.parentPhone?.replace(/\D/g, '') || '';
  const parentEmail = user.parentEmail || '';
  
  const defaultMessage = `URGENT: ${fullName} needs assistance at school. Please contact immediately.`;
  
  let uri = '';
  
  switch(type) {
    case 'sms':
      uri = `sms:${parentNumber}?body=${encodeURIComponent(defaultMessage)}`;
      break;
    case 'call':
      uri = `tel:${parentNumber}`;
      break;
    case 'email':
      const subject = encodeURIComponent(`Emergency Alert - ${fullName}`);
      const body = encodeURIComponent(defaultMessage);
      uri = `mailto:${parentEmail}?subject=${subject}&body=${body}`;
      break;
    case 'whatsapp':
      uri = `https://wa.me/${parentNumber.replace('+', '')}?text=${encodeURIComponent(defaultMessage)}`;
      break;
    default:
      return;
  }
  
  if (typeof QRCode === 'undefined') {
    console.error('QR Code library not loaded');
    if (!silent) showNotification('QR Code library not loaded', 'warning');
    return;
  }
  
  QRCode.toDataURL(uri, { 
    width: 180,
    margin: 2,
    color: {
      dark: document.body.classList.contains('dark-mode') ? '#ffffff' : '#000000',
      light: document.body.classList.contains('dark-mode') ? '#1e293b' : '#ffffff'
    }
  }, function(err, url) {
    if (err) {
      console.error('QR generation error:', err);
      if (!silent) showNotification('Failed to generate QR code', 'warning');
      return;
    }
    const qrImage = document.getElementById('qrcode');
    if (qrImage) {
      qrImage.src = url;
      if (!silent) showNotification('QR code generated successfully', 'success');
    }
  });
    if (!silent) {
    addActivity(username, 'Generated emergency QR code', 'qr_generated');
  }
};
window.openSettings = function(type) {
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user) return;
  
  switch(type) {
    case 'name':
      const firstName = prompt("Enter First Name:", user.firstName || '');
      if (firstName === null) return;
      const middleName = prompt("Enter Middle Name:", user.middleName || '');
      const lastName = prompt("Enter Last Name:", user.lastName || '');
      if (lastName === null) return;
      
      user.firstName = firstName.trim() || user.firstName;
      user.middleName = middleName?.trim() || user.middleName;
      user.lastName = lastName.trim() || user.lastName;
      break;
      
    case 'lrn':
      const lrn = prompt("Enter LRN (10-12 digits):", user.lrn || '');
      if (lrn === null) return;
      if (lrn && /^[0-9]{10,12}$/.test(lrn.trim())) {
        user.lrn = lrn.trim();
      } else {
        showNotification('Please enter a valid LRN (10-12 digits)', 'warning');
        return;
      }
      break;
      
    case 'strand':
      const strand = prompt("Enter Strand/Section:", user.strand || user.schoolYear || '');
      if (strand === null) return;
      user.strand = strand.trim();
      break;
      
    case 'parent':
      const parentName = prompt("Parent/Guardian Name:", user.parentGuardian || '');
      if (parentName === null) return;
      const parentPhone = prompt("Parent Phone Number:", user.parentPhone || '');
      if (parentPhone === null) return;
      const parentEmail = prompt("Parent Email:", user.parentEmail || '');
      
      user.parentGuardian = parentName.trim() || user.parentGuardian;
      user.parentPhone = parentPhone.trim() || user.parentPhone;
      user.parentEmail = parentEmail?.trim() || user.parentEmail;
      break;
      
    case 'photo':
      const fileInput = document.getElementById('file-input');
      if (!fileInput) {
        const input = document.createElement('input');
        input.type = 'file';
        input.id = 'file-input';
        input.accept = 'image/*';
        input.style.display = 'none';
        document.body.appendChild(input);
      }
      
      document.getElementById('file-input').onchange = function(e) {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = function(event) {
            user.photo = event.target.result;
            users[username] = user;
            localStorage.setItem('guardianAlertUsers', JSON.stringify(users));
            addActivity(username, 'Updated profile photo', 'profile_updated');
            showNotification('Profile photo updated successfully', 'success');
          };
          reader.readAsDataURL(file);
        } else {
          showNotification('Please select a valid image file', 'warning');
        }
      };
      document.getElementById('file-input').click();
      return;
      
    default:
      return;
  }
  
  users[username] = user;
  localStorage.setItem('guardianAlertUsers', JSON.stringify(users));
  
  addActivity(username, `Updated ${type} settings`, 'profile_updated');
  showNotification('Settings updated successfully', 'success');
  
  setTimeout(() => {
    window.location.reload();
  }, 1000);
};

function setupDarkMode() {
  const darkMode = localStorage.getItem('darkMode') === 'true';
  const toggle = document.getElementById('dark-mode-toggle');
  
  if (toggle) {
    toggle.checked = darkMode;
    toggleDarkMode(darkMode, true);
  }
}

  function toggleDarkMode(enable, skipQR = false) {
  if (enable) {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
  
  localStorage.setItem('darkMode', enable);
  
  if (!skipQR && window.location.pathname.includes('dashboard')) {
    const currentType = document.getElementById('alert-type')?.value || 'sms';
    generateQR(currentType, true);
  }
}

window.downloadQR = function() {
  const qrImage = document.getElementById('qrcode');
  if (!qrImage || qrImage.src.includes('placeholder')) {
    showNotification('Please generate a QR code first', 'warning');
    return;
  }
  
  const link = document.createElement('a');
  link.download = 'guardianalert-qrcode.png';
  link.href = qrImage.src;
  link.click();
  
  const username = getQueryParam('user');
  addActivity(username, 'Downloaded QR code', 'qr_generated');
  showNotification('QR code downloaded successfully', 'success');
};

window.testContact = function(type) {
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user || !user.parentPhone) {
    showNotification('No parent contact information available', 'warning');
    return;
  }
  
  if (type === 'call') {
    window.open(`tel:${user.parentPhone}`, '_blank');
    addActivity(username, 'Tested phone call to parent', 'message_sent');
    showNotification('Initiating test call...', 'info');
  } else if (type === 'sms') {
    const message = encodeURIComponent('Test message from GuardianAlert. This is a test of the emergency alert system.');
    window.open(`sms:${user.parentPhone}?body=${message}`, '_blank');
    addActivity(username, 'Tested SMS to parent', 'message_sent');
    showNotification('Opening SMS app for test message...', 'info');
  }
};

window.sendToClinic = function() {
  const alertType = document.getElementById('clinic-alert-type')?.value;
  const message = document.getElementById('clinic-message')?.value;
  
  if (!alertType) {
    showNotification('Please select an alert type', 'warning');
    return;
  }
  
  if (!message?.trim()) {
    showNotification('Please enter a message for the clinic', 'warning');
    return;
  }
  
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  if (!user) return;
  
  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  
  const clinicAlerts = JSON.parse(localStorage.getItem('clinicAlerts') || '[]');
  clinicAlerts.unshift({
    studentId: username,
    studentName: fullName,
    alertType: alertType,
    message: message,
    timestamp: new Date().toISOString(),
    status: 'pending'
  });
  
  localStorage.setItem('clinicAlerts', JSON.stringify(clinicAlerts.slice(0, 50)));
  
  addActivity(username, `Sent clinic alert: ${alertType}`, 'message_sent');
  showNotification('Clinic has been notified!', 'success');
  
  const clinicAlertType = document.getElementById('clinic-alert-type');
  const clinicMessage = document.getElementById('clinic-message');
  if (clinicAlertType) clinicAlertType.value = '';
  if (clinicMessage) clinicMessage.value = '';
};

window.viewActivityHistory = function() {
  const username = getQueryParam('user');
  const activities = JSON.parse(localStorage.getItem('userActivities') || '{}');
  const userActivities = activities[username] || [];
  const activityList = document.getElementById('full-activity-list');
  
  if (!activityList) return;
  
  activityList.innerHTML = '';
  
  if (userActivities.length === 0) {
    activityList.innerHTML = `
      <div class="activity-item">
        <i class="fas fa-info-circle"></i>
        <div>
          <span>No activities yet</span>
          <div>Start using the dashboard to see activities</div>
        </div>
      </div>
    `;
  } else {
    userActivities.forEach(activity => {
      const time = new Date(activity.timestamp);
      const timeString = time.toLocaleDateString() + ' ' + 
                        time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      
      const activityItem = document.createElement('div');
      activityItem.className = 'activity-item';
      activityItem.innerHTML = `
        <i class="fas fa-${getActivityIcon(activity.type)}"></i>
        <div>
          <span>${activity.message}</span>
          <div>${timeString}</div>
        </div>
      `;
      
      activityList.appendChild(activityItem);
    });
  }
  
  const modal = document.getElementById('activity-modal');
  if (modal) {
    modal.classList.add('active');
  }
};

window.closeActivityModal = function() {
  const modal = document.getElementById('activity-modal');
  if (modal) {
    modal.classList.remove('active');
  }
};

window.sendMessageNow = function() {
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user) return;
  
  const alertType = document.getElementById('alert-type')?.value || 'sms';
  const defaultMessage = `URGENT: ${user.firstName || ''} ${user.lastName || ''} needs assistance at school. Please contact immediately.`;
  
  let action = '';
  
  switch(alertType) {
    case 'sms':
      if (user.parentPhone) {
        window.open(`sms:${user.parentPhone}?body=${encodeURIComponent(defaultMessage)}`, '_blank');
        action = 'sent emergency SMS';
      }
      break;
    case 'call':
      if (user.parentPhone) {
        window.open(`tel:${user.parentPhone}`, '_blank');
        action = 'initiated emergency call';
      }
      break;
    case 'email':
      if (user.parentEmail) {
        window.open(`mailto:${user.parentEmail}?subject=${encodeURIComponent(`Emergency Alert - ${user.firstName || ''} ${user.lastName || ''}`)}&body=${encodeURIComponent(defaultMessage)}`, '_blank');
        action = 'sent emergency email';
      }
      break;
    case 'whatsapp':
      if (user.parentPhone) {
        window.open(`https://wa.me/${user.parentPhone.replace('+', '')}?text=${encodeURIComponent(defaultMessage)}`, '_blank');
        action = 'sent emergency WhatsApp message';
      }
      break;
  }
  
  if (action) {
    addActivity(username, `Manually ${action} to parent`, 'message_sent');
    showNotification('Emergency message initiated!', 'success');
  } else {
    showNotification('Unable to send message. Check contact information.', 'warning');
  }
};

window.logout = function() {
  const username = getQueryParam('user');
  if (username) {
    addActivity(username, 'Logged out from dashboard');
  }
  
  sessionStorage.removeItem('currentUser');
  sessionStorage.removeItem('userRole');
  window.location.href = 'index.html';
};

window.saveMessageTemplate = function() {
  const username = getQueryParam('user');
  const users = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const user = users[username];
  
  if (!user) return;
  
  const message = prompt("Enter your custom emergency message template:", 
    user.messageTemplate || "Hello, this is a notification from GuardianAlert. Your child needs your attention.");
  
  if (message) {
    user.messageTemplate = message.trim();
    users[username] = user;
    localStorage.setItem('guardianAlertUsers', JSON.stringify(users));
    addActivity(username, 'Saved custom message template', 'profile_updated');
    showNotification('Message template saved successfully!', 'success');
  }
};

function addActivity(username, message, type = 'user_action') {
  if (!username) return;
  
  const activities = JSON.parse(localStorage.getItem('userActivities') || '{}');
  if (!activities[username]) {
    activities[username] = [];
  }
  
  activities[username].unshift({
    type: type,
    message: message,
    timestamp: new Date().toISOString()
  });
  
  activities[username] = activities[username].slice(0, 50);
  localStorage.setItem('userActivities', JSON.stringify(activities));
  
  loadRecentActivities(username);
  loadUserStats(username);
}

function updateDateTime() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric' 
  });
  
  const timeElement = document.getElementById('current-time');
  const dateElement = document.getElementById('current-date');
  
  if (timeElement) timeElement.textContent = time;
  if (dateElement) dateElement.textContent = date;
}

setInterval(updateDateTime, 60000);
updateDateTime();

// Make functions globally available
window.generateQR = generateQR;
window.openSettings = openSettings;
window.downloadQR = downloadQR;
window.testContact = testContact;
window.sendToClinic = sendToClinic;
window.viewActivityHistory = viewActivityHistory;
window.closeActivityModal = closeActivityModal;
window.sendMessageNow = sendMessageNow;
window.saveMessageTemplate = saveMessageTemplate;
window.logout = logout;
window.toggleDarkMode = toggleDarkMode;