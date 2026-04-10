import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./login";
import StudentSignup from "./Student_signup";
import TeacherSignup from "./Teacher_signup";
import StudentDashboard from "./student_dashboard";
import TeacherDashboard from "./teacher_dashboard";
import Attendance from "./attendance";
import AttendancePage from "./Attendance1";
import Heatmap from "./heatmap";
import Syllabus from "./Syllabus";
import Homework from "./homework";
import Exam1 from "./exams1";
import Railway from "./railway";
import BurnoutPredictor from "./burnout";
import Schedule from "./schedule";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/"                   element={<Login />} />
        <Route path="/signup-student"     element={<StudentSignup />} />
        <Route path="/signup-teacher"     element={<TeacherSignup />} />
        <Route path="/student"            element={<StudentDashboard />} />
        <Route path="/teacher"            element={<TeacherDashboard />} />
        <Route path="/attendance"         element={<Attendance />} />
        <Route path="/student-attendance" element={<AttendancePage />} />
        <Route path="/heatmap"            element={<Heatmap />} />
        <Route path="/syllabus"           element={<Syllabus />} />
        <Route path="/homework"           element={<Homework />} />
        <Route path="/exams"              element={<Exam1 />} />
        <Route path="/railway"            element={<Railway />} />
        <Route path="/burnout"            element={<BurnoutPredictor />} />
        <Route path="/schedule"           element={<Schedule />} />
      </Routes>
    </Router>
  );
}