async function checkIn() {
  try {
    await API.post('/api/attendance/checkin');
    navigate('dashboard');
  } catch(err) { alert(err.message); }
}

async function checkOut() {
  try {
    await API.post('/api/attendance/checkout');
    navigate('dashboard');
  } catch(err) { alert(err.message); }
}

async function renderAttendancePage() {
  const month = new Date().toISOString().slice(0, 7);
  try {
    const records = await API.get(`/api/attendance/history?month=${month}`);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header">
        <h2>My Attendance</h2>
      </div>
      <div class="filter-bar">
        <div class="form-group">
          <label>Month</label>
          <input type="month" id="attMonth" value="${month}" onchange="loadAttendanceHistory()">
        </div>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Date</th><th>Check In</th><th>Check Out</th>
              <th>Total Hours</th><th>Status</th>
            </tr></thead>
            <tbody id="attTableBody">
              ${renderAttRows(records)}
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

function renderAttRows(records) {
  if (!records.length)
    return `<tr><td colspan="5"><div class="empty-state">
              <div class="empty-icon">📭</div>No records found</div></td></tr>`;
  return records.map(r => `
    <tr>
      <td><strong>${formatDate(r.date)}</strong></td>
      <td>${formatTime(r.check_in)}</td>
      <td>${formatTime(r.check_out)}</td>
      <td>${r.total_hours ? r.total_hours + 'h' : '—'}</td>
<td>
   <span class="badge badge-${r.arrival_status}">
      ${r.arrival_status}
   </span>
   <br>
   <span class="badge badge-${r.work_status}">
      ${r.work_status.replace('_',' ')}
   </span>
</td>    </tr>
  `).join('');
}

async function loadAttendanceHistory() {
  const month = document.getElementById('attMonth').value;
  const records = await API.get(`/api/attendance/history?month=${month}`);
  document.getElementById('attTableBody').innerHTML = renderAttRows(records);
}
