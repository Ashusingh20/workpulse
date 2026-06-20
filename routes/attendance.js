const router = require('express').Router();
const db     = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

router.post('/checkin', authenticate, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const now   = new Date();

  const [existing] = await db.query(
    'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
    [req.user.id, today]
  );
  if (existing.length)
    return res.status(400).json({ error: 'Already checked in today' });

 const totalMinutes = now.getHours() * 60 + now.getMinutes();

let arrival_status = 'present';

if (totalMinutes >= 14 * 60 && totalMinutes < 16 * 60) {
  arrival_status = 'half_day';
} else if (totalMinutes >= 16 * 60) {
  arrival_status = 'late';
}
  await db.query(
  `INSERT INTO attendance
   (user_id, date, check_in, arrival_status)
   VALUES (?, ?, ?, ?)`,
  [req.user.id, today, now, arrival_status]
);
res.json({
  message: 'Checked in',
  time: now,
  arrival_status
});});

router.post('/checkout', authenticate, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const now   = new Date();

  const [rows] = await db.query(
    'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
    [req.user.id, today]
  );
  if (!rows.length)  return res.status(400).json({ error: 'Not checked in today' });
  if (rows[0].check_out) return res.status(400).json({ error: 'Already checked out' });

  const checkIn = new Date(rows[0].check_in);
  const totalHours = ((now - checkIn) / 3600000).toFixed(2);
const work_status = totalHours < 4 ? 'half_day' : 'full_day';
  await db.query(
  `UPDATE attendance
   SET check_out = ?, total_hours = ?, work_status = ?
   WHERE id = ?`,
  [now, totalHours, work_status, rows[0].id]
);
  res.json({ message: 'Checked out', time: now, totalHours });
});

router.get('/today', authenticate, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [rows] = await db.query(
    'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
    [req.user.id, today]
  );
  res.json(rows[0] || null);
});

router.get('/history', authenticate, async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const [rows] = await db.query(
    `SELECT * FROM attendance
     WHERE user_id = ? AND DATE_FORMAT(date,'%Y-%m') = ?
     ORDER BY date DESC`,
    [req.user.id, month]
  );
  res.json(rows);
});

router.get('/summary', authenticate, async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const [rows] = await db.query(
  `SELECT
     COUNT(*) AS total_days,
     SUM(arrival_status='present') AS present,
     SUM(arrival_status='late') AS late,
     SUM(work_status='half_day') AS half_day,
     ROUND(SUM(total_hours),2) AS total_hours
   FROM attendance
   WHERE user_id = ? AND DATE_FORMAT(date,'%Y-%m') = ?`,
  [req.user.id, month]
);
  res.json(rows[0]);
});

module.exports = router;
