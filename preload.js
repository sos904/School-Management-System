try {
  const { contextBridge } = require("electron");
  const path = require("path");

  console.log("✅ Preload script loaded from:", __dirname);

  let db;
  try {
    // ✅ Do NOT redeclare db here
    const dbPath = path.join(__dirname, "database.js");
    db = require(dbPath); // assign to the outer variable
    console.log("✅ Database module loaded");
  } catch (error) {
    console.error("❌ Failed to load database.js:", error);
  }

  contextBridge.exposeInMainWorld("api", {
    login: async ({ username, password }) => {
      console.log("Login attempt:", username);
      if (username === "admin" && password === "1234") {
        return { success: true, user: { username } };
      } else {
        return { success: false, message: "Invalid credentials" };
      }
    },

    getStudents: async () =>
      new Promise((resolve, reject) => {
        if (!db) {
          console.error("❌ DB not loaded in getStudents()");
          return reject({ success: false, message: "DB not loaded" });
        }

        db.all(
          `SELECT s.*, c.name AS className, d.name AS departmentName
           FROM students s
           LEFT JOIN classes c ON s.class_id = c.id
           LEFT JOIN departments d ON s.department_id = d.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, students: rows });
          }
        );
      }),
    getDepartments: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(`SELECT * FROM departments`, [], (err, rows) => {
          if (err) reject({ success: false, message: err.message });
          else resolve({ success: true, departments: rows });
        });
      }),
    getClasses: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(`SELECT * FROM classes`, [], (err, rows) => {
          if (err) reject({ success: false, message: err.message });
          else resolve({ success: true, classes: rows });
        });
      }),
    addStudent: async (student) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        const {
          name,
          gender,
          date_of_birth,
          class_id,
          department_id,
          address,
          parent_name,
          parent_phone,
        } = student;
        db.run(
          `INSERT INTO students (name, gender, date_of_birth, class_id, department_id, address, parent_name, parent_phone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            name,
            gender,
            date_of_birth,
            class_id,
            department_id,
            address,
            parent_name,
            parent_phone,
          ],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, id: this.lastID });
          }
        );
      }),
    updateStudent: async (student) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        const {
          id,
          name,
          gender,
          date_of_birth,
          class_id,
          department_id,
          address,
          parent_name,
          parent_phone,
        } = student;
        db.run(
          `UPDATE students
           SET name = ?, gender = ?, date_of_birth = ?, class_id = ?, department_id = ?, address = ?, parent_name = ?, parent_phone = ?
           WHERE id = ?`,
          [
            name,
            gender,
            date_of_birth,
            class_id,
            department_id,
            address,
            parent_name,
            parent_phone,
            id,
          ],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else if (this.changes === 0)
              reject({ success: false, message: "Student not found" });
            else resolve({ success: true });
          }
        );
      }),
    deleteStudent: async (id) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(`DELETE FROM students WHERE id = ?`, [id], function (err) {
          if (err) reject({ success: false, message: err.message });
          else if (this.changes === 0)
            reject({ success: false, message: "Student not found" });
          else resolve({ success: true });
        });
      }),
    getDepartmentFees: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT df.department_id, df.amount, d.name AS departmentName
           FROM department_fees df
           JOIN departments d ON df.department_id = d.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, departmentFees: rows });
          }
        );
      }),
    setDepartmentFee: async ({ department_id, amount }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `INSERT OR REPLACE INTO department_fees (department_id, amount) VALUES (?, ?)`,
          [department_id, amount],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true });
          }
        );
      }),
    getPayments: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT sp.*, s.name, c.name AS className, d.name AS departmentName
           FROM student_payments sp
           JOIN students s ON sp.student_id = s.id
           JOIN classes c ON s.class_id = c.id
           JOIN departments d ON s.department_id = d.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, payments: rows });
          }
        );
      }),
    addPayment: async ({ student_id, amount_paid, payment_date }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `INSERT INTO student_payments (student_id, amount_paid, payment_date)
           VALUES (?, ?, ?)`,
          [student_id, amount_paid, payment_date],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, id: this.lastID });
          }
        );
      }),
    promoteStudent: async ({ student_id, new_class_id }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `UPDATE students
           SET class_id = ?, department_id = (SELECT department_id FROM classes WHERE id = ?)
           WHERE id = ?`,
          [new_class_id, new_class_id, student_id],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else if (this.changes === 0)
              reject({ success: false, message: "Student or class not found" });
            else resolve({ success: true });
          }
        );
      }),
    getTeachers: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT t.*, d.name AS departmentName
           FROM teachers t
           LEFT JOIN departments d ON t.department_id = d.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, teachers: rows });
          }
        );
      }),
    addTeacher: async (teacher) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        const {
          name,
          gender,
          date_of_birth,
          department_id,
          phone_number,
          address,
        } = teacher;
        db.run(
          `INSERT INTO teachers (name, gender, date_of_birth, department_id, phone_number, address)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [name, gender, date_of_birth, department_id, phone_number, address],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, id: this.lastID });
          }
        );
      }),
    updateTeacher: async (teacher) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        const {
          id,
          name,
          gender,
          date_of_birth,
          department_id,
          phone_number,
          address,
        } = teacher;
        db.run(
          `UPDATE teachers
           SET name = ?, gender = ?, date_of_birth = ?, department_id = ?, phone_number = ?, address = ?
           WHERE id = ?`,
          [
            name,
            gender,
            date_of_birth,
            department_id,
            phone_number,
            address,
            id,
          ],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else if (this.changes === 0)
              reject({ success: false, message: "Teacher not found" });
            else resolve({ success: true });
          }
        );
      }),
    deleteTeacher: async (id) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(`DELETE FROM teachers WHERE id = ?`, [id], function (err) {
          if (err) reject({ success: false, message: err.message });
          else if (this.changes === 0)
            reject({ success: false, message: "Teacher not found" });
          else resolve({ success: true });
        });
      }),
    getCanteenPayments: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT cp.*, s.name, c.name AS className, d.name AS departmentName
           FROM canteen_payments cp
           JOIN students s ON cp.student_id = s.id
           JOIN classes c ON s.class_id = c.id
           JOIN departments d ON s.department_id = d.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, payments: rows });
          }
        );
      }),
    addCanteenPayment: async ({ student_id, amount_paid, payment_date }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `INSERT INTO canteen_payments (student_id, amount_paid, payment_date)
           VALUES (?, ?, ?)`,
          [student_id, amount_paid, payment_date],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, id: this.lastID });
          }
        );
      }),
    getSubjects: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT s.*, c.name AS className
           FROM subjects s
           JOIN classes c ON s.class_id = c.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, subjects: rows });
          }
        );
      }),
    addSubject: async ({ name, class_id }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `INSERT INTO subjects (name, class_id)
           VALUES (?, ?)`,
          [name, class_id],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, id: this.lastID });
          }
        );
      }),
    updateSubject: async ({ id, name, class_id }) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `UPDATE subjects
           SET name = ?, class_id = ?
           WHERE id = ?`,
          [name, class_id, id],
          function (err) {
            if (err) reject({ success: false, message: err.message });
            else if (this.changes === 0)
              reject({ success: false, message: "Subject not found" });
            else resolve({ success: true });
          }
        );
      }),
    deleteSubject: async (id) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(`DELETE FROM subjects WHERE id = ?`, [id], function (err) {
          if (err) reject({ success: false, message: "err.message" });
          else if (this.changes === 0)
            reject({ success: false, message: "Subject not found" });
          else resolve({ success: true });
        });
      }),
    getTerminalReports: async () =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT tr.*, s.name AS studentName, c.name AS className
           FROM terminal_reports tr
           JOIN students s ON tr.student_id = s.id
           JOIN classes c ON tr.class_id = c.id`,
          [],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, reports: rows });
          }
        );
      }),
    getTerminalReportSubjects: async (reportId) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT trs.*, sub.name AS subjectName
           FROM terminal_report_subjects trs
           JOIN subjects sub ON trs.subject_id = sub.id
           WHERE trs.report_id = ?`,
          [reportId],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, subjects: rows });
          }
        );
      }),
    getSubjectsByClass: async (classId) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.all(
          `SELECT * FROM subjects WHERE class_id = ?`,
          [classId],
          (err, rows) => {
            if (err) reject({ success: false, message: err.message });
            else resolve({ success: true, subjects: rows });
          }
        );
      }),
    addTerminalReport: async (report, subjects) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `INSERT INTO terminal_reports (
            student_id, class_id, term, position, vacation_date, reopening_date,
            promoted_to, conduct, interest, class_teacher_remarks, head_teacher_remarks,
            raw_score, average_mark, performance_grade
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            report.student_id,
            report.class_id,
            report.term,
            report.position,
            report.vacation_date,
            report.reopening_date,
            report.promoted_to,
            report.conduct,
            report.interest,
            report.class_teacher_remarks,
            report.head_teacher_remarks,
            report.raw_score,
            report.average_mark,
            report.performance_grade,
          ],
          function (err) {
            if (err) return reject({ success: false, message: err.message });
            const reportId = this.lastID;
            const stmt = db.prepare(
              `INSERT INTO terminal_report_subjects (
                report_id, subject_id, cat_score, exam_score, total_score, grade
              ) VALUES (?, ?, ?, ?, ?, ?)`
            );
            subjects.forEach((sub) => {
              stmt.run(
                [
                  reportId,
                  sub.subject_id,
                  sub.cat_score,
                  sub.exam_score,
                  sub.total_score,
                  sub.grade,
                ],
                (err) => {
                  if (err)
                    return reject({ success: false, message: err.message });
                }
              );
            });
            stmt.finalize((err) => {
              if (err) reject({ success: false, message: err.message });
              else resolve({ success: true, id: reportId });
            });
          }
        );
      }),
    updateTerminalReport: async (report, subjects) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `UPDATE terminal_reports
           SET student_id = ?, class_id = ?, term = ?, position = ?, vacation_date = ?,
               reopening_date = ?, promoted_to = ?, conduct = ?, interest = ?,
               class_teacher_remarks = ?, head_teacher_remarks = ?, raw_score = ?,
               average_mark = ?, performance_grade = ?
           WHERE id = ?`,
          [
            report.student_id,
            report.class_id,
            report.term,
            report.position,
            report.vacation_date,
            report.reopening_date,
            report.promoted_to,
            report.conduct,
            report.interest,
            report.class_teacher_remarks,
            report.head_teacher_remarks,
            report.raw_score,
            report.average_mark,
            report.performance_grade,
            report.id,
          ],
          function (err) {
            if (err) return reject({ success: false, message: err.message });
            if (this.changes === 0)
              return reject({ success: false, message: "Report not found" });
            db.run(
              `DELETE FROM terminal_report_subjects WHERE report_id = ?`,
              [report.id],
              (err) => {
                if (err)
                  return reject({ success: false, message: err.message });
                const stmt = db.prepare(
                  `INSERT INTO terminal_report_subjects (
                  report_id, subject_id, cat_score, exam_score, total_score, grade
                ) VALUES (?, ?, ?, ?, ?, ?)`
                );
                subjects.forEach((sub) => {
                  stmt.run(
                    [
                      report.id,
                      sub.subject_id,
                      sub.cat_score,
                      sub.exam_score,
                      sub.total_score,
                      sub.grade,
                    ],
                    (err) => {
                      if (err)
                        return reject({ success: false, message: err.message });
                    }
                  );
                });
                stmt.finalize((err) => {
                  if (err) reject({ success: false, message: err.message });
                  else resolve({ success: true });
                });
              }
            );
          }
        );
      }),
    deleteTerminalReport: async (id) =>
      new Promise((resolve, reject) => {
        if (!db) return reject({ success: false, message: "DB not loaded" });
        db.run(
          `DELETE FROM terminal_report_subjects WHERE report_id = ?`,
          [id],
          (err) => {
            if (err) return reject({ success: false, message: err.message });
            db.run(
              `DELETE FROM terminal_reports WHERE id = ?`,
              [id],
              function (err) {
                if (err)
                  return reject({ success: false, message: err.message });
                if (this.changes === 0)
                  return reject({
                    success: false,
                    message: "Report not found",
                  });
                resolve({ success: true });
              }
            );
          }
        );
      }),
  });

  console.log("✅ API exposed successfully");
} catch (error) {
  console.error("❌ Preload script error:", error);
}
