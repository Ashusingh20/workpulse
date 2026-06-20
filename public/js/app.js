const API = {
  async call(method, url, body) {
    const token = localStorage.getItem('wp_token');
    const opts  = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    };
    if (body) opts.body = JSON.stringify(body);
    const res  = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  get:    (url)       => API.call('GET', url),
  post:   (url, body) => API.call('POST', url, body),
  patch:  (url, body) => API.call('PATCH', url, body),
  delete: (url)       => API.call('DELETE', url)
};


const token = localStorage.getItem('wp_token');
const user  = JSON.parse(localStorage.getItem('wp_user') || 'null');
if (!token || !user) window.location.href = '/index.html';

const NAV_CONFIG = {
  employee: [
    { section: 'My Work', items: [
      { id: 'dashboard',   label: 'Dashboard',    icon: '📊' },
      { id: 'attendance',  label: 'Attendance',   icon: '🕐' },
      { id: 'worklog',     label: 'Work Log',     icon: '📝' },
      { id: 'leave',       label: 'Leave',        icon: '📅' },
    ]}
  ],
  manager: [
    { section: 'My Work', items: [
      { id: 'dashboard',   label: 'Dashboard',    icon: '📊' },
      { id: 'attendance',  label: 'Attendance',   icon: '🕐' },
      { id: 'worklog',     label: 'Work Log',     icon: '📝' },
      { id: 'leave',       label: 'Leave',        icon: '📅' },
    ]},
    { section: 'Team', items: [
      { id: 'team',        label: 'Team Overview',icon: '👥' },
      { id: 'mgr-leaves',  label: 'Leave Requests',icon: '✅' },
      { id: 'mgr-worklogs',label: 'Team Work Logs',icon: '📋' },
    ]}
  ],
  admin: [
    { section: 'My Work', items: [
      { id: 'dashboard',   label: 'Dashboard',    icon: '📊' },
    ]},
    { section: 'Team', items: [
      { id: 'team',        label: 'Team Overview',icon: '👥' },
      { id: 'mgr-leaves',  label: 'Leave Requests',icon: '✅' },
    ]},
    { section: 'Admin', items: [
      { id: 'admin-users', label: 'Employees',    icon: '👤' },
      { id: 'admin-dept',  label: 'Departments',  icon: '🏢' },
      { id: 'admin-report',label: 'Reports',      icon: '📈' },
    ]}
  ]
};

let currentPage = 'dashboard';

function buildNav() {
  const nav     = document.getElementById('sidebarNav');
  const sections = NAV_CONFIG[user.role] || NAV_CONFIG.employee;
  nav.innerHTML  = sections.map(sec => `
    <div class="nav-section">
      <div class="nav-section-title">${sec.section}</div>
      ${sec.items.map(item => `
        <div class="nav-item" data-page="${item.id}" onclick="navigate('${item.id}')">
          <span class="nav-icon">${item.icon}</span>
          <span>${item.label}</span>
        </div>
      `).join('')}
    </div>
  `).join('');

  document.getElementById('sidebarUser').innerHTML = `
    <strong>${user.name}</strong>
    <div>${user.email}</div>
    <span class="role-badge">${user.role}</span>
  `;
}

function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el =>
    el.classList.toggle('active', el.dataset.page === page)
  );

  const titles = {
    dashboard:    'Dashboard',
    attendance:   'Attendance',
    worklog:      'Work Log',
    leave:        'Leave Management',
    team:         'Team Overview',
    'mgr-leaves': 'Leave Requests',
    'mgr-worklogs':'Team Work Logs',
    'admin-users':'Employee Management',
    'admin-dept': 'Departments',
    'admin-report':'Attendance Report'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  const content = document.getElementById('mainContent');
  content.innerHTML = '<div class="loading-state">Loading...</div>';

  switch(page) {
    case 'dashboard':    renderDashboard(); break;
    case 'attendance':   renderAttendancePage(); break;
    case 'worklog':      renderWorklogPage(); break;
    case 'leave':        renderLeavePage(); break;
    case 'team':         renderTeamPage(); break;
    case 'mgr-leaves':   renderManagerLeaves(); break;
    case 'mgr-worklogs': renderTeamWorklogs(); break;
    case 'admin-users':  renderAdminUsers(); break;
    case 'admin-dept':   renderAdminDept(); break;
    case 'admin-report': renderAdminReport(); break;
  }
}


function updateClock() {
  const now = new Date();
  document.getElementById('currentDateTime').textContent =
    now.toLocaleString('en-IN', {
      weekday: 'short', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
}
setInterval(updateClock, 1000);
updateClock();

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function logout() {
  localStorage.clear();
  window.location.href = '/index.html';
}

function formatTime(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

async function renderDashboard() {
  try {
    const [summary, todayAttendance, leaveBalance] = await Promise.all([
      API.get('/api/attendance/summary'),
      API.get('/api/attendance/today'),
      API.get('/api/leave/balance')
    ]);

    const isCheckedIn  = todayAttendance && !todayAttendance.check_out;
    const isCheckedOut = todayAttendance && todayAttendance.check_out;
    const annualLeave  = leaveBalance.find(l => l.name === 'Annual Leave') || {};
    const remaining    = (annualLeave.max_days_per_year || 0) - (annualLeave.used || 0);

    document.getElementById('mainContent').innerHTML = `
      <div class="checkin-widget">
        <div>
          <div class="checkin-clock" id="liveTime"></div>
        </div>
        <div class="checkin-info">
          <h3>Today — ${new Date().toLocaleDateString('en-IN',{weekday:'long',month:'long',day:'numeric'})}</h3>
          ${todayAttendance
            ? `<p>Checked in at ${formatTime(todayAttendance.check_in)}
               ${todayAttendance.check_out ? ' · Checked out at ' + formatTime(todayAttendance.check_out) : ' · Currently working'}</p>`
            : '<p>You have not checked in yet</p>'}
        </div>
        <div class="checkin-actions">
          <button class="btn-checkin in"  ${todayAttendance ? 'disabled' : ''}
            onclick="checkIn()">Check In</button>
          <button class="btn-checkin out" ${!isCheckedIn ? 'disabled' : ''}
            onclick="checkOut()">Check Out</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon blue">📅</div>
          <div><div class="stat-label">Days Present (Month)</div>
               <div class="stat-value">${summary.present || 0}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon yellow">⚠️</div>
          <div><div class="stat-label">Late Arrivals</div>
               <div class="stat-value">${summary.late || 0}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">⏱️</div>
          <div><div class="stat-label">Total Hours (Month)</div>
               <div class="stat-value">${summary.total_hours || 0}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">🌴</div>
          <div><div class="stat-label">Leave Remaining</div>
               <div class="stat-value">${remaining}</div></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📊 This Month Summary</div>
          <table><tbody>
            <tr><td>Present Days</td><td><strong>${summary.present || 0}</strong></td></tr>
            <tr><td>Late Arrivals</td><td><strong>${summary.late || 0}</strong></td></tr>
            <tr><td>Half Days</td><td><strong>${summary.half_day || 0}</strong></td></tr>
            <tr><td>Total Hours</td><td><strong>${summary.total_hours || 0}h</strong></td></tr>
          </tbody></table>
        </div>
        <div class="card">
          <div class="card-title">🌴 Leave Balance</div>
          ${leaveBalance.map(l => `
            <div style="margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px">
                <span style="font-weight:600">${l.name}</span>
                <span style="color:var(--text-muted)">${l.used}/${l.max_days_per_year} used</span>
              </div>
              <div class="leave-progress">
                <div class="leave-progress-bar"
                  style="width:${l.max_days_per_year ? Math.min(100,(l.used/l.max_days_per_year)*100) : 0}%;
                         background:${l.color}"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    function tickLive() {
      const el = document.getElementById('liveTime');
      if (el) el.textContent = new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    }
    tickLive();
    const tid = setInterval(tickLive, 1000);
    const obs = new MutationObserver(() => {
      if (!document.getElementById('liveTime')) { clearInterval(tid); obs.disconnect(); }
    });
    obs.observe(document.getElementById('mainContent'), { childList: true });

  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}


buildNav();
navigate('dashboard');
