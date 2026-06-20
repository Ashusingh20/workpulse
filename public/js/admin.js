async function renderAdminUsers() {
  try {
    const [users, depts] = await Promise.all([
      API.get('/api/admin/users'),
      API.get('/api/admin/departments')
    ]);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header">
        <h2>Employees (${users.length})</h2>
        <button class="btn btn-primary" onclick="showAddUserModal()">+ Add Employee</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Name</th><th>Email</th><th>Role</th>
              <th>Department</th><th>Manager</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><strong>${u.name}</strong></td>
                  <td style="font-size:13px;color:var(--text-muted)">${u.email}</td>
                  <td><span class="badge badge-${u.role==='admin'?'approved':u.role==='manager'?'pending':'present'}">${u.role}</span></td>
                  <td>${u.department || '—'}</td>
                  <td>${u.manager_name || '—'}</td>
                  <td><span class="badge ${u.is_active?'badge-approved':'badge-rejected'}">${u.is_active?'Active':'Inactive'}</span></td>
                  <td>
                    <button class="btn btn-sm btn-outline"
                      onclick='showEditUserModal(${JSON.stringify(u)})'>Edit</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    window._adminDepts = depts;
    window._adminUsers = users;
  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

async function showAddUserModal() {
  const depts   = window._adminDepts || [];
  //const managers= (window._adminUsers||[]).filter(u=>u.role==='manager');
  const managers = await API.get('/api/admin/managers');
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay" id="userModal">
      <div class="modal">
        <div class="modal-header">
          <span class="modal-title">Add Employee</span>
          <button class="modal-close" onclick="document.getElementById('userModal').remove()">×</button>
        </div>
        <form onsubmit="addUser(event)">
          <div class="form-group"><label>Full Name *</label>
            <input type="text" id="uName" required></div>
          <div class="form-group"><label>Email *</label>
            <input type="email" id="uEmail" required></div>
          <div class="form-group"><label>Password *</label>
            <input type="password" id="uPassword" required></div>
          <div class="form-row">
            <div class="form-group"><label>Role *</label>
              <select id="uRole" required>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div class="form-group"><label>Department</label>
              <select id="uDept">
                <option value="">Select...</option>
                ${depts.map(d=>`<option value="${d.id}">${d.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group"><label>Reports To (Manager)</label>
            <select id="uManager">
              <option value="">None</option>
              ${managers.map(m=>`<option value="${m.id}">${m.name}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Create Employee</button>
        </form>
      </div>
    </div>
  `);
}

async function addUser(e) {
  e.preventDefault();
  try {
    await API.post('/api/admin/users', {
      name:          document.getElementById('uName').value,
      email:         document.getElementById('uEmail').value,
      password:      document.getElementById('uPassword').value,
      role:          document.getElementById('uRole').value,
      department_id: document.getElementById('uDept').value || null,
      manager_id:    document.getElementById('uManager').value || null
    });
    document.getElementById('userModal').remove();
    renderAdminUsers();
  } catch(err) { alert(err.message); }
}

function showEditUserModal(u) {
  const depts    = window._adminDepts || [];
  const managers = (window._adminUsers||[]).filter(m=>m.role==='manager' && m.id !== u.id);
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay" id="editUserModal">
      <div class="modal">
        <div class="modal-header">
          <span class="modal-title">Edit — ${u.name}</span>
          <button class="modal-close" onclick="document.getElementById('editUserModal').remove()">×</button>
        </div>
        <form onsubmit="editUser(event,${u.id})">
          <div class="form-group"><label>Full Name</label>
            <input type="text" id="euName" value="${u.name}" required></div>
          <div class="form-row">
            <div class="form-group"><label>Role</label>
              <select id="euRole">
                ${['employee','manager','admin'].map(r=>
                  `<option value="${r}" ${r===u.role?'selected':''}>${r}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label>Department</label>
              <select id="euDept">
                <option value="">None</option>
                ${depts.map(d=>`<option value="${d.id}" ${d.id===u.department_id?'selected':''}>${d.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group"><label>Reports To</label>
            <select id="euManager">
              <option value="">None</option>
              ${managers.map(m=>`<option value="${m.id}" ${m.id===u.manager_id?'selected':''}>${m.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Status</label>
            <select id="euActive">
              <option value="1" ${u.is_active?'selected':''}>Active</option>
              <option value="0" ${!u.is_active?'selected':''}>Inactive</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Update</button>
        </form>
      </div>
    </div>
  `);
}

async function editUser(e, id) {
  e.preventDefault();
  try {
    await API.patch(`/api/admin/users/${id}`, {
      name:          document.getElementById('euName').value,
      role:          document.getElementById('euRole').value,
      department_id: document.getElementById('euDept').value || null,
      manager_id:    document.getElementById('euManager').value || null,
      is_active:     parseInt(document.getElementById('euActive').value)
    });
    document.getElementById('editUserModal').remove();
    renderAdminUsers();
  } catch(err) { alert(err.message); }
}

async function renderAdminDept() {
  try {
    const depts = await API.get('/api/admin/departments');
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Departments</h2></div>
      <div class="grid-2">
        <div class="card">
          <div class="card-title">➕ New Department</div>
          <form onsubmit="addDept(event)">
            <div class="form-group">
              <label>Department Name</label>
              <input type="text" id="deptName" required>
            </div>
            <button type="submit" class="btn btn-primary">Add Department</button>
          </form>
        </div>
        <div class="card">
          <div class="card-title">🏢 All Departments</div>
          ${depts.map(d => `
            <div style="padding:12px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px">
              <strong>${d.name}</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } catch(err) {  }
}

async function addDept(e) {
  e.preventDefault();
  await API.post('/api/admin/departments', { name: document.getElementById('deptName').value });
  renderAdminDept();
}

async function renderAdminReport() {
  const month = new Date().toISOString().slice(0,7);
  try {
    const data = await API.get(`/api/admin/reports/attendance?month=${month}`);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Attendance Report</h2></div>
      <div class="filter-bar">
        <div class="form-group">
          <label>Month</label>
          <input type="month" id="rptMonth" value="${month}" onchange="reloadReport()">
        </div>
      </div>
      <div class="card">
        <div class="table-wrap" id="rptTable">
          ${renderReportTable(data)}
        </div>
      </div>
    `;
  } catch(err) { /* handle */ }
}

function renderReportTable(data) {
  if (!data.length)
    return `<div class="empty-state"><div class="empty-icon">📭</div>No data</div>`;
  return `<table>
    <thead><tr>
      <th>Employee</th><th>Department</th><th>Days Present</th>
      <th>Total Hours</th><th>Late Arrivals</th><th>Half Days</th>
    </tr></thead>
    <tbody>
      ${data.map(r=>`<tr>
        <td><strong>${r.name}</strong><div style="font-size:12px;color:var(--text-muted)">${r.email}</div></td>
        <td>${r.department||'—'}</td>
        <td>${r.days_present||0}</td>
        <td>${r.total_hours||0}h</td>
        <td>${r.late_count||0}</td>
        <td>${r.half_day_count||0}</td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

async function reloadReport() {
  const month = document.getElementById('rptMonth').value;
  const data  = await API.get(`/api/admin/reports/attendance?month=${month}`);
  document.getElementById('rptTable').innerHTML = renderReportTable(data);
}
