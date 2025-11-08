// src/App.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./login.jsx";
import Dashboard from "./Dashboard.jsx";
import Student from "./Students.jsx";
import SchoolFees from "./SchoolFees.jsx";
import Teachers from "./Teachers.jsx";
import Canteen from "./Canteen.jsx";
import Subjects from "./Subjects.jsx";
import TerminalReport from "./TerminalReport.jsx";

function App() {
  return (
    <div>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/canteen" element={<Canteen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/students" element={<Student />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/teachers" element={<Teachers />} />
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/school-fees" element={<SchoolFees />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/terminal-report" element={<TerminalReport />} />
      </Routes>
    </div>
  );
}

export default App;
