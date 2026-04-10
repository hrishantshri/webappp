import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

const P = {
  bg:     "#14171a",
  card:   "#1e242a",
  text:   "#d1d8e0",
  teal:   "#2a9d8f",
  rust:   "#e76f51",
  border: "#2a3340",
  muted:  "#6b7f90",
};

function getRisk(pct) {
  if (pct >= 90) return { label: "Excellent",   color: "#2a9d8f", bg: "#1a3a2a" };
  if (pct >= 80) return { label: "Low Risk",    color: "#f4a261", bg: "#2a1f10" };
  if (pct >= 75) return { label: "Medium Risk", color: "#e76f51", bg: "#2a1210" };
  return              { label: "High Risk",    color: "#c0392b", bg: "#3a0a0a" };
}

function cellColor(status) {
  if (status === "present") return "#2a6e5c";
  if (status === "absent")  return "#8b2a2a";
  return "#2a3340";
}

const SUBJECTS = ["DBMS", "CSD", "EVS", "PC", "MM1"];

export default function Heatmap() {
  const navigate = useNavigate();
  const [students, setStudents]     = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [filter, setFilter]         = useState("all");
  const [subject, setSubject]       = useState("all");

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", "student"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      setStudents(list);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "attendance"), (snap) => {
      const records = snap.docs.map(d => d.data());
      setAttendance(records);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const buildStudentData = () => {
    return students.map(st => {
      const stRecords = attendance.filter(r => r.studentUid === st.uid);
      const filtered = subject === "all" ? stRecords : stRecords.filter(r => r.subject === subject);
      const dates = [...new Set(filtered.map(r => r.date))].sort();
      const byDate = {};
      filtered.forEach(r => { byDate[r.date] = r.status; });
      const presentCount = filtered.filter(r => r.status === "present").length;
      const totalCount   = filtered.length;
      const pct          = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : null;
      const risk         = pct !== null ? getRisk(pct) : { label: "No Data", color: P.muted, bg: "#1a2a2e" };
      return { ...st, dates, byDate, presentCount, totalCount, pct, risk };
    });
  };

  const studentData = buildStudentData();
  const allDates = subject === "all"
    ? [...new Set(attendance.map(r => r.date))].sort().slice(-20)
    : [...new Set(attendance.filter(r => r.subject === subject).map(r => r.date))].sort().slice(-20);

  const filteredStudents = studentData.filter(s => {
    if (filter === "all") return true;
    const riskLabel = s.risk.label.toLowerCase().replace(" ", "-");
    return riskLabel === filter;
  });

  const withData    = studentData.filter(s => s.pct !== null);
  const avgPct      = withData.length ? Math.round(withData.reduce((a, s) => a + s.pct, 0) / withData.length) : 0;
  const highRisk    = studentData.filter(s => s.risk.label === "High Risk").length;
  const excellent   = studentData.filter(s => s.risk.label === "Excellent").length;
  const selectedStudent = selected !== null ? filteredStudents[selected] : null;

  return (
    <div style={{ fontFamily: "'Segoe UI',sans-serif", background: P.bg, minHeight: "100vh", color: P.text }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 28px", background: P.card, borderBottom: `1px solid ${P.border}`, position: "sticky", top: 0, zIndex: 50, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button onClick={() => navigate("/teacher")}
            style={{ padding: "7px 16px", background: P.bg, border: `1px solid ${P.border}`, borderRadius: 8, color: P.muted, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>← Back</button>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: P.text }}>🌡️ Performance Heatmap</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: P.teal }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: P.teal }} />
            Live
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select value={subject} onChange={e => setSubject(e.target.value)}
            style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${P.border}`, background: P.bg, color: P.text, fontSize: 12, cursor: "pointer", outline: "none", fontFamily: "inherit" }}>
            <option value="all">All Subjects</option>
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {[["all","All"],["excellent","Excellent"],["high-risk","High Risk"],["medium-risk","Medium Risk"]].map(([val, label]) => (
            <button key={val} onClick={() => setFilter(val)}
              style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${filter === val ? P.teal : P.border}`, background: filter === val ? P.teal + "22" : "transparent", color: filter === val ? P.teal : P.muted, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "24px 28px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
          {[
            { label: "Total Students", value: students.length,  color: P.teal   },
            { label: "Avg Attendance", value: withData.length ? avgPct + "%" : "—", color: P.teal },
            { label: "High Risk",      value: highRisk,          color: "#c0392b" },
            { label: "Excellent",      value: excellent,         color: "#52b788" },
          ].map(c => (
            <div key={c.label} style={{ background: P.card, borderRadius: 12, padding: "16px 20px", border: `1px solid ${P.border}` }}>
              <p style={{ margin: 0, fontSize: 11, color: P.muted, fontWeight: 700, letterSpacing: 1 }}>{c.label.toUpperCase()}</p>
              <p style={{ margin: "6px 0 0", fontSize: 28, fontWeight: 900, color: c.color }}>{c.value}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: 60, color: P.muted }}>
            <p style={{ fontSize: 32, marginBottom: 8 }}>⏳</p>
            Loading live attendance data from Firebase...
          </div>
        ) : students.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, color: P.muted, background: P.card, borderRadius: 14, border: `1px solid ${P.border}` }}>
            <p style={{ fontSize: 40, marginBottom: 8 }}>👥</p>
            <p style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 6 }}>No Students Yet</p>
            <p style={{ fontSize: 13 }}>Students will appear here automatically when they sign up!</p>
          </div>
        ) : (
          <>
            <div style={{ background: P.card, borderRadius: 14, padding: 20, border: `1px solid ${P.border}`, marginBottom: 20, overflowX: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: P.text }}>
                  Attendance Grid — Last {allDates.length} Sessions
                  {subject !== "all" && <span style={{ color: P.teal, marginLeft: 8 }}>({subject})</span>}
                </h3>
                <div style={{ display: "flex", gap: 16, fontSize: 11, color: P.muted }}>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#2a6e5c", marginRight: 4 }} />Present</span>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#8b2a2a", marginRight: 4 }} />Absent</span>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#2a3340", marginRight: 4 }} />No Data</span>
                </div>
              </div>
              {allDates.length === 0 ? (
                <div style={{ textAlign: "center", padding: 40, color: P.muted }}>
                  <p style={{ fontSize: 24, marginBottom: 8 }}>📋</p>
                  No attendance has been marked yet.
                </div>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: `180px repeat(${allDates.length}, 30px)`, gap: 3, marginBottom: 6 }}>
                    <div />
                    {allDates.map((d, i) => (
                      <div key={i} style={{ fontSize: 8, fontWeight: 700, color: P.muted, textAlign: "center", transform: "rotate(-45deg)", transformOrigin: "center", whiteSpace: "nowrap", paddingBottom: 4 }}>
                        {d.slice(5)}
                      </div>
                    ))}
                  </div>
                  {filteredStudents.map((s, si) => (
                    <div key={si} onClick={() => setSelected(selected === si ? null : si)}
                      style={{ display: "grid", gridTemplateColumns: `180px repeat(${allDates.length}, 30px)`, gap: 3, marginBottom: 3, cursor: "pointer", padding: "3px 0", borderRadius: 6, background: selected === si ? "#1a2a24" : "transparent" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: 10, gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: P.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 120 }}>{s.name}</span>
                        <span style={{ fontSize: 10, fontWeight: 800, color: s.risk.color, flexShrink: 0 }}>{s.pct !== null ? `${s.pct}%` : "—"}</span>
                      </div>
                      {allDates.map((d, di) => (
                        <div key={di} style={{ width: 28, height: 22, borderRadius: 3, background: cellColor(s.byDate[d]), border: `1px solid ${s.byDate[d] ? "transparent" : P.border}` }} />
                      ))}
                    </div>
                  ))}
                </>
              )}
            </div>

            {selectedStudent && (
              <div style={{ background: P.card, borderRadius: 14, padding: 20, border: `1px solid ${selectedStudent.risk.color}55` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: P.text }}>{selectedStudent.name}</h3>
                    <p style={{ margin: "4px 0 0", fontSize: 12, color: P.muted }}>{selectedStudent.totalCount} classes recorded</p>
                  </div>
                  <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", cursor: "pointer", color: P.muted, fontSize: 18 }}>✕</button>
                </div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  <div style={{ background: selectedStudent.risk.bg, border: `1px solid ${selectedStudent.risk.color}44`, borderRadius: 10, padding: "16px 24px", textAlign: "center", minWidth: 100 }}>
                    <p style={{ margin: 0, fontSize: 32, fontWeight: 900, color: selectedStudent.risk.color }}>{selectedStudent.pct !== null ? `${selectedStudent.pct}%` : "—"}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 11, fontWeight: 700, color: selectedStudent.risk.color }}>{selectedStudent.risk.label}</p>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
                      {[
                        { label: "Present", value: selectedStudent.presentCount, color: P.teal },
                        { label: "Absent",  value: selectedStudent.totalCount - selectedStudent.presentCount, color: P.rust },
                        { label: "Total",   value: selectedStudent.totalCount, color: P.muted },
                      ].map(s => (
                        <div key={s.label} style={{ background: P.bg, borderRadius: 8, padding: "10px 16px", textAlign: "center", border: `1px solid ${P.border}` }}>
                          <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</p>
                          <p style={{ margin: 0, fontSize: 11, color: P.muted }}>{s.label}</p>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {SUBJECTS.map(sub => {
                        const subRecs    = attendance.filter(r => r.studentUid === selectedStudent.uid && r.subject === sub);
                        const subPresent = subRecs.filter(r => r.status === "present").length;
                        const subTotal   = subRecs.length;
                        const subPct     = subTotal ? Math.round((subPresent / subTotal) * 100) : null;
                        const subColor   = subPct === null ? P.muted : subPct >= 75 ? P.teal : P.rust;
                        return (
                          <div key={sub} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, minWidth: 40 }}>{sub}</span>
                            <div style={{ flex: 1, height: 6, background: P.bg, borderRadius: 3, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: `${subPct || 0}%`, background: subColor, borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: 11, color: subColor, fontWeight: 700, minWidth: 40, textAlign: "right" }}>{subPct !== null ? `${subPct}%` : "—"}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}