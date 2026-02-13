console.log('Auth.js loaded - FIXED VERSION');

initializeDefaultClinicStaff();

document.addEventListener('DOMContentLoaded', function() {
  console.log('Auth.js DOM loaded');
  
  // Setup event listeners
  const schoolYearSelect = document.getElementById('school-year');
  if (schoolYearSelect) {
    schoolYearSelect.addEventListener('change', toggleStrand);
  }
  
  // Student login tab
  const studentLoginTab = document.getElementById('student-login-tab');
  if (studentLoginTab) {
    studentLoginTab.addEventListener('click', function() {
      showForm('student', 'login');
    });
  }
  
  // Student signup tab
  const studentSignupTab = document.getElementById('student-signup-tab');
  if (studentSignupTab) {
    studentSignupTab.addEventListener('click', function() {
      showForm('student', 'signup');
    });
  }
  
  // Clinic login tab
  const clinicLoginTab = document.getElementById('clinic-login-tab');
  if (clinicLoginTab) {
    clinicLoginTab.addEventListener('click', function() {
      showForm('clinic', 'login');
    });
  }
  
  // Clinic signup tab
  const clinicSignupTab = document.getElementById('clinic-signup-tab');
  if (clinicSignupTab) {
    clinicSignupTab.addEventListener('click', function() {
      showForm('clinic', 'signup');
    });
  }
});

// Show appropriate form
function showForm(type, formType) {
  let container;
  if (type === 'student') {
    container = document.querySelector('.student-auth') || document.querySelector('.auth-section:first-child');
  } else if (type === 'clinic') {
    container = document.querySelector('.clinic-section') || document.querySelector('.auth-section:last-child');
  }
  
  if (!container) return;
  
  // Update tabs
  const tabs = container.querySelectorAll('.auth-tab');
  if (tabs && tabs.length) {
    tabs.forEach(tab => tab.classList.remove('active'));
    const tabId = `${type}-${formType}-tab`;
    const activeTab = document.getElementById(tabId);
    if (activeTab) activeTab.classList.add('active');
  }
  
  // Update forms
  const forms = container.querySelectorAll('.auth-form');
  if (forms && forms.length) {
    forms.forEach(form => form.classList.remove('active'));
    const formId = `${type}-${formType}-form`;
    const activeForm = document.getElementById(formId);
    if (activeForm) activeForm.classList.add('active');
  }
  
  // Clear messages
  clearMessages(container);
}

// Clear messages in container
function clearMessages(container) {
  if (!container) return;
  container.querySelectorAll('.error-msg, .info-msg').forEach(msg => {
    msg.style.display = 'none';
    msg.textContent = '';
  });
}

// Toggle strand field based on school year
window.toggleStrand = function() {
  const schoolYear = document.getElementById("school-year")?.value;
  const strandGroup = document.getElementById("strand-group");
  const strandSelect = document.getElementById("strand");
  
  if (!strandGroup || !strandSelect) return;
  
  if (schoolYear === "Senior High School") {
    strandGroup.style.display = "block";
    strandSelect.required = true;
  } else {
    strandGroup.style.display = "none";
    strandSelect.required = false;
    strandSelect.value = "";
  }
};

// Student Login
window.loginUser = function(event) {
  event.preventDefault();
  
  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value;
  const users = JSON.parse(localStorage.getItem("guardianAlertUsers") || "{}");
  const errorMsg = document.getElementById("login-error");

  console.log('Login attempt:', username);
  console.log('Users in localStorage:', Object.keys(users));

  if (!username || !password) {
    if (errorMsg) {
      errorMsg.innerText = "Please enter username and password.";
      errorMsg.style.display = "block";
    }
    return;
  }

  if (users[username] && users[username].password === password) {
    sessionStorage.setItem("currentUser", username);
    sessionStorage.setItem("userRole", "student");
    
    addActivity(username, 'Logged in to dashboard');
    
    console.log('Redirecting to dashboard.html');
    window.location.href = 'dashboard.html?user=' + encodeURIComponent(username);
  } else {
    if (errorMsg) {
      errorMsg.innerText = "Invalid username or password. Please try again.";
      errorMsg.style.display = "block";
    }
  }
};

// Clinic Staff Login
window.loginClinicStaff = function(event) {
  event.preventDefault();
  
  const username = document.getElementById("clinic-username")?.value.trim();
  const password = document.getElementById("clinic-password")?.value;
  const clinicStaff = JSON.parse(localStorage.getItem("clinicStaff") || "{}");
  const errorMsg = document.getElementById("clinic-error");

  console.log('Clinic login attempt:', username);
  console.log('Clinic staff in localStorage:', Object.keys(clinicStaff));

  if (!username || !password) {
    if (errorMsg) {
      errorMsg.innerText = "Please enter username and password.";
      errorMsg.style.display = "block";
    }
    return;
  }

  if (clinicStaff[username] && clinicStaff[username].password === password) {
    sessionStorage.setItem("currentClinicStaff", username);
    sessionStorage.setItem("userRole", "clinic");
    
    addClinicActivity(username, 'Logged in to clinic dashboard');
    
    console.log('Redirecting to clinic-dashboard.html');
    window.location.href = 'clinic-dashboard.html?user=' + encodeURIComponent(username);
  } else {
    if (errorMsg) {
      errorMsg.innerText = "Invalid clinic staff credentials. Please try again.";
      errorMsg.style.display = "block";
    }
  }
};

// Student Signup
window.signupUser = function(event) {
  event.preventDefault();
  
  const firstName = document.getElementById("new-firstname")?.value.trim();
  const middleName = document.getElementById("new-middlename")?.value.trim();
  const lastName = document.getElementById("new-lastname")?.value.trim();
  const lrn = document.getElementById("new-lrn")?.value.trim();
  const schoolYear = document.getElementById("school-year")?.value;
  const strand = document.getElementById("strand")?.value;
  const countryCode = document.getElementById("parent-country-code")?.value.trim();
  const parentPhoneLocal = document.getElementById("new-parentphone")?.value.trim().replace(/\D/g, '');
  const parentEmail = document.getElementById("new-parentemail")?.value.trim();
  const username = document.getElementById("new-username")?.value.trim();
  const password = document.getElementById("new-password")?.value;
  
  const msg = document.getElementById("signup-msg");
  const users = JSON.parse(localStorage.getItem("guardianAlertUsers") || "{}");

  // Validation
  if (!firstName || !lastName) {
    showMessage(msg, "First name and last name are required.", "error");
    return false;
  }

  if (!/^[0-9]{10,12}$/.test(lrn)) {
    showMessage(msg, "Please enter a valid LRN (10–12 digits).", "error");
    return false;
  }

  if (!schoolYear) {
    showMessage(msg, "Please select a school year.", "error");
    return false;
  }

  if (schoolYear === "Senior High School" && !strand) {
    showMessage(msg, "Please select a strand for Senior High School.", "error");
    return false;
  }

  if (users[username]) {
    showMessage(msg, "Username already exists. Please choose another.", "error");
    return false;
  }

  if (!parentPhoneLocal || parentPhoneLocal.length < 7 || parentPhoneLocal.length > 15) {
    showMessage(msg, "Please enter a valid phone number (7–15 digits).", "error");
    return false;
  }

  if (!isValidEmail(parentEmail)) {
    showMessage(msg, "Please enter a valid email address.", "error");
    return false;
  }

  if (!password || password.length < 6) {
    showMessage(msg, "Password must be at least 6 characters long.", "error");
    return false;
  }

  // Create user
  users[username] = {
    password,
    firstName,
    middleName: middleName || "",
    lastName,
    lrn,
    schoolYear,
    strand: schoolYear === "Senior High School" ? strand : "",
    parentGuardian: `${firstName}'s Parent`,
    parentPhone: countryCode + parentPhoneLocal,
    parentEmail,
    adviser: "Teacher Name",
    photo: "https://via.placeholder.com/100",
    createdAt: new Date().toISOString(),
    messageTemplate: "Hello, this is a notification from GuardianAlert. Your child needs your attention."
  };

  localStorage.setItem("guardianAlertUsers", JSON.stringify(users));
  
  initializeUserActivities(username);

  showMessage(msg, "Account created successfully! Redirecting to login...", "success");

  setTimeout(() => {
    const studentLoginTab = document.getElementById("student-login-tab");
    if (studentLoginTab) {
      studentLoginTab.click();
    }
    const form = document.getElementById("student-signup-form");
    if (form) form.reset();
  }, 2000);

  return false;
};

// Clinic Staff Signup
window.signupClinicStaff = function(event) {
  event.preventDefault();
  
  const firstName = document.getElementById("clinic-firstname")?.value.trim();
  const lastName = document.getElementById("clinic-lastname")?.value.trim();
  const position = document.getElementById("clinic-position")?.value;
  const username = document.getElementById("clinic-staff-username")?.value.trim();
  const password = document.getElementById("clinic-staff-password")?.value;
  
  const msg = document.getElementById("clinic-signup-msg");
  const clinicStaff = JSON.parse(localStorage.getItem("clinicStaff") || "{}");

  if (!firstName || !lastName) {
    showMessage(msg, "First name and last name are required.", "error");
    return false;
  }

  if (!position) {
    showMessage(msg, "Please select a position.", "error");
    return false;
  }

  if (!username) {
    showMessage(msg, "Please choose a username.", "error");
    return false;
  }

  if (!password || password.length < 6) {
    showMessage(msg, "Password must be at least 6 characters long.", "error");
    return false;
  }

  if (clinicStaff[username]) {
    showMessage(msg, "Staff username already exists. Please choose another.", "error");
    return false;
  }

  clinicStaff[username] = {
    password,
    name: `${firstName} ${lastName}`,
    firstName,
    lastName,
    position,
    staffId: `CLINIC-${Date.now().toString().slice(-6)}`,
    email: `${username}@school.edu.ph`,
    phone: '+631234567890',
    photo: "https://via.placeholder.com/100",
    createdAt: new Date().toISOString(),
    isActive: true
  };

  localStorage.setItem("clinicStaff", JSON.stringify(clinicStaff));
  
  initializeClinicActivities(username);

  showMessage(msg, "Clinic staff account created successfully! Redirecting to login...", "success");

  setTimeout(() => {
    const clinicLoginTab = document.getElementById("clinic-login-tab");
    if (clinicLoginTab) {
      clinicLoginTab.click();
    }
    const form = document.getElementById("clinic-signup-form");
    if (form) form.reset();
  }, 2000);

  return false;
};

// Show message helper
function showMessage(element, text, type) {
  if (element) {
    element.innerText = text;
    element.className = type === "error" ? "error-msg" : "info-msg";
    element.style.display = "block";
    
    setTimeout(() => {
      element.style.display = "none";
    }, 5000);
  }
}

// Email validation
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Initialize user activities
function initializeUserActivities(username) {
  const activities = JSON.parse(localStorage.getItem("userActivities") || "{}");
  activities[username] = [
    {
      type: 'account_created',
      message: 'Student account created successfully',
      timestamp: new Date().toISOString()
    }
  ];
  localStorage.setItem("userActivities", JSON.stringify(activities));
}

// Initialize clinic activities
function initializeClinicActivities(staffId) {
  const activities = JSON.parse(localStorage.getItem("clinicActivities") || "{}");
  activities[staffId] = [
    {
      type: 'account_created',
      message: 'Clinic staff account created successfully',
      timestamp: new Date().toISOString()
    }
  ];
  localStorage.setItem("clinicActivities", JSON.stringify(activities));
}

// Initialize default clinic staff
function initializeDefaultClinicStaff() {
  const clinicStaff = JSON.parse(localStorage.getItem("clinicStaff") || "{}");
  
  if (Object.keys(clinicStaff).length === 0) {
    clinicStaff['clinic1'] = {
      password: 'clinic123',
      name: 'Dr. Maria Santos',
      firstName: 'Maria',
      lastName: 'Santos',
      position: 'School Physician',
      staffId: 'CLIN001',
      email: 'clinic@school.edu.ph',
      phone: '+631234567890',
      photo: "https://via.placeholder.com/100",
      createdAt: new Date().toISOString(),
      isActive: true
    };
    
    clinicStaff['nurse1'] = {
      password: 'nurse123',
      name: 'Nurse Juan Dela Cruz',
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      position: 'School Nurse',
      staffId: 'NURS001',
      email: 'nurse@school.edu.ph',
      phone: '+639876543210',
      photo: "https://via.placeholder.com/100",
      createdAt: new Date().toISOString(),
      isActive: true
    };
    
    localStorage.setItem("clinicStaff", JSON.stringify(clinicStaff));
    
    initializeClinicActivities('clinic1');
    initializeClinicActivities('nurse1');
    
    console.log('Default clinic staff created:', Object.keys(clinicStaff));
  }
}

// Add activity for student
function addActivity(username, message, type = 'user_action') {
  if (!username) return;
  
  const activities = JSON.parse(localStorage.getItem("userActivities") || "{}");
  if (!activities[username]) {
    activities[username] = [];
  }
  
  activities[username].unshift({
    type: type,
    message: message,
    timestamp: new Date().toISOString()
  });
  
  activities[username] = activities[username].slice(0, 50);
  localStorage.setItem("userActivities", JSON.stringify(activities));
}

// Add activity for clinic staff
function addClinicActivity(staffId, message, type = 'clinic_action') {
  if (!staffId) return;
  
  const activities = JSON.parse(localStorage.getItem("clinicActivities") || "{}");
  if (!activities[staffId]) {
    activities[staffId] = [];
  }
  
  activities[staffId].unshift({
    type: type,
    message: message,
    timestamp: new Date().toISOString()
  });
  
  activities[staffId] = activities[staffId].slice(0, 50);
  localStorage.setItem("clinicActivities", JSON.stringify(activities));
}

// Make functions globally available
window.toggleStrand = toggleStrand;
window.loginUser = loginUser;
window.signupUser = signupUser;
window.loginClinicStaff = loginClinicStaff;
window.signupClinicStaff = signupClinicStaff;