const bcrypt = require("bcrypt");
const db = require("./middleware/db");

async function seed() {
  try {
    console.log("🌱 Seeding WorkPulse DB...");

    
    await db.query("DELETE FROM work_logs");
    await db.query("DELETE FROM leave_requests");
    await db.query("DELETE FROM attendance");
    await db.query("DELETE FROM users");
    await db.query("DELETE FROM departments");

  
    await db.query(`
      INSERT INTO departments (name)
      VALUES ('Engineering'), ('HR'), ('Finance'), ('Operations')
    `);

    const [deptRows] = await db.query("SELECT * FROM departments");

    const deptMap = {};
    deptRows.forEach(d => {
      deptMap[d.name] = d.id;
    });

    console.log("✅ Departments seeded");

    const hash = await bcrypt.hash("123456", 10);

    const users = [
      {
        name: "Super Admin",
        email: "admin@workpulse.com",
        role: "admin",
        department: "Engineering",
        manager_id: null
      },
      {
        name: "Manager One",
        email: "manager@workpulse.com",
        role: "manager",
        department: "Engineering",
        manager_id: null
      },
      {
        name: "Employee A",
        email: "empA@workpulse.com",
        role: "employee",
        department: "Engineering",
        manager_id: 2
      },
      {
        name: "Employee B",
        email: "empB@workpulse.com",
        role: "employee",
        department: "Engineering",
        manager_id: 2
      }
    ];

    const userIds = [];

    for (let u of users) {
      const [res] = await db.query(
        `INSERT INTO users (name, email, password, role, department_id, manager_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          u.name,
          u.email,
          hash,
          u.role,
          deptMap[u.department],
          u.manager_id
        ]
      );

      userIds.push(res.insertId);
    }

    console.log("✅ Users seeded");

    const today = new Date();

    function makeTime(hour, min) {
      const d = new Date(today);
      d.setHours(hour, min, 0, 0);
      return d;
    }

    const attendance = [
      {
        user_id: userIds[2],
        date: today.toISOString().slice(0, 10),
        check_in: makeTime(9, 0),
        check_out: makeTime(18, 0),
        total_hours: 9,
        status: "present",
        arrival_status: "present",
        work_status: "full_day"
      },

      {
        user_id: userIds[3],
        date: today.toISOString().slice(0, 10),
        check_in: makeTime(14, 30), 
        check_out: makeTime(18, 30),
        total_hours: 4,
        status: "half_day",
        arrival_status: "late",
        work_status: "half_day"
      }
    ];

    for (let a of attendance) {
      await db.query(
        `INSERT INTO attendance 
        (user_id, date, check_in, check_out, total_hours, status, arrival_status, work_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.user_id,
          a.date,
          a.check_in,
          a.check_out,
          a.total_hours,
          a.status,
          a.arrival_status,
          a.work_status
        ]
      );
    }

    console.log("✅ Attendance seeded");

    await db.query(`
      INSERT INTO work_logs 
      (user_id, date, task_title, description, hours_spent, category)
      VALUES 
      (${userIds[2]}, CURDATE(), 'API Development', 'Built attendance API', 4.5, 'Backend'),
      (${userIds[3]}, CURDATE(), 'Bug Fixing', 'Fixed UI issues', 3.0, 'Frontend')
    `);

    console.log("✅ Work logs seeded");

    console.log("🎉 Seed completed successfully!");
    process.exit(0);

  } catch (err) {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  }
}

seed();