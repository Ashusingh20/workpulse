const router = require('express').Router();
const db     = require('../middleware/db');
const { authenticate, authorize } = require('../middleware/auth');

const canManage = [authenticate, authorize('manager', 'admin')];

router.get('/team', ...canManage, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.email, d.name AS department,
            a.check_in, a.check_out, a.total_hours, a.status AS attendance_status
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     LEFT JOIN attendance a ON u.id = a.user_id AND a.date = ?
     WHERE u.manager_id = ? AND u.is_active = 1`,
    [today, req.user.id]
  );
  res.json(rows);
});

router.get('/team/attendance', ...canManage, async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const [rows] = await db.query(
    `SELECT u.name, a.*
     FROM attendance a
     JOIN users u ON a.user_id = u.id
     WHERE u.manager_id = ? AND DATE_FORMAT(a.date,'%Y-%m') = ?
     ORDER BY a.date DESC, u.name`,
    [req.user.id, month]
  );
  res.json(rows);
});

router.get('/leaves/pending', ...canManage, async (req, res) => {
  const [rows] = await db.query(
    `SELECT lr.*, u.name AS employee_name, lt.name AS leave_type, lt.color
     FROM leave_requests lr
     JOIN users u ON lr.user_id = u.id
     JOIN leave_types lt ON lr.leave_type_id = lt.id
     WHERE u.manager_id = ? AND lr.status = 'pending'
     ORDER BY lr.created_at ASC`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/leaves/all', ...canManage, async (req, res) => {
  const [rows] = await db.query(
    `SELECT lr.*, u.name AS employee_name, lt.name AS leave_type, lt.color
     FROM leave_requests lr
     JOIN users u ON lr.user_id = u.id
     JOIN leave_types lt ON lr.leave_type_id = lt.id
     WHERE u.manager_id = ?
     ORDER BY lr.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

router.patch('/leaves/:id/review', ...canManage, async (req, res) => {
  const { status, review_note } = req.body;
  if (!['approved', 'rejected'].includes(status))
    return res.status(400).json({ error: 'Status must be approved or rejected' });

  const [rows] = await db.query(
    `SELECT lr.* FROM leave_requests lr
     JOIN users u ON lr.user_id = u.id
     WHERE lr.id = ? AND u.manager_id = ?`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found' });

  await db.query(
    `UPDATE leave_requests
     SET status = ?, reviewed_by = ?, review_note = ?, reviewed_at = NOW()
     WHERE id = ?`,
    [status, req.user.id, review_note, req.params.id]
  );
  res.json({ message: `Leave ${status}` });
});

router.get('/team/worklogs', ...canManage, async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const [rows] = await db.query(
    `SELECT wl.*, u.name AS employee_name
     FROM work_logs wl
     JOIN users u ON wl.user_id = u.id
     WHERE u.manager_id = ? AND wl.date = ?
     ORDER BY u.name`,
    [req.user.id, date]
  );
  res.json(rows);
});

module.exports = router;
