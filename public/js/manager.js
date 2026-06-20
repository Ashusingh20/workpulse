async function renderTeamPage() {
  try {
    const team = await API.get('/api/manager/team');
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Team Overview — Today</h2></div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon blue">👥</div>
          <div><div class="stat-label">Total Team</div>
               <div class="stat-value">${team.length}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">✅</div>
          <div><div class="stat-label">Present</div>
               <div class="stat-value">${team.filter(m=>m.check_in).length}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon red">❌</div>
          <div><div class="stat-label">Absent</div>
               <div class="stat-value">${team.filter(m=>!m.check_in).length}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon yellow">⏰</div>
          <div><div class="stat-label">Late</div>
               <div class="stat-value">${team.filter(m=>m.attendance_status==='late').length}</div></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">👥 Team Attendance</div>
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Employee</th><th>Department</th><th>Check In</th>
              <th>Check Out</th><th>Hours</th><th>Status</th>
            </tr></thead>
            <tbody>
              ${team.map(m => `
                <tr>
                  <td><strong>${m.name}</strong></td>
                  <td>${m.department || '—'}</td>
                  <td>${formatTime(m.check_in)}</td>
                  <td>${formatTime(m.check_out)}</td>
                  <td>${m.total_hours ? m.total_hours+'h' : '—'}</td>
                  <td>${m.check_in
                        ? `<span class="badge badge-${m.attendance_status||'present'}">${m.attendance_status||'present'}</span>`
                        : '<span class="badge badge-absent">absent</span>'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

async function renderManagerLeaves() {
  try {
    const [pending, all] = await Promise.all([
      API.get('/api/manager/leaves/pending'),
      API.get('/api/manager/leaves/all')
    ]);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Leave Requests</h2></div>
      ${pending.length ? `
        <div class="card" style="margin-bottom:24px">
          <div class="card-title">⏳ Pending Approval (${pending.length})</div>
          ${pending.map(l => `
            <div style="padding:16px;border:1px solid var(--border);border-radius:8px;margin-bottom:12px">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div>
                  <strong>${l.employee_name}</strong>
                  <span style="margin-left:8px" class="badge" style="background:${l.color}20;color:${l.color}">${l.leave_type}</span>
                  <div style="font-size:13px;color:var(--text-muted);margin-top:4px">
                    ${formatDate(l.start_date)} → ${formatDate(l.end_date)} · ${l.total_days} day(s)
                  </div>
                  ${l.reason ? `<div style="font-size:13px;margin-top:4px">${l.reason}</div>` : ''}
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;min-width:200px">
                  <input type="text" id="note_${l.id}" placeholder="Review note (optional)"
                    style="padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:13px">
                  <div style="display:flex;gap:8px">
                    <button class="btn btn-success btn-sm" onclick="reviewLeave(${l.id},'approved')">✓ Approve</button>
                    <button class="btn btn-danger  btn-sm" onclick="reviewLeave(${l.id},'rejected')">✗ Reject</button>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="card" style="margin-bottom:24px">
             <div class="empty-state"><div class="empty-icon">🎉</div>No pending requests</div>
           </div>`}
      <div class="card">
        <div class="card-title">📜 All Leave History</div>
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Employee</th><th>Type</th><th>Dates</th>
              <th>Days</th><th>Status</th><th>Reviewed</th>
            </tr></thead>
            <tbody>
              ${all.map(l => `
                <tr>
                  <td><strong>${l.employee_name}</strong></td>
                  <td>${l.leave_type}</td>
                  <td>${formatDate(l.start_date)} → ${formatDate(l.end_date)}</td>
                  <td>${l.total_days}</td>
                  <td><span class="badge badge-${l.status}">${l.status}</span></td>
                  <td style="font-size:12px;color:var(--text-muted)">${l.reviewed_at ? formatDate(l.reviewed_at) : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

async function reviewLeave(id, status) {
  const note = document.getElementById(`note_${id}`)?.value || '';
  try {
    await API.patch(`/api/manager/leaves/${id}/review`, { status, review_note: note });
    renderManagerLeaves();
  } catch(err) { alert(err.message); }
}

async function renderTeamWorklogs() {
  const dateStr = today();
  try {
    const logs = await API.get(`/api/manager/team/worklogs?date=${dateStr}`);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Team Work Logs</h2></div>
      <div class="filter-bar">
        <div class="form-group">
          <label>Date</label>
          <input type="date" id="twlDate" value="${dateStr}" max="${dateStr}" onchange="loadTeamWorklogs()">
        </div>
      </div>
      <div class="card">
        <div id="twlContent">${renderTeamWlogTable(logs)}</div>
      </div>
    `;
  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

function renderTeamWlogTable(logs) {
  if (!logs.length)
    return `<div class="empty-state"><div class="empty-icon">📭</div>No logs for this date</div>`;
  return `<div class="table-wrap"><table>
    <thead><tr><th>Employee</th><th>Task</th><th>Category</th><th>Hours</th><th>Description</th></tr></thead>
    <tbody>
      ${logs.map(l => `
        <tr>
          <td><strong>${l.employee_name}</strong></td>
          <td>${l.task_title}</td>
          <td>${l.category || '—'}</td>
          <td><strong>${l.hours_spent}h</strong></td>
          <td style="font-size:13px;color:var(--text-muted)">${l.description || '—'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

async function loadTeamWorklogs() {
  const date = document.getElementById('twlDate').value;
  const logs = await API.get(`/api/manager/team/worklogs?date=${date}`);
  document.getElementById('twlContent').innerHTML = renderTeamWlogTable(logs);
}
