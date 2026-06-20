async function renderLeavePage() {
  try {
    const [types, myLeaves, balance] = await Promise.all([
      API.get('/api/leave/types'),
      API.get('/api/leave/my'),
      API.get('/api/leave/balance')
    ]);

    document.getElementById('mainContent').innerHTML = `
      <div class="page-header"><h2>Leave Management</h2></div>

      <div class="leave-balance-grid">
        ${balance.map(b => `
          <div class="leave-balance-item" style="border-color:${b.color}20">
            <div class="lb-type" style="color:${b.color}">${b.name}</div>
            <div class="lb-used" style="color:${b.color}">${(b.max_days_per_year - b.used) || 0}</div>
            <div class="lb-total">${b.used} used of ${b.max_days_per_year}</div>
            <div class="leave-progress">
              <div class="leave-progress-bar"
                style="width:${b.max_days_per_year ? Math.min(100,(b.used/b.max_days_per_year)*100) : 0}%;
                       background:${b.color}"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">📋 Apply for Leave</div>
          <form onsubmit="submitLeave(event)">
            <div class="form-group">
              <label>Leave Type *</label>
              <select id="leaveType" required>
                <option value="">Select type...</option>
                ${types.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Start Date *</label>
                <input type="date" id="leaveStart" min="${today()}" required>
              </div>
              <div class="form-group">
                <label>End Date *</label>
                <input type="date" id="leaveEnd" min="${today()}" required>
              </div>
            </div>
            <div id="leaveDaysPreview" style="font-size:13px;color:var(--primary);margin:-8px 0 12px;font-weight:600"></div>
            <div class="form-group">
              <label>Reason</label>
              <textarea id="leaveReason" rows="3" placeholder="Reason for leave..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Application</button>
          </form>
        </div>

        <div class="card">
          <div class="card-title">📜 My Leave History</div>
          <div id="leaveHistoryList">
            ${renderLeaveList(myLeaves)}
          </div>
        </div>
      </div>
    `;


    ['leaveStart','leaveEnd'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        const s = document.getElementById('leaveStart').value;
        const e = document.getElementById('leaveEnd').value;
        if (s && e) {
          const days = Math.ceil((new Date(e)-new Date(s))/86400000) + 1;
          document.getElementById('leaveDaysPreview').textContent =
            days > 0 ? `${days} day${days>1?'s':''} requested` : '';
        }
      });
    });

  } catch(err) {
    document.getElementById('mainContent').innerHTML =
      `<div class="card"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

function renderLeaveList(leaves) {
  if (!leaves.length)
    return `<div class="empty-state"><div class="empty-icon">📭</div>No leave requests yet</div>`;
  return leaves.map(l => `
    <div style="padding:14px;border:1px solid var(--border);border-radius:8px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <strong style="color:${l.color}">${l.leave_type}</strong>
          <div style="font-size:13px;color:var(--text-muted);margin-top:2px">
            ${formatDate(l.start_date)} → ${formatDate(l.end_date)}
            <span style="margin-left:6px">(${l.total_days} day${l.total_days>1?'s':''})</span>
          </div>
          ${l.reason ? `<div style="font-size:13px;margin-top:4px">${l.reason}</div>` : ''}
          ${l.review_note ? `<div style="font-size:12px;color:var(--text-muted);margin-top:2px">Note: ${l.review_note}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
          <span class="badge badge-${l.status}">${l.status}</span>
          ${l.status==='pending' ? `<button class="btn btn-sm btn-danger" onclick="cancelLeave(${l.id})">Cancel</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

async function submitLeave(e) {
  e.preventDefault();
  try {
    await API.post('/api/leave/apply', {
      leave_type_id: document.getElementById('leaveType').value,
      start_date:    document.getElementById('leaveStart').value,
      end_date:      document.getElementById('leaveEnd').value,
      reason:        document.getElementById('leaveReason').value
    });
    alert('Leave application submitted!');
    renderLeavePage();
  } catch(err) { alert(err.message); }
}

async function cancelLeave(id) {
  if (!confirm('Cancel this leave request?')) return;
  await API.delete(`/api/leave/${id}`);
  renderLeavePage();
}
