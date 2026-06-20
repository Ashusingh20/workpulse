const router = require('express').Router();
const db     = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

router.get('/types', authenticate, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM leave_types');
  res.json(rows);
});

router.post('/apply', authenticate, async (req, res) => {
  const { leave_type_id, start_date, end_date, reason } = req.body;

  const start = new Date(start_date), end = new Date(end_date);
  const total_days = Math.ceil((end - start) / 86400000) + 1;

  const [overlap] = await db.query(
    `SELECT id FROM leave_requests
     WHERE user_id = ? AND status != 'rejected'
     AND NOT (end_date < ? OR start_date > ?)`,
    [req.user.id, start_date, end_date]
  );
  if (overlap.length)
    return res.status(400).json({ error: 'Overlapping leave request exists' });

  const [result] = await db.query(
    `INSERT INTO leave_requests (user_id, leave_type_id, start_date, end_date, total_days, reason)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, leave_type_id, start_date, end_date, total_days, reason]
  );
  res.json({ id: result.insertId, message: 'Leave application submitted' });
});

router.get('/my', authenticate, async (req, res) => {
  const [rows] = await db.query(
    `SELECT lr.*, lt.name AS leave_type, lt.color,
            u.name AS reviewer_name
     FROM leave_requests lr
     JOIN leave_types lt ON lr.leave_type_id = lt.id
     LEFT JOIN users u ON lr.reviewed_by = u.id
     WHERE lr.user_id = ?
     ORDER BY lr.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/balance', authenticate, async (req, res) => {
  const year = new Date().getFullYear();
  const [rows] = await db.query(
    `SELECT lt.id, lt.name, lt.color, lt.max_days_per_year,
            COALESCE(SUM(CASE WHEN lr.status='approved' THEN lr.total_days ELSE 0 END),0) AS used
     FROM leave_types lt
     LEFT JOIN leave_requests lr
       ON lt.id = lr.leave_type_id AND lr.user_id = ? AND YEAR(lr.start_date) = ?
     GROUP BY lt.id`,
    [req.user.id, year]
  );
  res.json(rows);
});

router.delete('/:id', authenticate, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM leave_requests WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  if (rows[0].status !== 'pending')
    return res.status(400).json({ error: 'Can only cancel pending requests' });

  await db.query('DELETE FROM leave_requests WHERE id = ?', [req.params.id]);
  res.json({ message: 'Cancelled' });
});

module.exports = router;
