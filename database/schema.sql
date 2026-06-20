CREATE DATABASE IF NOT EXISTS workpulse;
USE workpulse;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('employee', 'manager', 'admin') DEFAULT 'employee',
  department_id INT,
  manager_id INT,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE TABLE attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  date DATE NOT NULL,
  check_in DATETIME,
  check_out DATETIME,
  total_hours DECIMAL(5,2),
  status ENUM('present', 'absent', 'half_day', 'late') DEFAULT 'present',
  notes TEXT,
  UNIQUE KEY unique_attendance (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE work_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  date DATE NOT NULL,
  task_title VARCHAR(255) NOT NULL,
  description TEXT,
  hours_spent DECIMAL(4,2) NOT NULL,
  category VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE leave_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  max_days_per_year INT DEFAULT 0,
  color VARCHAR(20) DEFAULT '#666'
);

CREATE TABLE leave_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  leave_type_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days INT NOT NULL,
  reason TEXT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  reviewed_by INT,
  review_note TEXT,
  reviewed_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (leave_type_id) REFERENCES leave_types(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);


INSERT INTO departments (name) VALUES ('Engineering'), ('HR'), ('Finance'), ('Operations');

INSERT INTO leave_types (name, max_days_per_year, color) VALUES
  ('Annual Leave', 21, '#4CAF50'),
  ('Sick Leave', 10, '#f44336'),
  ('Casual Leave', 7, '#2196F3'),
  ('Maternity Leave', 90, '#E91E63'),
  ('Unpaid Leave', 0, '#9E9E9E');

INSERT INTO users (name, email, password, role, department_id) VALUES
  ('Super Admin', 'admin@workpulse.com',
   '$2b$10$rGkLp3fXm1Q8vN2eK7wYxeZq9nP4dL6mC5sA0tB1uF8yH3jI2oE4a',
   'admin', 1);
