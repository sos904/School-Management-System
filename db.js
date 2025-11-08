const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(
  require("electron").app.getPath("userData"),
  "school.db"
);
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Failed to connect to SQLite:", err.message);
  } else {
    console.log("Connected to SQLite database");
  }
});

db.serialize(() => {
  // Create Departments table
  db.run(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    )
  `);

  // Create Classes table
  db.run(`
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      department_id INTEGER,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  // Create Students table
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      gender TEXT,
      date_of_birth TEXT,
      class_id INTEGER,
      department_id INTEGER,
      address TEXT,
      parent_name TEXT,
      parent_phone TEXT,
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  // Populate departments
  db.get("SELECT COUNT(*) AS count FROM departments", (err, row) => {
    if (row.count === 0) {
      db.run("INSERT INTO departments (name) VALUES (?)", ["Pre School"]);
      db.run("INSERT INTO departments (name) VALUES (?)", ["Primary"]);
    }
  });

  // Populate classes
  db.get("SELECT COUNT(*) AS count FROM classes", (err, row) => {
    if (row.count === 0) {
      const classes = [
        { name: "Creche", department_id: 1 },
        { name: "Nursery 1", department_id: 1 },
        { name: "Nursery 2", department_id: 1 },
        { name: "Nursery 3", department_id: 1 },
        { name: "KG 1", department_id: 1 },
        { name: "KG 2", department_id: 1 },
        { name: "Class 1", department_id: 2 },
        { name: "Class 2", department_id: 2 },
        { name: "Class 3", department_id: 2 },
      ];
      classes.forEach((cls) => {
        db.run("INSERT INTO classes (name, department_id) VALUES (?, ?)", [
          cls.name,
          cls.department_id,
        ]);
      });
    }
  });
});

module.exports = db;
