const router = require('express').Router();
const db     = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, async (req, res) => {
  const { task_title, description, hours_spent, category, date } = req.body;
  const logDate = date || new Date().toISOString().slice(0, 10);

  const [result] = await db.query(
    `INSERT INTO work_logs (user_id, date, task_title, description, hours_spent, category)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, logDate, task_title, description, hours_spent, category]
  );
  res.json({ id: result.insertId, message: 'Work log added' });
});

router.get('/', authenticate, async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const [rows] = await db.query(
    'SELECT * FROM work_logs WHERE user_id = ? AND date = ? ORDER BY created_at DESC',
    [req.user.id, date]
  );
  res.json(rows);
});

router.get('/week', authenticate, async (req, res) => {
  const [rows] = await db.query(
    `SELECT date, SUM(hours_spent) AS total_hours, COUNT(*) AS task_count
     FROM work_logs
     WHERE user_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
     GROUP BY date ORDER BY date`,
    [req.user.id]
  );
  res.json(rows);
});

router.delete('/:id', authenticate, async (req, res) => {
  await db.query(
    'DELETE FROM work_logs WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]
  );
  res.json({ message: 'Deleted' });
});

module.exports = router;
