const router = require('express').Router();
const bcrypt = require('bcrypt');
const db     = require('../middleware/db');
const { authenticate, authorize } = require('../middleware/auth');

const adminOnly = [authenticate, authorize('admin')];

router.get('/users', ...adminOnly, async (req, res) => {
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active,
            d.name AS department, m.name AS manager_name
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     LEFT JOIN users m ON u.manager_id = m.id
     ORDER BY u.name`
  );
  res.json(rows);
});

router.post('/users', ...adminOnly, async (req, res) => {
  const { name, email, password, role, department_id, manager_id } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    `INSERT INTO users (name, email, password, role, department_id, manager_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, email, hashed, role, department_id, manager_id || null]
  );
  res.json({ id: result.insertId, message: 'User created' });
});

router.patch('/users/:id', ...adminOnly, async (req, res) => {
  const { name, role, department_id, manager_id, is_active } = req.body;
  await db.query(
    `UPDATE users SET name=?, role=?, department_id=?, manager_id=?, is_active=?
     WHERE id=?`,
    [name, role, department_id, manager_id || null, is_active, req.params.id]
  );
  res.json({ message: 'User updated' });
});

router.get('/departments', ...adminOnly, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM departments');
  res.json(rows);
});

router.post('/departments', ...adminOnly, async (req, res) => {
  const { name } = req.body;
  const [result] = await db.query('INSERT INTO departments (name) VALUES (?)', [name]);
  res.json({ id: result.insertId, message: 'Department created' });
});

router.get('/reports/attendance', ...adminOnly, async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const [rows] = await db.query(
  `SELECT u.name, u.email, d.name AS department,
          COUNT(a.id) AS days_present,
          ROUND(SUM(a.total_hours),2) AS total_hours,
         SUM(a.arrival_status='late') AS late_count,
SUM(a.work_status='half_day') AS half_day_count
   FROM users u
   LEFT JOIN departments d ON u.department_id = d.id
   LEFT JOIN attendance a ON u.id = a.user_id
        AND DATE_FORMAT(a.date,'%Y-%m') = ?
   WHERE u.is_active = 1
   AND u.role IN ('employee', 'manager')
   GROUP BY u.id
   ORDER BY u.name`,
  [month]
);
  res.json(rows);
});

router.get('/managers', ...adminOnly, async (req, res) => {
  const [rows] = await db.query(`
    SELECT id, name, role
    FROM users
    WHERE role IN ('admin', 'manager')
    AND is_active = 1
  `);

  res.json(rows);
});
module.exports = router;
