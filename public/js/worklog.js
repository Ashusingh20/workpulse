async function renderWorklogPage() {
  const todayStr = today();
  try {
    const logs = await API.get(`/api/worklog?date=${todayStr}`);
    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Work Log</h2></div>
      <div class="grid-2">
        <div class="card">
          <div class="card-title">➕ Add Work Log</div>
          <form onsubmit="submitWorklog(event)">
            <div class="form-group">
              <label>Date</label>
              <input type="date" id="wlDate" value="${todayStr}" max="${todayStr}">
            </div>
            <div class="form-group">
              <label>Task Title *</label>
              <input type="text" id="wlTitle" placeholder="What did you work on?" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Hours Spent *</label>
                <input type="number" id="wlHours" min="0.5" max="12" step="0.5" required>
              </div>
              <div class="form-group">
                <label>Category</label>
                <select id="wlCategory">
                  <option value="">Select...</option>
                  <option>Development</option><option>Design</option>
                  <option>Meeting</option><option>Review</option>
                  <option>Research</option><option>Support</option><option>Other</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea id="wlDesc" rows="3" placeholder="Details..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Save Log</button>
          </form>
        </div>
        <div class="card">
          <div class="card-title">📋 Logs</div>
          <div class="filter-bar">
            <div class="form-group" style="min-width:0;flex:1">
              <label>Date</label>
              <input type="date" id="wlFilterDate" value="${todayStr}"
                onchange="loadLogs()">
            </div>
          </div>
          <div id="logsContainer">${renderLogs(logs)}</div>
        </div>
      </div>
    `;
  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

function renderLogs(logs) {
  if (!logs.length)
    return `<div class="empty-state"><div class="empty-icon">📭</div>No logs for this date</div>`;
  return logs.map(l => `
    <div style="padding:14px;border:1px solid var(--border);border-radius:8px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <strong>${l.task_title}</strong>
          ${l.category ? `<span style="margin-left:8px;font-size:12px;color:var(--text-muted)">${l.category}</span>` : ''}
          <div style="font-size:13px;color:var(--text-muted);margin-top:2px">${l.description || ''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:700;color:var(--primary)">${l.hours_spent}h</span>
          <button class="btn btn-sm btn-danger btn-icon" onclick="deleteLog(${l.id})">🗑</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function submitWorklog(e) {
  e.preventDefault();
  try {
    await API.post('/api/worklog', {
      task_title:   document.getElementById('wlTitle').value,
      description:  document.getElementById('wlDesc').value,
      hours_spent:  parseFloat(document.getElementById('wlHours').value),
      category:     document.getElementById('wlCategory').value,
      date:         document.getElementById('wlDate').value
    });
    document.getElementById('wlTitle').value = '';
    document.getElementById('wlHours').value = '';
    document.getElementById('wlDesc').value  = '';
    await loadLogs();
  } catch(err) { alert(err.message); }
}

async function loadLogs() {
  const date = document.getElementById('wlFilterDate').value;
  const logs = await API.get(`/api/worklog?date=${date}`);
  document.getElementById('logsContainer').innerHTML = renderLogs(logs);
}

async function deleteLog(id) {
  if (!confirm('Delete this log?')) return;
  await API.delete(`/api/worklog/${id}`);
  await loadLogs();
}
