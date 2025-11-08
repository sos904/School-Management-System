import React from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        padding: "15px",
        fontFamily: "'Roboto', sans-serif",
        background: "#f5f6fa",
        minHeight: "100vh",
        color: "#2d3436",
      }}
    >
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          background: "white",
          borderRadius: "8px",
          padding: "15px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <h2
          style={{ fontSize: "20px", fontWeight: "600", marginBottom: "10px" }}
        >
          Dashboard
        </h2>
        <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
          <button
            onClick={() => navigate("/students")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Students
          </button>
          <button
            onClick={() => navigate("/school-fees")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Fees
          </button>
          <button
            onClick={() => navigate("/teachers")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Teachers
          </button>
          <button
            onClick={() => navigate("/canteen")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Canteen
          </button>
          <button
            onClick={() => navigate("/subjects")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Subjects
          </button>
          <button
            onClick={() => navigate("/terminal-report")}
            style={{
              padding: "8px",
              background: "#0984e3",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            Manage Terminal Reports
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
