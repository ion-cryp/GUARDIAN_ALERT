// clinic-dashboard.js - FIXED VERSION - REMOVED DUPLICATE LISTENERS
console.log('Clinic Dashboard.js loaded - FIXED VERSION');

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  console.log('Clinic Dashboard.js DOM loaded');
  initializeClinicDashboard();
  setInterval(updateDateTime, 60000);
});

function initializeClinicDashboard() {
  const staffId = getQueryParam('user');
  const userRole = sessionStorage.getItem('userRole');
  const currentClinicStaff = sessionStorage.getItem('currentClinicStaff');
  
  console.log('Clinic Dashboard - staffId:', staffId);
  console.log('Clinic Dashboard - currentClinicStaff:', currentClinicStaff);
  console.log('Clinic Dashboard - userRole:', userRole);
  
  if (!staffId) {
    console.log('No staff ID found, redirecting to index.html');
    window.location.href = 'index.html';
    return;
  }

  const clinicStaff = JSON.parse(localStorage.getItem('clinicStaff') || '{}');
  const staff = clinicStaff[staffId];
  
  if (!staff) {
    console.log('Staff not found in localStorage:', staffId);
    console.log('Available clinic staff:', Object.keys(clinicStaff));
    window.location.href = 'index.html';
    return;
  }

  sessionStorage.setItem('currentClinicStaff', staffId);
  sessionStorage.setItem('userRole', 'clinic');

  loadClinicData();
  loadStudentDropdown();
  loadClinicStats();
  setupDarkMode();
  setupMenuToggle();
  updateDateTime();
  setupEventListeners();
  
  resetCommunicationToggle();
  
  addClinicActivity(staffId, 'Logged in to clinic dashboard');
}

function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

function loadClinicData() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const today = new Date().toDateString();
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const clinicActivities = JSON.parse(localStorage.getItem('clinicActivities') || '{}');
  
  let activeCases = 0;
  let emergenciesToday = 0;
  let alertsSent = 0;
  
  Object.values(medicalRecords).forEach(record => {
    if (record.timestamp) {
      const recordDate = new Date(record.timestamp).toDateString();
      if (recordDate === today) {
        activeCases++;
        if (record.action === 'emergency' || record.action === 'hospital') {
          emergenciesToday++;
        }
      }
    }
  });
  
  Object.values(clinicActivities).forEach(activities => {
    if (Array.isArray(activities)) {
      activities.forEach(activity => {
        if (activity.timestamp) {
          const activityDate = new Date(activity.timestamp).toDateString();
          if (activity.message?.toLowerCase().includes('alert') && activityDate === today) {
            alertsSent++;
          }
        }
      });
    }
  });
  
  updateStat('active-cases', activeCases);
  updateStat('emergencies-today', emergenciesToday);
  updateStat('total-students', Object.keys(students).length);
  updateStat('alerts-sent', alertsSent);
  
  loadRecentPatients();
  loadMedicalSupplies();
}

function loadClinicStats() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const today = new Date().toDateString();
  
  let alertsToday = 0;
  let totalAlerts = 0;
  
  Object.values(medicalRecords).forEach(record => {
    if (record.autoAlertSent) {
      totalAlerts++;
      if (record.timestamp) {
        if (new Date(record.timestamp).toDateString() === today) {
          alertsToday++;
        }
      }
    }
  });
  
  const counterEl = document.getElementById('alert-history-count');
  if (counterEl) counterEl.textContent = totalAlerts;
}

function updateStat(elementId, value) {
  const element = document.getElementById(elementId);
  if (element) element.textContent = value;
}

function loadRecentPatients() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const recentPatientsList = document.getElementById('recent-patients-list');
  
  if (!recentPatientsList) return;
  
  const today = new Date().toDateString();
  const todayRecords = [];
  
  Object.entries(medicalRecords).forEach(([id, record]) => {
    if (record.timestamp) {
      const recordDate = new Date(record.timestamp).toDateString();
      if (recordDate === today) {
        todayRecords.push({ id, ...record });
      }
    }
  });
  
  todayRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  if (todayRecords.length === 0) {
    recentPatientsList.innerHTML = `
      <div class="contact-item" style="justify-content: center; text-align: center; padding: 20px;">
        <i class="fas fa-user-check" style="font-size: 2rem; color: var(--gray); margin-bottom: 10px;"></i>
        <div style="color: var(--gray);">No patients today</div>
      </div>
    `;
    return;
  }
  
  recentPatientsList.innerHTML = '';
  
  todayRecords.slice(0, 4).forEach(record => {
    const student = students[record.studentId];
    if (!student) return;
    
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown Student';
    const time = record.time || new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const patientDiv = document.createElement('div');
    patientDiv.className = 'contact-item';
    patientDiv.style.cssText = 'display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; border-bottom: 1px solid var(--gray-light);';
    patientDiv.innerHTML = `
      <i class="fas fa-user-injured" style="color: #ef4444; font-size: 1.2rem;"></i>
      <div style="flex: 1;">
        <strong style="display: block; margin-bottom: 4px;">${fullName}</strong>
        <div style="font-size: 0.85rem; color: var(--gray);">
          ${record.condition || 'No condition specified'} • ${time}
        </div>
      </div>
      <span style="font-size: 0.85rem; padding: 4px 8px; border-radius: 12px; background: ${getActionColor(record.action)}20; color: ${getActionColor(record.action)};">
        ${getActionText(record.action)}
      </span>
    `;
    
    patientDiv.addEventListener('click', () => viewPatientDetails(record.studentId));
    recentPatientsList.appendChild(patientDiv);
  });
}

function loadMedicalSupplies() {
  const supplies = JSON.parse(localStorage.getItem('medicalSupplies') || 'null');
  
  if (!supplies) {
    const defaultSupplies = {
      bandages: 50,
      thermometers: 5,
      kits: 10,
      medications: 25
    };
    localStorage.setItem('medicalSupplies', JSON.stringify(defaultSupplies));
    updateStat('bandages-count', defaultSupplies.bandages);
    updateStat('thermometers-count', defaultSupplies.thermometers);
    updateStat('kits-count', defaultSupplies.kits);
    updateStat('meds-count', defaultSupplies.medications);
  } else {
    updateStat('bandages-count', supplies.bandages || 0);
    updateStat('thermometers-count', supplies.thermometers || 0);
    updateStat('kits-count', supplies.kits || 0);
    updateStat('meds-count', supplies.medications || 0);
  }
}

function loadStudentDropdown() {
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const select = document.getElementById('alert-student-select');
  if (!select) return;
  
  select.innerHTML = '<option value="">Select Student</option>';
  
  Object.entries(students).forEach(([username, student]) => {
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim();
    if (fullName) {
      const option = document.createElement('option');
      option.value = username;
      option.textContent = `${fullName} (${student.lrn || 'No LRN'})`;
      select.appendChild(option);
    }
  });
}

function openPatientModal() {
  const modal = document.getElementById('patient-modal');
  if (!modal) return;
  
  modal.classList.add('active');
  const patientForm = document.getElementById('patient-form');
  if (patientForm) {
    patientForm.style.display = 'none';
    delete patientForm.dataset.studentId;
  }
  
  const saveBtn = document.getElementById('save-patient-btn');
  if (saveBtn) saveBtn.disabled = true;
  
  const findStudent = document.getElementById('find-student');
  if (findStudent) findStudent.value = '';
  
  const resultsDiv = document.getElementById('student-search-results');
  if (resultsDiv) resultsDiv.innerHTML = '';
  
  document.getElementById('condition-type').value = '';
  document.getElementById('condition-details').value = '';
  document.getElementById('action-needed').value = '';
  
  const now = new Date();
  const visitTime = document.getElementById('visit-time');
  if (visitTime) {
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    visitTime.value = `${hours}:${minutes}`;
  }
}

function closePatientModal() {
  const modal = document.getElementById('patient-modal');
  if (modal) modal.classList.remove('active');
}

function searchStudentForClinic() {
  const query = document.getElementById('find-student')?.value.toLowerCase().trim() || '';
  const resultsDiv = document.getElementById('student-search-results');
  if (!resultsDiv) return;
  
  if (query.length < 2) {
    resultsDiv.innerHTML = '';
    return;
  }
  
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const results = [];
  
  Object.entries(students).forEach(([username, student]) => {
    const fullName = `${student.firstName || ''} ${student.middleName || ''} ${student.lastName || ''}`.toLowerCase();
    const lrn = student.lrn || '';
    if (fullName.includes(query) || lrn.toLowerCase().includes(query)) {
      results.push({ username, student });
    }
  });
  
  if (results.length === 0) {
    resultsDiv.innerHTML = '<div class="contact-item" style="justify-content: center; padding: 12px;">No students found</div>';
    return;
  }
  
  resultsDiv.innerHTML = '';
  results.slice(0, 5).forEach(({ username, student }) => {
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
    const resultDiv = document.createElement('div');
    resultDiv.className = 'contact-item';
    resultDiv.style.cssText = 'display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; border-bottom: 1px solid var(--gray-light);';
    resultDiv.innerHTML = `
      <i class="fas fa-user" style="color: var(--primary);"></i>
      <div style="flex: 1;">
        <strong>${fullName}</strong>
        <div style="font-size: 0.8rem; color: var(--gray);">${student.schoolYear || ''} • ${student.lrn || 'No LRN'}</div>
      </div>
      <i class="fas fa-arrow-right" style="color: var(--gray);"></i>
    `;
    resultDiv.addEventListener('click', () => selectStudentForClinic(username, student));
    resultsDiv.appendChild(resultDiv);
  });
}

function selectStudentForClinic(username, student) {
  const patientForm = document.getElementById('patient-form');
  if (patientForm) {
    patientForm.style.display = 'block';
    patientForm.dataset.studentId = username;
  }
  
  const saveBtn = document.getElementById('save-patient-btn');
  if (saveBtn) saveBtn.disabled = false;
  
  const resultsDiv = document.getElementById('student-search-results');
  if (resultsDiv) {
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
    resultsDiv.innerHTML = `
      <div class="contact-item" style="background: var(--primary); color: white; padding: 12px; border-radius: 8px; display: flex; align-items: center; gap: 12px;">
        <i class="fas fa-check-circle"></i>
        <div style="flex: 1;">
          <strong>${fullName}</strong>
          <div style="font-size: 0.8rem; opacity: 0.9;">${student.schoolYear || ''} • LRN: ${student.lrn || 'N/A'}</div>
        </div>
        <button onclick="clearSelectedStudent()" style="background: rgba(255,255,255,0.2); color: white; border: none; padding: 6px; border-radius: 50%; cursor: pointer;">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
  }
}

function clearSelectedStudent() {
  const patientForm = document.getElementById('patient-form');
  if (patientForm) {
    patientForm.style.display = 'none';
    delete patientForm.dataset.studentId;
  }
  
  const saveBtn = document.getElementById('save-patient-btn');
  if (saveBtn) saveBtn.disabled = true;
  
  const resultsDiv = document.getElementById('student-search-results');
  if (resultsDiv) resultsDiv.innerHTML = '';
  
  const findStudent = document.getElementById('find-student');
  if (findStudent) findStudent.value = '';
}

function savePatientRecord() {
  const patientForm = document.getElementById('patient-form');
  if (!patientForm || !patientForm.dataset.studentId) {
    alert('Please select a student first');
    return;
  }
  
  const studentId = patientForm.dataset.studentId;
  const condition = document.getElementById('condition-type')?.value;
  const details = document.getElementById('condition-details')?.value;
  const action = document.getElementById('action-needed')?.value;
  const time = document.getElementById('visit-time')?.value;
  
  if (!condition || !action) {
    alert('Please select condition and action');
    return;
  }
  
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const student = students[studentId];
  const studentName = student ? `${student.firstName || ''} ${student.lastName || ''}`.trim() : 'Unknown student';
  
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const recordId = Date.now().toString();
  
  const record = {
    studentId,
    condition,
    details: details || 'No details provided',
    action,
    time,
    timestamp: new Date().toISOString(),
    staffId: sessionStorage.getItem('currentClinicStaff')
  };
  
  const alertActions = ['emergency', 'parent_pickup', 'hospital', 'send_home'];
  if (alertActions.includes(action)) {
    const alertSent = sendAutomatedAlert(studentId, action, condition, details);
    if (alertSent) {
      record.autoAlertSent = true;
      record.alertTimestamp = new Date().toISOString();
    }
  }
  
  medicalRecords[recordId] = record;
  localStorage.setItem('medicalRecords', JSON.stringify(medicalRecords));
  
  addClinicActivity(sessionStorage.getItem('currentClinicStaff'), `Recorded medical visit for ${studentName}: ${condition}`);
  
  if (alertActions.includes(action) && record.autoAlertSent) {
    alert('✓ Patient record saved!\n✓ Automated alert sent to parent');
  } else if (alertActions.includes(action) && !record.autoAlertSent) {
    alert('✓ Patient record saved!\n⚠ No parent contact information found. Alert not sent.');
  } else {
    alert('Patient record saved successfully!');
  }
  
  closePatientModal();
  loadClinicData();
  loadClinicStats();
}

function sendAutomatedAlert(studentId, action, condition, details) {
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const student = students[studentId];
  const staffId = sessionStorage.getItem('currentClinicStaff');
  
  if (!student) return false;

  const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student';
  const parentName = student.parentGuardian || 'Parent/Guardian';
  const parentPhone = student.parentPhone || '';
  const parentEmail = student.parentEmail || '';
  
  if (!parentPhone && !parentEmail) return false;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  let smsMessage = '';
  let emailSubject = '';
  let emailBody = '';

  switch(action) {
    case 'emergency':
      smsMessage = `🚨 EMERGENCY: ${fullName} needs immediate medical attention. Condition: ${condition}. ${details || ''} Please come to school NOW. - School Clinic`;
      emailSubject = `URGENT - Medical Emergency: ${fullName}`;
      emailBody = `Dear ${parentName},\n\nThis is an URGENT notification from the School Clinic.\n\nStudent: ${fullName}\nCondition: ${condition} - EMERGENCY\nDetails: ${details || 'No additional details'}\nTime: ${dateStr} at ${timeStr}\n\nPlease come to the school IMMEDIATELY.\n\nSchool Clinic`;
      break;
    case 'hospital':
      smsMessage = `🏥 HOSPITAL REFERRAL: ${fullName} is being sent to hospital. Condition: ${condition}. ${details || ''} Please proceed to hospital. - School Clinic`;
      emailSubject = `Hospital Referral - ${fullName}`;
      emailBody = `Dear ${parentName},\n\nYour child ${fullName} is being referred to the hospital.\n\nCondition: ${condition}\nDetails: ${details || 'No additional details'}\nTime: ${dateStr} at ${timeStr}\n\nPlease proceed to the hospital immediately.\n\nSchool Clinic`;
      break;
    case 'parent_pickup':
      smsMessage = `📢 PICKUP NEEDED: ${fullName} needs to be picked up from clinic. Condition: ${condition}. ${details || ''} Please come to school. - School Clinic`;
      emailSubject = `Parent Pickup Required - ${fullName}`;
      emailBody = `Dear ${parentName},\n\nYour child ${fullName} needs to be picked up from the school clinic.\n\nCondition: ${condition}\nDetails: ${details || 'No additional details'}\nTime: ${dateStr} at ${timeStr}\n\nPlease come to the school clinic as soon as possible.\n\nThank you,\nSchool Clinic`;
      break;
    case 'send_home':
      smsMessage = `📝 SEND HOME: ${fullName} is being sent home. Condition: ${condition}. ${details || ''} Please ensure someone is available. - School Clinic`;
      emailSubject = `Student Send Home - ${fullName}`;
      emailBody = `Dear ${parentName},\n\nYour child ${fullName} is being sent home from school.\n\nCondition: ${condition}\nDetails: ${details || 'No additional details'}\nTime: ${dateStr} at ${timeStr}\n\nPlease ensure someone is available to receive them.\n\nThank you,\nSchool Clinic`;
      break;
    default:
      smsMessage = `📋 CLINIC NOTICE: Regarding ${fullName}. ${details || 'Please contact the clinic.'} - School Clinic`;
      emailSubject = `Clinic Notification - ${fullName}`;
      emailBody = `Dear ${parentName},\n\nThis is a notification from the School Clinic regarding ${fullName}.\n\n${details || 'Please contact the clinic for more information.'}\n\nTime: ${dateStr} at ${timeStr}\n\nThank you,\nSchool Clinic`;
  }

  let smsSent = false, emailSent = false;

  if (parentPhone) {
    try {
      window.open(`sms:${parentPhone}?body=${encodeURIComponent(smsMessage)}`, '_blank');
      smsSent = true;
    } catch (e) {}
  }

  if (parentEmail) {
    try {
      window.open(`mailto:${parentEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`, '_blank');
      emailSent = true;
    } catch (e) {}
  }

  if (smsSent || emailSent) {
    const method = [];
    if (smsSent) method.push('SMS');
    if (emailSent) method.push('Email');
    addClinicActivity(staffId, `Auto-sent ${method.join(' & ')} alert (${action}) for ${fullName}`);
    return true;
  }
  return false;
}

function sendClinicAlert() {
  const studentId = document.getElementById('alert-student-select')?.value;
  const alertType = document.getElementById('alert-type-select')?.value;
  const message = document.getElementById('clinic-message')?.value;
  const activeMethod = document.querySelector('.comm-toggle.active');
  const commMethod = activeMethod ? activeMethod.dataset.method : 'sms';
  
  if (!studentId || !alertType || !message?.trim()) {
    alert('Please select a student, alert type, and enter a message');
    return;
  }
  
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const student = students[studentId];
  
  if (!student) {
    alert('Student not found');
    return;
  }
  
  const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student';
  let success = false, methodName = '';
  
  switch(commMethod) {
    case 'sms':
      if (student.parentPhone) {
        window.open(`sms:${student.parentPhone}?body=${encodeURIComponent(message)}`, '_blank');
        success = true;
        methodName = 'SMS';
      }
      break;
    case 'email':
      const email = student.parentEmail || '';
      if (email) {
        window.open(`mailto:${email}?subject=${encodeURIComponent(`Clinic Alert - ${fullName} - ${alertType}`)}&body=${encodeURIComponent(message)}`, '_blank');
        success = true;
        methodName = 'Gmail';
      }
      break;
    case 'call':
      if (student.parentPhone) {
        window.open(`tel:${student.parentPhone}`, '_blank');
        success = true;
        methodName = 'Phone Call';
      }
      break;
  }
  
  if (!success) {
    alert(`Unable to send ${methodName || 'alert'}. Please check contact information.`);
    return;
  }
  
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const recordId = Date.now().toString();
  
  medicalRecords[recordId] = {
    studentId,
    condition: alertType,
    details: message,
    action: 'clinic_alert',
    communicationMethod: commMethod,
    timestamp: new Date().toISOString(),
    staffId: sessionStorage.getItem('currentClinicStaff')
  };
  
  localStorage.setItem('medicalRecords', JSON.stringify(medicalRecords));
  addClinicActivity(sessionStorage.getItem('currentClinicStaff'), `Sent ${methodName} clinic alert for ${fullName}: ${alertType}`);
  
  alert(`${methodName} alert sent successfully!`);
  
  const studentSelect = document.getElementById('alert-student-select');
  const alertTypeSelect = document.getElementById('alert-type-select');
  const clinicMessage = document.getElementById('clinic-message');
  if (studentSelect) studentSelect.value = '';
  if (alertTypeSelect) alertTypeSelect.value = '';
  if (clinicMessage) clinicMessage.value = '';
  
  const charCount = document.getElementById('clinic-char-count');
  if (charCount) charCount.textContent = '0';
  
  resetCommunicationToggle();
  loadClinicData();
  loadClinicStats();
}

function sendClinicAlertToGuardian() {
  const studentId = document.getElementById('alert-student-select')?.value;
  const alertType = document.getElementById('alert-type-select')?.value;
  const message = document.getElementById('clinic-message')?.value;
  const activeMethod = document.querySelector('.comm-toggle.active');
  const commMethod = activeMethod ? activeMethod.dataset.method : 'sms';
  
  if (!studentId || !alertType || !message?.trim()) {
    alert('Please select a student, alert type, and enter a message');
    return;
  }
  
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const student = students[studentId];
  
  if (!student) {
    alert('Student not found');
    return;
  }
  
  const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student';
  const guardianName = student.parentGuardian || 'Parent/Guardian';
  let guardianMessage = message;
  
  if (!guardianMessage.toLowerCase().includes('parent') && !guardianMessage.toLowerCase().includes('guardian')) {
    guardianMessage = `Dear ${guardianName},\n\n${message}\n\n- School Clinic`;
  }
  
  let success = false, methodName = '';
  
  switch(commMethod) {
    case 'sms':
      if (student.parentPhone) {
        window.open(`sms:${student.parentPhone}?body=${encodeURIComponent(guardianMessage)}`, '_blank');
        success = true;
        methodName = 'SMS';
      }
      break;
    case 'email':
      const email = student.parentEmail || '';
      if (email) {
        window.open(`mailto:${email}?subject=${encodeURIComponent(`Clinic Alert - ${fullName} - ${alertType} - Guardian Notification`)}&body=${encodeURIComponent(guardianMessage)}`, '_blank');
        success = true;
        methodName = 'Gmail';
      }
      break;
    case 'call':
      if (student.parentPhone) {
        window.open(`tel:${student.parentPhone}`, '_blank');
        success = true;
        methodName = 'Phone Call';
      }
      break;
  }
  
  if (!success) {
    alert(`Unable to send ${methodName || 'alert'}. Please check contact information.`);
    return;
  }
  
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const recordId = Date.now().toString();
  
  medicalRecords[recordId] = {
    studentId,
    condition: alertType,
    details: `Guardian Alert (${methodName}): ${message}`,
    action: 'guardian_alert',
    communicationMethod: commMethod,
    timestamp: new Date().toISOString(),
    staffId: sessionStorage.getItem('currentClinicStaff')
  };
  
  localStorage.setItem('medicalRecords', JSON.stringify(medicalRecords));
  addClinicActivity(sessionStorage.getItem('currentClinicStaff'), `Sent ${methodName} guardian alert for ${fullName}: ${alertType}`);
  
  alert(`${methodName} alert sent to ${guardianName} successfully!`);
  
  const studentSelect = document.getElementById('alert-student-select');
  const alertTypeSelect = document.getElementById('alert-type-select');
  const clinicMessage = document.getElementById('clinic-message');
  if (studentSelect) studentSelect.value = '';
  if (alertTypeSelect) alertTypeSelect.value = '';
  if (clinicMessage) clinicMessage.value = '';
  
  const charCount = document.getElementById('clinic-char-count');
  if (charCount) charCount.textContent = '0';
  
  resetCommunicationToggle();
  loadClinicData();
  loadClinicStats();
}

function viewAlertHistory() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const clinicStaff = JSON.parse(localStorage.getItem('clinicStaff') || '{}');
  
  const alertRecords = Object.entries(medicalRecords)
    .filter(([_, record]) => record.autoAlertSent === true)
    .sort(([,a], [,b]) => new Date(b.timestamp) - new Date(a.timestamp));
  
  const counterEl = document.getElementById('alert-history-count');
  if (counterEl) counterEl.textContent = alertRecords.length;
  
  let historyHTML = '<div style="padding: 20px;">';
  historyHTML += '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">';
  historyHTML += '<h3 style="display: flex; align-items: center; gap: 10px;"><i class="fas fa-bell" style="color: #10b981;"></i> Automated Alert History</h3>';
  historyHTML += `<span style="background: #10b981; color: white; padding: 5px 15px; border-radius: 20px; font-size: 0.85rem;">Total: ${alertRecords.length}</span>`;
  historyHTML += '</div>';
  
  if (alertRecords.length === 0) {
    historyHTML += `
      <div style="text-align: center; padding: 60px 20px; background: var(--gray-light); border-radius: 12px;">
        <i class="fas fa-bell-slash" style="font-size: 3rem; color: var(--gray); margin-bottom: 15px;"></i>
        <h4 style="color: var(--dark); margin-bottom: 10px;">No Automated Alerts Yet</h4>
        <p style="color: var(--gray);">Alerts will appear here when you send automated notifications to parents.</p>
      </div>
    `;
  } else {
    alertRecords.slice(0, 20).forEach(([recordId, record]) => {
      const student = students[record.studentId];
      const staff = record.staffId ? clinicStaff[record.staffId] : null;
      if (!student) return;
      
      const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
      const date = new Date(record.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const time = record.time || new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      const alertTime = record.alertTimestamp ? new Date(record.alertTimestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'N/A';
      const staffName = staff ? staff.name : 'Unknown Staff';
      
      const actionColors = {
        'emergency': '#ef4444',
        'hospital': '#dc2626',
        'parent_pickup': '#f59e0b',
        'send_home': '#3b82f6',
        'monitor': '#10b981'
      };
      const actionIcons = {
        'emergency': 'fa-ambulance',
        'hospital': 'fa-hospital',
        'parent_pickup': 'fa-user-check',
        'send_home': 'fa-home',
        'monitor': 'fa-clock'
      };
      const color = actionColors[record.action] || '#4f46e5';
      const icon = actionIcons[record.action] || 'fa-bell';
      
      historyHTML += `
        <div style="margin-bottom: 15px; padding: 20px; background: var(--light); border-radius: 12px; border-left: 4px solid ${color}; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 15px;">
            <div style="background: ${color}20; padding: 10px; border-radius: 10px;">
              <i class="fas ${icon}" style="color: ${color}; font-size: 1.1rem;"></i>
            </div>
            <div style="flex: 1;">
              <strong style="color: var(--dark); font-size: 1.1rem;">${fullName}</strong>
              <div style="display: flex; gap: 15px; margin-top: 5px;">
                <span style="font-size: 0.8rem; color: var(--gray);"><i class="far fa-calendar"></i> ${date}</span>
                <span style="font-size: 0.8rem; color: var(--gray);"><i class="far fa-clock"></i> ${time}</span>
              </div>
            </div>
            <span style="background: ${color}20; color: ${color}; padding: 6px 15px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; border: 1px solid ${color};">${getActionText(record.action)}</span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px; padding: 15px; background: rgba(0,0,0,0.02); border-radius: 8px;">
            <div>
              <span style="font-size: 0.75rem; color: var(--gray); text-transform: uppercase;">Alert Sent</span>
              <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px;">
                <i class="fas fa-check-circle" style="color: #10b981;"></i>
                <span style="font-weight: 500;">${alertTime}</span>
              </div>
            </div>
            <div>
              <span style="font-size: 0.75rem; color: var(--gray); text-transform: uppercase;">Sent Via</span>
              <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px;">
                <i class="fas fa-sms" style="color: #3b82f6;"></i>
                <i class="fas fa-envelope" style="color: #ef4444;"></i>
                <span style="margin-left: 5px;">SMS + Email</span>
              </div>
            </div>
          </div>
          <div style="margin-bottom: 10px;">
            <span style="font-size: 0.75rem; color: var(--gray); text-transform: uppercase;">Message</span>
            <div style="margin-top: 8px; padding: 15px; background: white; border-radius: 8px; border: 1px solid var(--gray-light); font-size: 0.95rem;">
              <i class="fas fa-comment" style="color: ${color}; margin-right: 8px;"></i>
              ${record.details || 'No message content'}
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--gray-light); font-size: 0.8rem; color: var(--gray);">
            <span><i class="fas fa-user-md"></i> ${staffName}</span>
            <span><i class="fas fa-phone"></i> ${student.parentPhone || 'No phone'}</span>
          </div>
        </div>
      `;
    });
  }
  historyHTML += '</div>';
  
  showModal('Automated Alert History', historyHTML, 'fa-bell', '#10b981');
}

function viewAllPatients() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  
  let patientsHTML = '<div style="padding: 20px;"><h3 style="margin-bottom: 20px;">All Patients</h3>';
  
  if (Object.keys(medicalRecords).length === 0) {
    patientsHTML += '<p style="color: var(--gray); text-align: center; padding: 20px;">No patient records found.</p>';
  } else {
    const sortedRecords = Object.entries(medicalRecords).sort(([,a], [,b]) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedRecords.forEach(([recordId, record]) => {
      const student = students[record.studentId];
      if (student) {
        const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
        const date = new Date(record.timestamp).toLocaleDateString();
        const time = record.time || new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        patientsHTML += `
          <div class="contact-item" style="margin-bottom: 10px; cursor: pointer; display: flex; align-items: center; gap: 12px; padding: 12px; border-bottom: 1px solid var(--gray-light);" onclick="viewPatientDetails('${record.studentId}')">
            <i class="fas fa-user-injured" style="color: #ef4444;"></i>
            <div style="flex: 1;">
              <strong>${fullName}</strong>
              <div style="font-size: 0.8rem; color: var(--gray);">${date} at ${time} • ${record.condition || 'No condition'}</div>
            </div>
            <span style="color: ${getActionColor(record.action)}; font-weight: 500;">${getActionText(record.action)}</span>
          </div>
        `;
      }
    });
  }
  patientsHTML += '</div>';
  showModal('All Patients', patientsHTML, 'fa-users', '#10b981');
}

function viewEmergencyContacts() {
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  let contactsHTML = '<div style="padding: 20px;"><h3 style="margin-bottom: 20px;">Emergency Contacts</h3>';
  
  if (Object.keys(students).length === 0) {
    contactsHTML += '<p style="color: var(--gray); text-align: center; padding: 20px;">No students registered.</p>';
  } else {
    Object.entries(students).forEach(([username, student]) => {
      const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
      contactsHTML += `
        <div class="contact-item" style="margin-bottom: 10px; display: flex; align-items: center; gap: 12px; padding: 12px; border-bottom: 1px solid var(--gray-light);">
          <i class="fas fa-user" style="color: var(--primary);"></i>
          <div style="flex: 1;">
            <strong>${fullName}</strong>
            <div style="font-size: 0.8rem; color: var(--gray);">Parent: ${student.parentGuardian || 'N/A'}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 0.9rem; font-weight: 500;">${student.parentPhone || 'No phone'}</div>
            <div style="font-size: 0.8rem; color: var(--gray);">${student.parentEmail || 'No email'}</div>
          </div>
        </div>
      `;
    });
  }
  contactsHTML += '</div>';
  showModal('Emergency Contacts', contactsHTML, 'fa-exclamation-triangle', '#ef4444');
}

function viewMedicalHistory() {
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  
  let historyHTML = '<div style="padding: 20px;"><h3 style="margin-bottom: 20px;">Medical Records</h3>';
  
  if (Object.keys(medicalRecords).length === 0) {
    historyHTML += '<p style="color: var(--gray); text-align: center; padding: 20px;">No medical records found.</p>';
  } else {
    const sortedRecords = Object.entries(medicalRecords).sort(([,a], [,b]) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedRecords.forEach(([recordId, record]) => {
      const student = students[record.studentId];
      if (student) {
        const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
        const date = new Date(record.timestamp).toLocaleDateString();
        const time = record.time || new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        historyHTML += `
          <div class="contact-item" style="margin-bottom: 15px; cursor: pointer; display: flex; gap: 12px; padding: 15px; border-bottom: 1px solid var(--gray-light);" onclick="viewPatientDetails('${record.studentId}')">
            <i class="fas fa-file-medical" style="color: #3b82f6; font-size: 1.2rem;"></i>
            <div style="flex: 1;">
              <strong>${fullName}</strong>
              <div style="font-size: 0.8rem; color: var(--gray); margin: 5px 0;">${date} at ${time} • ${record.condition || 'No condition'}</div>
              <div style="font-size: 0.9rem; margin-top: 8px; padding: 8px; background: var(--gray-light); border-radius: 6px;">${record.details || 'No details provided'}</div>
            </div>
            <span style="color: ${getActionColor(record.action)}; font-weight: 500; align-self: flex-start;">${getActionText(record.action)}</span>
          </div>
        `;
      }
    });
  }
  historyHTML += '</div>';
  showModal('Medical Records', historyHTML, 'fa-file-medical', '#3b82f6');
}

function viewPatientDetails(studentId) {
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const student = students[studentId];
  const medicalRecords = JSON.parse(localStorage.getItem('medicalRecords') || '{}');
  
  if (!student) {
    alert('Student not found');
    return;
  }
  
  const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
  const studentRecords = Object.values(medicalRecords).filter(record => record.studentId === studentId);
  
  let recordsHTML = `<div style="padding: 20px;"><h3 style="margin-bottom: 15px;">${fullName}</h3>`;
  recordsHTML += `
    <div style="background: var(--gray-light); padding: 15px; border-radius: 8px; margin-bottom: 20px;">
      <p style="margin-bottom: 5px;"><strong>LRN:</strong> ${student.lrn || 'N/A'}</p>
      <p style="margin-bottom: 5px;"><strong>Grade/Year:</strong> ${student.schoolYear || 'N/A'} ${student.strand ? '• ' + student.strand : ''}</p>
      <p style="margin-bottom: 5px;"><strong>Parent/Guardian:</strong> ${student.parentGuardian || 'N/A'}</p>
      <p><strong>Contact:</strong> ${student.parentPhone || 'N/A'}</p>
    </div>
  `;
  
  recordsHTML += '<div><h4 style="margin-bottom: 15px;">Medical History</h4>';
  
  if (studentRecords.length === 0) {
    recordsHTML += '<p style="color: var(--gray); text-align: center; padding: 20px;">No medical records found.</p>';
  } else {
    studentRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    studentRecords.forEach(record => {
      const date = new Date(record.timestamp).toLocaleDateString();
      const time = record.time || new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      
      recordsHTML += `
        <div style="margin-bottom: 15px; padding: 15px; border: 1px solid var(--gray-light); border-radius: 8px;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px;">
            <i class="fas fa-file-medical" style="color: ${getActionColor(record.action)};"></i>
            <strong>${record.condition || 'No condition'}</strong>
            <span style="margin-left: auto; font-size: 0.85rem; color: var(--gray);">${date} at ${time}</span>
          </div>
          <p style="margin-bottom: 8px; color: var(--gray);">${record.details || 'No details provided'}</p>
          <span style="font-size: 0.85rem; padding: 4px 8px; border-radius: 12px; background: ${getActionColor(record.action)}20; color: ${getActionColor(record.action)};">${getActionText(record.action)}</span>
          ${record.autoAlertSent ? `<span style="margin-left: 10px; font-size: 0.75rem; padding: 4px 8px; border-radius: 12px; background: rgba(16,185,129,0.1); color: #10b981;"><i class="fas fa-robot"></i> Auto-Alert Sent</span>` : ''}
        </div>
      `;
    });
  }
  recordsHTML += '</div></div>';
  showModal('Patient Details', recordsHTML, 'fa-user-injured', '#3b82f6');
}

function showModal(title, content, icon, color) {
  const existingModals = document.querySelectorAll('.modal');
  existingModals.forEach(modal => modal.remove());
  
  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.style.cssText = 'display: flex; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 2000; align-items: center; justify-content: center;';
  
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 800px; max-height: 80vh; overflow-y: auto; background: white; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
      <div class="modal-header" style="background: linear-gradient(135deg, ${color} 0%, ${color}80 100%); color: white; padding: 20px; display: flex; align-items: center; justify-content: space-between; border-radius: 12px 12px 0 0;">
        <h3 style="margin: 0; display: flex; align-items: center; gap: 10px;"><i class="fas ${icon}"></i> ${title}</h3>
        <button onclick="this.parentElement.parentElement.parentElement.remove()" style="background: none; border: none; color: white; font-size: 1.5rem; cursor: pointer; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
      </div>
      <div class="modal-body" style="padding: 20px;">${content}</div>
    </div>
  `;
  
  document.body.appendChild(modal);
  modal.addEventListener('click', function(e) {
    if (e.target === modal) modal.remove();
  });
}

function manageSupplies() {
  const supplies = JSON.parse(localStorage.getItem('medicalSupplies') || 'null') || {
    bandages: 50,
    thermometers: 5,
    kits: 10,
    medications: 25
  };
  
  let suppliesHTML = '<div style="padding: 20px;"><h3 style="margin-bottom: 20px;">Manage Medical Supplies</h3>';
  suppliesHTML += `
    <div style="margin-bottom: 20px;">
      <label style="display: block; margin-bottom: 8px; font-weight: 500;">Bandages:</label>
      <input type="number" id="edit-bandages" value="${supplies.bandages || 0}" min="0" style="width: 100%; padding: 10px; border: 1px solid var(--gray-light); border-radius: 8px;">
    </div>
    <div style="margin-bottom: 20px;">
      <label style="display: block; margin-bottom: 8px; font-weight: 500;">Thermometers:</label>
      <input type="number" id="edit-thermometers" value="${supplies.thermometers || 0}" min="0" style="width: 100%; padding: 10px; border: 1px solid var(--gray-light); border-radius: 8px;">
    </div>
    <div style="margin-bottom: 20px;">
      <label style="display: block; margin-bottom: 8px; font-weight: 500;">First Aid Kits:</label>
      <input type="number" id="edit-kits" value="${supplies.kits || 0}" min="0" style="width: 100%; padding: 10px; border: 1px solid var(--gray-light); border-radius: 8px;">
    </div>
    <div style="margin-bottom: 20px;">
      <label style="display: block; margin-bottom: 8px; font-weight: 500;">Medications:</label>
      <input type="number" id="edit-meds" value="${supplies.medications || 0}" min="0" style="width: 100%; padding: 10px; border: 1px solid var(--gray-light); border-radius: 8px;">
    </div>
  `;
  suppliesHTML += '</div>';
  
  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.style.cssText = 'display: flex; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 2000; align-items: center; justify-content: center;';
  
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px; background: white; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
      <div class="modal-header" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 20px; display: flex; align-items: center; justify-content: space-between; border-radius: 12px 12px 0 0;">
        <h3 style="margin: 0; display: flex; align-items: center; gap: 10px;"><i class="fas fa-first-aid"></i> Manage Supplies</h3>
        <button onclick="this.parentElement.parentElement.parentElement.remove()" style="background: none; border: none; color: white; font-size: 1.5rem; cursor: pointer; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
      </div>
      <div class="modal-body" style="padding: 20px;">${suppliesHTML}</div>
      <div class="modal-footer" style="padding: 20px; display: flex; gap: 15px; justify-content: flex-end; border-top: 1px solid var(--gray-light);">
        <button onclick="this.parentElement.parentElement.parentElement.remove()" style="padding: 10px 20px; background: none; border: 1px solid var(--gray-light); border-radius: 8px; cursor: pointer;"><i class="fas fa-times"></i> Cancel</button>
        <button onclick="saveSupplies()" style="padding: 10px 20px; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; border: none; border-radius: 8px; cursor: pointer;"><i class="fas fa-save"></i> Save Changes</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function saveSupplies() {
  const bandages = parseInt(document.getElementById('edit-bandages')?.value) || 0;
  const thermometers = parseInt(document.getElementById('edit-thermometers')?.value) || 0;
  const kits = parseInt(document.getElementById('edit-kits')?.value) || 0;
  const meds = parseInt(document.getElementById('edit-meds')?.value) || 0;
  
  localStorage.setItem('medicalSupplies', JSON.stringify({
    bandages,
    thermometers,
    kits,
    medications: meds
  }));
  
  const modal = document.querySelector('.modal.active');
  if (modal) modal.remove();
  
  loadMedicalSupplies();
  addClinicActivity(sessionStorage.getItem('currentClinicStaff'), 'Updated medical supplies inventory');
  alert('Supplies updated successfully!');
}

function getActionColor(action) {
  const colors = {
    'emergency': '#ef4444',
    'hospital': '#dc2626',
    'parent_pickup': '#f59e0b',
    'send_home': '#3b82f6',
    'monitor': '#10b981',
    'clinic_alert': '#8b5cf6',
    'guardian_alert': '#8b5cf6'
  };
  return colors[action] || '#4f46e5';
}

function getActionText(action) {
  const texts = {
    'emergency': 'Emergency',
    'hospital': 'Hospital',
    'parent_pickup': 'Pickup',
    'send_home': 'Send Home',
    'monitor': 'Monitoring',
    'clinic_alert': 'Alert',
    'guardian_alert': 'Guardian Alert'
  };
  return texts[action] || action || 'Unknown';
}

function toggleDarkMode(enable, skipQR = false) {
  if (enable) {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }
  localStorage.setItem('darkMode', enable);
}

function setupDarkMode() {
  const darkMode = localStorage.getItem('darkMode') === 'true';
  const toggle = document.getElementById('dark-mode-toggle');
  if (toggle) {
    toggle.checked = darkMode;
    toggleDarkMode(darkMode, true);
  }
}

function setupMenuToggle() {
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  if (!menuToggle || !sidebar) return;
  
  menuToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('active');
  });
  
  document.addEventListener('click', (event) => {
    if (window.innerWidth <= 768 && !sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
      sidebar.classList.remove('active');
    }
  });
}

function setupEventListeners() {
  const darkModeToggle = document.getElementById('dark-mode-toggle');
  if (darkModeToggle) {
    darkModeToggle.addEventListener('change', function() {
      toggleDarkMode(this.checked);
    });
  }
  
  const clinicMessage = document.getElementById('clinic-message');
  if (clinicMessage) {
    clinicMessage.addEventListener('input', function() {
      const charCount = document.getElementById('clinic-char-count');
      if (charCount) charCount.textContent = this.value.length;
    });
  }
  
  const alertTypeSelect = document.getElementById('alert-type-select');
  if (alertTypeSelect) {
    alertTypeSelect.addEventListener('change', function() {
      const clinicMessage = document.getElementById('clinic-message');
      if (!clinicMessage) return;
      
      const templates = {
        'injury': 'Student has sustained an injury at school. Please contact the clinic immediately.',
        'illness': 'Student is feeling unwell and is currently in the clinic.',
        'fever': 'Student has a fever and needs to be picked up from school.',
        'emergency': 'EMERGENCY: Student requires immediate medical attention. Please come to the school immediately.',
        'pickup': 'Student needs to be picked up from the clinic. Please come as soon as possible.'
      };
      
      if (this.value in templates && clinicMessage.value === '') {
        clinicMessage.value = templates[this.value];
        const charCount = document.getElementById('clinic-char-count');
        if (charCount) charCount.textContent = clinicMessage.value.length;
      }
    });
  }
  
  const searchStudent = document.getElementById('search-student');
  if (searchStudent) {
    searchStudent.addEventListener('input', function() {
      const query = this.value.toLowerCase().trim();
      if (query.length < 2) {
        const searchResults = document.getElementById('search-results');
        if (searchResults) searchResults.style.display = 'none';
        return;
      }
      displayClinicSearchResults(query);
    });
  }
  
  setupCommunicationToggle();
}

function displayClinicSearchResults(query) {
  const searchResults = document.getElementById('search-results');
  if (!searchResults) return;
  
  const students = JSON.parse(localStorage.getItem('guardianAlertUsers') || '{}');
  const results = [];
  
  Object.entries(students).forEach(([username, student]) => {
    const fullName = `${student.firstName || ''} ${student.middleName || ''} ${student.lastName || ''}`.toLowerCase();
    const lrn = student.lrn || '';
    if (fullName.includes(query) || lrn.toLowerCase().includes(query)) {
      results.push({ username, student });
    }
  });
  
  if (results.length === 0) {
    searchResults.innerHTML = '<div class="result-item" style="padding: 12px; text-align: center;">No students found</div>';
    searchResults.style.display = 'block';
    return;
  }
  
  searchResults.innerHTML = '';
  results.slice(0, 5).forEach(({ username, student }) => {
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Unknown';
    const resultItem = document.createElement('div');
    resultItem.className = 'result-item';
    resultItem.style.cssText = 'display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; border-bottom: 1px solid var(--gray-light);';
    resultItem.innerHTML = `
      <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold;">
        ${fullName.charAt(0) || 'U'}
      </div>
      <div style="flex: 1;">
        <strong>${fullName}</strong>
        <div style="font-size: 0.8rem; color: var(--gray);">${student.schoolYear || ''} • ${student.parentPhone || 'No phone'}</div>
      </div>
    `;
    
    resultItem.addEventListener('click', function() {
      viewPatientDetails(username);
      searchResults.style.display = 'none';
      const searchInput = document.getElementById('search-student');
      if (searchInput) searchInput.value = '';
    });
    
    searchResults.appendChild(resultItem);
  });
  
  searchResults.style.display = 'block';
  
  document.addEventListener('click', function(event) {
    if (searchResults && !searchResults.contains(event.target) && event.target.id !== 'search-student') {
      searchResults.style.display = 'none';
    }
  }, { once: true });
}

function setupCommunicationToggle() {
  const commButtons = document.querySelectorAll('.comm-toggle');
  const methodInfo = document.getElementById('alert-method-info');
  
  commButtons.forEach(button => {
    button.addEventListener('click', function() {
      commButtons.forEach(btn => {
        btn.style.background = 'transparent';
        btn.style.color = 'var(--dark)';
        btn.classList.remove('active');
      });
      
      this.style.background = '#4f46e5';
      this.style.color = 'white';
      this.classList.add('active');
      
      const method = this.dataset.method;
      let methodName = 'SMS', icon = '📱';
      if (method === 'email') {
        methodName = 'Gmail';
        icon = '📧';
      }
      if (method === 'call') {
        methodName = 'Phone Call';
        icon = '📞';
      }
      
      if (methodInfo) {
        methodInfo.innerHTML = `Alert will be sent via <strong>${methodName}</strong> ${icon} to the student's parent/guardian`;
      }
    });
  });
}

function resetCommunicationToggle() {
  const commButtons = document.querySelectorAll('.comm-toggle');
  const methodInfo = document.getElementById('alert-method-info');
  
  commButtons.forEach(btn => {
    if (btn.dataset.method === 'sms') {
      btn.style.background = '#4f46e5';
      btn.style.color = 'white';
      btn.classList.add('active');
    } else {
      btn.style.background = 'transparent';
      btn.style.color = 'var(--dark)';
      btn.classList.remove('active');
    }
  });
  
  if (methodInfo) {
    methodInfo.innerHTML = `Alert will be sent via <strong>SMS</strong> 📱 to the student's parent/guardian`;
  }
}

function updateDateTime() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  
  const timeElement = document.getElementById('current-time');
  const dateElement = document.getElementById('current-date');
  if (timeElement) timeElement.textContent = time.toLowerCase();
  if (dateElement) dateElement.textContent = date;
}

function addClinicActivity(staffId, message) {
  if (!staffId) return;
  
  const activities = JSON.parse(localStorage.getItem('clinicActivities') || '{}');
  if (!activities[staffId]) {
    activities[staffId] = [];
  }
  
  activities[staffId].unshift({
    type: 'clinic_action',
    message: message,
    timestamp: new Date().toISOString()
  });
  
  activities[staffId] = activities[staffId].slice(0, 50);
  localStorage.setItem('clinicActivities', JSON.stringify(activities));
}

function clinicLogout() {
  const staffId = sessionStorage.getItem('currentClinicStaff');
  if (staffId) addClinicActivity(staffId, 'Logged out from clinic dashboard');
  
  sessionStorage.removeItem('currentClinicStaff');
  sessionStorage.removeItem('userRole');
  window.location.href = 'index.html';
}

// Make functions globally available
window.openPatientModal = openPatientModal;
window.closePatientModal = closePatientModal;
window.searchStudentForClinic = searchStudentForClinic;
window.clearSelectedStudent = clearSelectedStudent;
window.savePatientRecord = savePatientRecord;
window.sendClinicAlert = sendClinicAlert;
window.sendClinicAlertToGuardian = sendClinicAlertToGuardian;
window.viewAlertHistory = viewAlertHistory;
window.viewAllPatients = viewAllPatients;
window.viewEmergencyContacts = viewEmergencyContacts;
window.viewMedicalHistory = viewMedicalHistory;
window.viewPatientDetails = viewPatientDetails;
window.manageSupplies = manageSupplies;
window.saveSupplies = saveSupplies;
window.clinicLogout = clinicLogout;
window.getActionColor = getActionColor;
window.getActionText = getActionText;
window.resetCommunicationToggle = resetCommunicationToggle;
window.toggleDarkMode = toggleDarkMode;