// database.js
const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");

let dbPath;

// ✅ Safely determine database path for both dev and production
if (process.env.USER_DATA_PATH) {
  dbPath = path.join(process.env.USER_DATA_PATH, "school.db");
} else {
  // Development fallback
  dbPath = path.join(__dirname, "school.db");
}

// Ensure directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("❌ Failed to connect to SQLite:", err.message);
  } else {
    console.log("✅ Connected to SQLite database at:", dbPath);
  }
});
db.serialize(() => {
  // Existing tables
  db.run(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      department_id INTEGER,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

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

  db.run(`
    CREATE TABLE IF NOT EXISTS department_fees (
      department_id INTEGER PRIMARY KEY,
      amount INTEGER NOT NULL,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS student_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      amount_paid INTEGER NOT NULL,
      payment_date TEXT NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      gender TEXT,
      date_of_birth TEXT,
      department_id INTEGER,
      phone_number TEXT,
      address TEXT,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS canteen_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      amount_paid INTEGER NOT NULL,
      payment_date TEXT NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      class_id INTEGER NOT NULL,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS terminal_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      term INTEGER NOT NULL,
      position TEXT,
      vacation_date TEXT,
      reopening_date TEXT,
      promoted_to TEXT,
      conduct TEXT,
      interest TEXT,
      class_teacher_remarks TEXT,
      head_teacher_remarks TEXT,
      raw_score INTEGER,
      average_mark REAL,
      performance_grade TEXT,
      FOREIGN KEY (student_id) REFERENCES students(id),
      FOREIGN KEY (class_id) REFERENCES classes(id)
    )
  `);

  // Create or update terminal_report_subjects table
  db.run(`
    CREATE TABLE IF NOT EXISTS terminal_report_subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id INTEGER NOT NULL,
      subject_id INTEGER,
      question_id INTEGER,
      cat_score REAL,
      exam_score REAL,
      total_score REAL,
      grade TEXT,
      is_always INTEGER DEFAULT 0,
      is_sometimes INTEGER DEFAULT 0,
      is_never INTEGER DEFAULT 0,
      is_needs_attention INTEGER DEFAULT 0,
      FOREIGN KEY (report_id) REFERENCES terminal_reports(id),
      FOREIGN KEY (subject_id) REFERENCES subjects(id),
      FOREIGN KEY (question_id) REFERENCES questions(id)
    )
  `);

  // Create questions table
  db.run(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section TEXT NOT NULL,
      question_text TEXT NOT NULL,
      class_id INTEGER NOT NULL,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    )
  `);

  // Add missing columns to terminal_report_subjects (migration)
  db.all("PRAGMA table_info(terminal_report_subjects)", (err, columns) => {
    if (err) {
      console.error(
        "Error checking terminal_report_subjects schema:",
        err.message
      );
      return;
    }
    const columnNames = columns.map((col) => col.name);
    if (!columnNames.includes("question_id")) {
      db.run(
        "ALTER TABLE terminal_report_subjects ADD COLUMN question_id INTEGER"
      );
    }
    if (!columnNames.includes("is_always")) {
      db.run(
        "ALTER TABLE terminal_report_subjects ADD COLUMN is_always INTEGER DEFAULT 0"
      );
    }
    if (!columnNames.includes("is_sometimes")) {
      db.run(
        "ALTER TABLE terminal_report_subjects ADD COLUMN is_sometimes INTEGER DEFAULT 0"
      );
    }
    if (!columnNames.includes("is_never")) {
      db.run(
        "ALTER TABLE terminal_report_subjects ADD COLUMN is_never INTEGER DEFAULT 0"
      );
    }
    if (!columnNames.includes("is_needs_attention")) {
      db.run(
        "ALTER TABLE terminal_report_subjects ADD COLUMN is_needs_attention INTEGER DEFAULT 0"
      );
    }
  });

  // Indexes
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_student_payments_student_id ON student_payments(student_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_students_class_id ON students(class_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_teachers_department_id ON teachers(department_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_canteen_payments_student_id ON canteen_payments(student_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_subjects_class_id ON subjects(class_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_terminal_reports_student_id ON terminal_reports(student_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_terminal_report_subjects_report_id ON terminal_report_subjects(report_id)`
  );
  db.run(
    `CREATE INDEX IF NOT EXISTS idx_questions_class_id ON questions(class_id)`
  );

  // Initialize departments
  db.get("SELECT COUNT(*) AS count FROM departments", (err, row) => {
    if (err) {
      console.error("Error checking departments:", err.message);
    } else if (row.count === 0) {
      db.run("INSERT INTO departments (name) VALUES (?)", ["Pre School"]);
      db.run("INSERT INTO departments (name) VALUES (?)", ["Primary"]);
    }
  });

  // Initialize classes
  db.get("SELECT COUNT(*) AS count FROM classes", (err, row) => {
    if (err) {
      console.error("Error checking classes:", err.message);
    } else if (row.count === 0) {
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

  // Initialize department_fees
  db.get("SELECT COUNT(*) AS count FROM department_fees", (err, row) => {
    if (err) {
      console.error("Error checking department_fees:", err.message);
    } else if (row.count === 0) {
      const defaultFees = [
        { department_id: 1, amount: 7000 },
        { department_id: 2, amount: 10000 },
      ];
      defaultFees.forEach((fee) => {
        db.run(
          "INSERT INTO department_fees (department_id, amount) VALUES (?, ?)",
          [fee.department_id, fee.amount]
        );
      });
    }
  });

  // Initialize questions for KG 1
  db.get("SELECT COUNT(*) AS count FROM questions", (err, row) => {
    if (err) {
      console.error("Error checking questions:", err.message);
    } else if (row.count === 0) {
      const questions = [
        // Basic Knowledge
        {
          section: "Basic Knowledge",
          question: "Knows how to recite full name",
          class_id: 5,
        },
        { section: "Basic Knowledge", question: "Knows gender", class_id: 5 },
        { section: "Basic Knowledge", question: "Knows age", class_id: 5 },
        {
          section: "Basic Knowledge",
          question: "Knows parents’ name",
          class_id: 5,
        },
        {
          section: "Basic Knowledge",
          question: "Knows right and left hands",
          class_id: 5,
        },
        {
          section: "Basic Knowledge",
          question: "Can control urine",
          class_id: 5,
        },
        {
          section: "Basic Knowledge",
          question: "Can control toilet",
          class_id: 5,
        },
        {
          section: "Basic Knowledge",
          question: "Eat/drink without help",
          class_id: 5,
        },
        // Physical Development
        {
          section: "Physical Development",
          question: "Active indoor and outdoor",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question:
            "Can run, squat, jump backward/forward, pull, and push, etc.",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question: "Knows how to hold crayon, marker, or pencil",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question: "Knows how to trace",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question: "Knows how to color",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question: "Knows how to button clothes",
          class_id: 5,
        },
        {
          section: "Physical Development",
          question: "Knows how to use a zip",
          class_id: 5,
        },
        // Social and Emotional Development
        {
          section: "Social and Emotional Development",
          question: "Works and plays well with other children",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Participates in group activities",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Listens while others speak",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Follows teacher’s instructions and classroom rules",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Can communicate needs to teachers",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Takes turns and shares",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Cooperates in classroom activities and chores",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Says please and thank you",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Adjusts to new situations",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Displays self-control",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Shows self-control",
          class_id: 5,
        },
        {
          section: "Social and Emotional Development",
          question: "Shows self-confidence",
          class_id: 5,
        },
        // Work and Habit
        {
          section: "Work and Habit",
          question: "Listens and understands what to do",
          class_id: 5,
        },
        {
          section: "Work and Habit",
          question: "Appropriate attention span while doing tasks",
          class_id: 5,
        },
        {
          section: "Work and Habit",
          question: "Follows 1- and 2-step instructions",
          class_id: 5,
        },
        {
          section: "Work and Habit",
          question: "Works independently",
          class_id: 5,
        },
        { section: "Work and Habit", question: "Completes tasks", class_id: 5 },
        // Cognitive (Academic) Development
        {
          section: "Cognitive (Academic) Development",
          question: "Recognizes first name",
          class_id: 5,
        },
        {
          section: "Cognitive (Academic) Development",
          question: "Writes first name",
          class_id: 5,
        },
        {
          section: "Cognitive (Academic) Development",
          question: "Recognizes lowercase letters",
          class_id: 5,
        },
        {
          section: "Cognitive (Academic) Development",
          question: "Writes lowercase letters",
          class_id: 5,
        },
        {
          section: "Cognitive (Academic) Development",
          question: "Writes uppercase letters",
          class_id: 5,
        },
        // Language Development
        {
          section: "Language Development",
          question: "Associates sounds with letters",
          class_id: 5,
        },
        {
          section: "Language Development",
          question: "Matches objects and sounds",
          class_id: 5,
        },
        {
          section: "Language Development",
          question: "Listens to stories attentively/retells stories",
          class_id: 5,
        },
        {
          section: "Language Development",
          question: "Says, sings, and acts rhymes",
          class_id: 5,
        },
        {
          section: "Language Development",
          question: "Participates in classroom discussions",
          class_id: 5,
        },
        // Number Work
        {
          section: "Number Work",
          question: "Recognizes numbers 0–10",
          class_id: 5,
        },
        {
          section: "Number Work",
          question: "Recognizes numbers 11–20",
          class_id: 5,
        },
        {
          section: "Number Work",
          question: "Writes numbers 0–10",
          class_id: 5,
        },
        {
          section: "Number Work",
          question: "Able to count and match numbers with quantity",
          class_id: 5,
        },
        {
          section: "Number Work",
          question: "Can sing number songs/rhymes",
          class_id: 5,
        },
        // Colors, Shapes
        {
          section: "Colors, Shapes",
          question: "Knows basic colors (red, yellow, blue, green, black)",
          class_id: 5,
        },
        {
          section: "Colors, Shapes",
          question: "Knows basic shapes",
          class_id: 5,
        },
        {
          section: "Colors, Shapes",
          question: "Knows same or differences",
          class_id: 5,
        },
        {
          section: "Colors, Shapes",
          question: "Knows big or small",
          class_id: 5,
        },
        // Others
        {
          section: "Others",
          question:
            "Has knowledge of body parts, weather, plants, domestic/wild animals",
          class_id: 5,
        },
        {
          section: "Others",
          question: "Knows names of common objects and people",
          class_id: 5,
        },
      ];
      questions.forEach((q) => {
        db.run(
          "INSERT INTO questions (section, question_text, class_id) VALUES (?, ?, ?)",
          [q.section, q.question, q.class_id]
        );
      });
    }
  });
});
process.on("exit", () => {
  db.close((err) => {
    if (err) console.error("Error closing database:", err.message);
    else console.log("Database connection closed");
  });
});

module.exports = db;
