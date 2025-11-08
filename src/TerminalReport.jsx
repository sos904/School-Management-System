import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import Select from "react-select";
import { useReactToPrint } from "react-to-print";

function TerminalReport() {
  const navigate = useNavigate();
  const receiptRef = useRef(null);

  // State
  const [formData, setFormData] = useState({
    id: null,
    student_id: null,
    term: "",
    position: "",
    vacation_date: "",
    reopening_date: "",
    promoted_to: "",
    conduct: "",
    interest: "",
    class_teacher_remarks: "",
    head_teacher_remarks: "",
    raw_score: "",
    average_mark: "",
    performance_grade: "",
  });
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [subjectScores, setSubjectScores] = useState([]);
  const [questionResponses, setQuestionResponses] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [reportsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isKG1, setIsKG1] = useState(false);

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsResult, classesResult, reportsResult] =
          await Promise.all([
            window.api.getStudents(),
            window.api.getClasses(),
            window.api.getTerminalReports(),
          ]);

        if (studentsResult.success) {
          const allowedClasses = [
            "Class 1",
            "Class 2",
            "Class 3",
            "KG 1",
            "KG 2",
          ];
          setStudents(
            studentsResult.students.filter((s) =>
              allowedClasses.includes(s.className)
            )
          );
        } else {
          toast.error(studentsResult.message || "Failed to load students");
        }

        if (classesResult.success) {
          setClasses(
            classesResult.classes.filter((c) =>
              ["Class 1", "Class 2", "Class 3", "KG 1", "KG 2"].includes(c.name)
            )
          );
        } else {
          toast.error(classesResult.message || "Failed to load classes");
        }

        if (reportsResult.success) {
          const reportsWithItems = await Promise.all(
            reportsResult.reports.map(async (report) => {
              const itemsResult = await window.api.getTerminalReportSubjects(
                report.id
              );
              return {
                ...report,
                items: itemsResult.success ? itemsResult.subjects : [],
              };
            })
          );
          setReports(reportsWithItems);
        } else {
          toast.error(reportsResult.message || "Failed to load reports");
        }
      } catch (error) {
        toast.error("Error loading data");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Load subjects or questions based on student class
  useEffect(() => {
    if (formData.student_id) {
      const student = students.find(
        (s) => s.id === parseInt(formData.student_id)
      );
      if (student) {
        setIsKG1(student.className === "KG 1");
        if (student.className === "KG 1") {
          window.api.getQuestions(student.class_id).then((result) => {
            if (result.success) {
              setQuestions(result.questions);
              setQuestionResponses(
                result.questions.map((q) => ({
                  question_id: q.id,
                  is_always: false,
                  is_sometimes: false,
                  is_never: false,
                  is_needs_attention: false,
                }))
              );
              setSubjects([]);
              setSubjectScores([]);
            } else {
              toast.error(result.message || "Failed to load questions");
            }
          });
        } else {
          window.api.getSubjectsByClass(student.class_id).then((result) => {
            if (result.success) {
              setSubjects(result.subjects);
              setSubjectScores(
                result.subjects.map((sub) => ({
                  subject_id: sub.id,
                  cat_score: "",
                  exam_score: "",
                  total_score: "",
                  grade: "",
                }))
              );
              setQuestions([]);
              setQuestionResponses([]);
            } else {
              toast.error(result.message || "Failed to load subjects");
            }
          });
        }
      }
    } else {
      setSubjects([]);
      setSubjectScores([]);
      setQuestions([]);
      setQuestionResponses([]);
      setIsKG1(false);
    }
  }, [formData.student_id, students]);

  // Form input handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleStudentSelect = (selectedOption) => {
    setFormData({
      ...formData,
      student_id: selectedOption ? selectedOption.value : null,
    });
  };

  const handleSubjectScoreChange = (index, field, value) => {
    const newScores = [...subjectScores];
    newScores[index] = { ...newScores[index], [field]: value };

    if (field === "cat_score" || field === "exam_score") {
      const cat = parseFloat(newScores[index].cat_score) || 0;
      const exam = parseFloat(newScores[index].exam_score) || 0;
      const total = (cat * 0.5 + exam * 0.5).toFixed(1);
      newScores[index].total_score = total;
      newScores[index].grade = calculateGrade(total);
    }

    setSubjectScores(newScores);
  };

  const handleQuestionResponseChange = (index, field) => {
    const newResponses = [...questionResponses];
    newResponses[index] = {
      ...newResponses[index],
      is_always: field === "is_always" ? !newResponses[index].is_always : false,
      is_sometimes:
        field === "is_sometimes" ? !newResponses[index].is_sometimes : false,
      is_never: field === "is_never" ? !newResponses[index].is_never : false,
      is_needs_attention:
        field === "is_needs_attention"
          ? !newResponses[index].is_needs_attention
          : false,
    };
    setQuestionResponses(newResponses);
  };

  const calculateGrade = (total) => {
    if (total >= 80) return "A";
    if (total >= 70) return "B";
    if (total >= 60) return "C";
    if (total >= 50) return "D";
    return "F";
  };

  const calculateSummary = () => {
    if (!isKG1) {
      const validScores = subjectScores.filter((s) => s.total_score !== "");
      const rawScore = validScores.reduce(
        (sum, s) => sum + parseFloat(s.total_score),
        0
      );
      const averageMark =
        validScores.length > 0
          ? (rawScore / validScores.length).toFixed(1)
          : "";
      const performanceGrade = averageMark ? calculateGrade(averageMark) : "";
      setFormData({
        ...formData,
        raw_score: rawScore.toFixed(1),
        average_mark: averageMark,
        performance_grade: performanceGrade,
      });
    } else {
      setFormData({
        ...formData,
        raw_score: "",
        average_mark: "",
        performance_grade: "",
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.student_id) {
      toast.error("Please select a student");
      return;
    }
    if (!formData.term || !["1", "2", "3"].includes(formData.term)) {
      toast.error("Please select a valid term (1, 2, or 3)");
      return;
    }
    if (isKG1) {
      if (
        questionResponses.some(
          (r) =>
            !r.is_always &&
            !r.is_sometimes &&
            !r.is_never &&
            !r.is_needs_attention
        )
      ) {
        toast.error("Please select at least one option for each question");
        return;
      }
    } else {
      if (
        subjectScores.some((s) => s.cat_score === "" || s.exam_score === "")
      ) {
        toast.error("Please enter CAT and exam scores for all subjects");
        return;
      }
    }
    calculateSummary();
    try {
      const student = students.find(
        (s) => s.id === parseInt(formData.student_id)
      );
      let result;
      const items = isKG1 ? questionResponses : subjectScores;
      if (formData.id) {
        result = await window.api.updateTerminalReport(
          { ...formData, class_id: student.class_id },
          items
        );
        if (result.success) {
          setReports(
            reports.map((r) =>
              r.id === formData.id
                ? {
                    ...formData,
                    studentName: student.name,
                    className: student.className,
                    items: items.map((item) => ({
                      ...item,
                      subjectName: isKG1
                        ? undefined
                        : subjects.find((sub) => sub.id === item.subject_id)
                            ?.name,
                      questionText: isKG1
                        ? questions.find((q) => q.id === item.question_id)
                            ?.question_text
                        : undefined,
                      questionSection: isKG1
                        ? questions.find((q) => q.id === item.question_id)
                            ?.section
                        : undefined,
                    })),
                  }
                : r
            )
          );
          toast.success("Report updated!");
        }
      } else {
        result = await window.api.addTerminalReport(
          { ...formData, class_id: student.class_id },
          items
        );
        if (result.success) {
          setReports([
            ...reports,
            {
              id: result.id,
              ...formData,
              studentName: student.name,
              className: student.className,
              items: items.map((item) => ({
                ...item,
                subjectName: isKG1
                  ? undefined
                  : subjects.find((sub) => sub.id === item.subject_id)?.name,
                questionText: isKG1
                  ? questions.find((q) => q.id === item.question_id)
                      ?.question_text
                  : undefined,
                questionSection: isKG1
                  ? questions.find((q) => q.id === item.question_id)?.section
                  : undefined,
              })),
            },
          ]);
          toast.success("Report added!");
        }
      }
      if (result.success) {
        setFormData({
          id: null,
          student_id: null,
          term: "",
          position: "",
          vacation_date: "",
          reopening_date: "",
          promoted_to: "",
          conduct: "",
          interest: "",
          class_teacher_remarks: "",
          head_teacher_remarks: "",
          raw_score: "",
          average_mark: "",
          performance_grade: "",
        });
        setSubjectScores([]);
        setQuestionResponses([]);
        setShowForm(false);
      } else {
        toast.error(result.message || "Failed to save report");
      }
    } catch (error) {
      toast.error("Error saving report");
      console.error(error);
    }
  };

  const handleEdit = async (report) => {
    const itemsResult = await window.api.getTerminalReportSubjects(report.id);
    if (itemsResult.success) {
      setFormData({
        id: report.id,
        student_id: report.student_id,
        term: report.term.toString(),
        position: report.position || "",
        vacation_date: report.vacation_date || "",
        reopening_date: report.reopening_date || "",
        promoted_to: report.promoted_to || "",
        conduct: report.conduct || "",
        interest: report.interest || "",
        class_teacher_remarks: report.class_teacher_remarks || "",
        head_teacher_remarks: report.head_teacher_remarks || "",
        raw_score: report.raw_score || "",
        average_mark: report.average_mark || "",
        performance_grade: report.performance_grade || "",
      });
      const student = students.find(
        (s) => s.id === parseInt(report.student_id)
      );
      setIsKG1(student.className === "KG 1");
      if (student.className === "KG 1") {
        setQuestionResponses(
          itemsResult.subjects.map((item) => ({
            question_id: item.question_id,
            is_always: item.is_always === 1,
            is_sometimes: item.is_sometimes === 1,
            is_never: item.is_never === 1,
            is_needs_attention: item.is_needs_attention === 1,
          }))
        );
        setSubjectScores([]);
      } else {
        setSubjectScores(
          itemsResult.subjects.map((item) => ({
            subject_id: item.subject_id,
            cat_score: item.cat_score || "",
            exam_score: item.exam_score || "",
            total_score: item.total_score || "",
            grade: item.grade || "",
          }))
        );
        setQuestionResponses([]);
      }
      setShowForm(true);
    } else {
      toast.error(itemsResult.message || "Failed to load items");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this report?")) {
      try {
        const result = await window.api.deleteTerminalReport(id);
        if (result.success) {
          setReports(reports.filter((r) => r.id !== id));
          toast.success("Report deleted!");
        } else {
          toast.error(result.message || "Failed to delete report");
        }
      } catch (error) {
        toast.error("Error deleting report");
        console.error(error);
      }
    }
  };

  const handlePrintReport = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: "Terminal_Report",
    onAfterPrint: () => setSelectedReport(null),
  });

  const triggerPrint = (report) => {
    setSelectedReport(report);
    setTimeout(() => {
      if (receiptRef.current) {
        handlePrintReport();
      } else {
        toast.error("Failed to print: Report content not found");
      }
    }, 100);
  };

  const filteredReports = reports.filter((report) => {
    const matchesSearch = report.studentName
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesClass = filterClassId
      ? report.class_id === parseInt(filterClassId)
      : true;
    return matchesSearch && matchesClass;
  });

  const indexOfLastReport = currentPage * reportsPerPage;
  const indexOfFirstReport = indexOfLastReport - reportsPerPage;
  const currentReports = filteredReports.slice(
    indexOfFirstReport,
    indexOfLastReport
  );
  const totalPages = Math.ceil(filteredReports.length / reportsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const studentOptions = students.map((student) => ({
    value: student.id,
    label: `${student.name} (${student.className})`,
  }));

  const handleBack = () => navigate("/dashboard");

  // Group questions by section for display
  const groupedQuestions = questions.reduce((acc, q) => {
    acc[q.section] = acc[q.section] || [];
    acc[q.section].push(q);
    return acc;
  }, {});

  // Group items by section for printing
  const groupedItems = (items) =>
    items.reduce((acc, item) => {
      if (item.questionSection) {
        acc[item.questionSection] = acc[item.questionSection] || [];
        acc[item.questionSection].push(item);
      }
      return acc;
    }, {});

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
      <Toaster position="top-center" />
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
          Terminal Reports
        </h2>

        {/* Back Button */}
        <button
          onClick={handleBack}
          style={{
            padding: "6px 12px",
            background: "#0984e3",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "13px",
            marginBottom: "10px",
          }}
        >
          Back
        </button>

        {/* Toggle Form */}
        <div style={{ marginBottom: "10px" }}>
          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: "6px 12px",
              background: showForm ? "#dfe6e9" : "#0984e3",
              color: showForm ? "#2d3436" : "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {showForm
              ? "Hide Form"
              : formData.id
              ? "Edit Report"
              : "Add Report"}
          </button>
        </div>

        {/* Report Form */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              background: "#f8f9fa",
              padding: "10px",
              borderRadius: "6px",
              marginBottom: "10px",
            }}
          >
            <h3
              style={{
                fontSize: "14px",
                fontWeight: "500",
                marginBottom: "8px",
              }}
            >
              {formData.id ? "Edit Terminal Report" : "Add Terminal Report"}
            </h3>
            <div
              style={{ display: "flex", gap: "8px", flexDirection: "column" }}
            >
              <Select
                options={studentOptions}
                value={studentOptions.find(
                  (option) => option.value === formData.student_id
                )}
                onChange={handleStudentSelect}
                placeholder="Search Student..."
                isClearable
                styles={{
                  control: (base) => ({
                    ...base,
                    padding: "2px",
                    borderRadius: "4px",
                    border: "1px solid #dfe6e9",
                    fontSize: "13px",
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
              />
              <select
                name="term"
                value={formData.term}
                onChange={handleInputChange}
                required
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              >
                <option value="" disabled>
                  Select Term
                </option>
                <option value="1">Term 1</option>
                <option value="2">Term 2</option>
                <option value="3">Term 3</option>
              </select>
              <input
                type="text"
                name="position"
                placeholder="Position (e.g., 1st)"
                value={formData.position}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <div
                style={{ display: "flex", flexDirection: "column", gap: "4px" }}
              >
                <label style={{ fontSize: "13px", color: "#2d3436" }}>
                  Vacation Date
                </label>
                <input
                  type="date"
                  name="vacation_date"
                  value={formData.vacation_date}
                  onChange={handleInputChange}
                  style={{
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #dfe6e9",
                    outline: "none",
                    fontSize: "13px",
                  }}
                />
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "4px" }}
              >
                <label style={{ fontSize: "13px", color: "#2d3436" }}>
                  Reopening Date
                </label>
                <input
                  type="date"
                  name="reopening_date"
                  value={formData.reopening_date}
                  onChange={handleInputChange}
                  style={{
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #dfe6e9",
                    outline: "none",
                    fontSize: "13px",
                  }}
                />
              </div>
              <input
                type="text"
                name="promoted_to"
                placeholder="Promoted To"
                value={formData.promoted_to}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <input
                type="text"
                name="conduct"
                placeholder="Student Conduct"
                value={formData.conduct}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <input
                type="text"
                name="interest"
                placeholder="Student Interest"
                value={formData.interest}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <textarea
                name="class_teacher_remarks"
                placeholder="Class Teacher Remarks"
                value={formData.class_teacher_remarks}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                  minHeight: "60px",
                }}
              />
              <textarea
                name="head_teacher_remarks"
                placeholder="Head Teacher Remarks"
                value={formData.head_teacher_remarks}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                  minHeight: "60px",
                }}
              />
              {/* Subject Scores or Question Responses */}
              {isKG1 && questions.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <h4
                    style={{
                      fontSize: "13px",
                      fontWeight: "500",
                      marginBottom: "8px",
                    }}
                  >
                    Assessment Questions
                  </h4>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#636e72",
                      marginBottom: "8px",
                    }}
                  >
                    Key: A = Always, S = Sometimes, N = Never, NEA = Needs
                    Help/Attention
                  </p>
                  {Object.keys(groupedQuestions).map((section) => (
                    <div key={section} style={{ marginBottom: "10px" }}>
                      <h5
                        style={{
                          fontSize: "13px",
                          fontWeight: "500",
                          marginBottom: "6px",
                        }}
                      >
                        {section}
                      </h5>
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontSize: "12px",
                        }}
                      >
                        <thead>
                          <tr>
                            <th
                              style={{
                                padding: "6px",
                                textAlign: "left",
                                background: "#dfe6e9",
                                borderBottom: "1px solid #b2bec3",
                              }}
                            >
                              Question
                            </th>
                            <th
                              style={{
                                padding: "6px",
                                textAlign: "center",
                                background: "#dfe6e9",
                                borderBottom: "1px solid #b2bec3",
                              }}
                            >
                              A
                            </th>
                            <th
                              style={{
                                padding: "6px",
                                textAlign: "center",
                                background: "#dfe6e9",
                                borderBottom: "1px solid #b2bec3",
                              }}
                            >
                              S
                            </th>
                            <th
                              style={{
                                padding: "6px",
                                textAlign: "center",
                                background: "#dfe6e9",
                                borderBottom: "1px solid #b2bec3",
                              }}
                            >
                              N
                            </th>
                            <th
                              style={{
                                padding: "6px",
                                textAlign: "center",
                                background: "#dfe6e9",
                                borderBottom: "1px solid #b2bec3",
                              }}
                            >
                              NEA
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {groupedQuestions[section].map((question, index) => {
                            const responseIndex = questionResponses.findIndex(
                              (r) => r.question_id === question.id
                            );
                            return (
                              <tr key={question.id}>
                                <td
                                  style={{
                                    padding: "6px",
                                    borderBottom: "1px solid #e9ecef",
                                  }}
                                >
                                  {question.question_text}
                                </td>
                                <td
                                  style={{
                                    padding: "6px",
                                    borderBottom: "1px solid #e9ecef",
                                    textAlign: "center",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      questionResponses[responseIndex]
                                        ?.is_always || false
                                    }
                                    onChange={() =>
                                      handleQuestionResponseChange(
                                        responseIndex,
                                        "is_always"
                                      )
                                    }
                                  />
                                </td>
                                <td
                                  style={{
                                    padding: "6px",
                                    borderBottom: "1px solid #e9ecef",
                                    textAlign: "center",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      questionResponses[responseIndex]
                                        ?.is_sometimes || false
                                    }
                                    onChange={() =>
                                      handleQuestionResponseChange(
                                        responseIndex,
                                        "is_sometimes"
                                      )
                                    }
                                  />
                                </td>
                                <td
                                  style={{
                                    padding: "6px",
                                    borderBottom: "1px solid #e9ecef",
                                    textAlign: "center",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      questionResponses[responseIndex]
                                        ?.is_never || false
                                    }
                                    onChange={() =>
                                      handleQuestionResponseChange(
                                        responseIndex,
                                        "is_never"
                                      )
                                    }
                                  />
                                </td>
                                <td
                                  style={{
                                    padding: "6px",
                                    borderBottom: "1px solid #e9ecef",
                                    textAlign: "center",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      questionResponses[responseIndex]
                                        ?.is_needs_attention || false
                                    }
                                    onChange={() =>
                                      handleQuestionResponseChange(
                                        responseIndex,
                                        "is_needs_attention"
                                      )
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}
              {!isKG1 && subjects.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <h4
                    style={{
                      fontSize: "13px",
                      fontWeight: "500",
                      marginBottom: "8px",
                    }}
                  >
                    Subject Scores
                  </h4>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "12px",
                    }}
                  >
                    <thead>
                      <tr>
                        <th
                          style={{
                            padding: "6px",
                            textAlign: "left",
                            background: "#dfe6e9",
                            borderBottom: "1px solid #b2bec3",
                          }}
                        >
                          Subject
                        </th>
                        <th
                          style={{
                            padding: "6px",
                            textAlign: "left",
                            background: "#dfe6e9",
                            borderBottom: "1px solid #b2bec3",
                          }}
                        >
                          CAT (50%)
                        </th>
                        <th
                          style={{
                            padding: "6px",
                            textAlign: "left",
                            background: "#dfe6e9",
                            borderBottom: "1px solid #b2bec3",
                          }}
                        >
                          Exam (50%)
                        </th>
                        <th
                          style={{
                            padding: "6px",
                            textAlign: "left",
                            background: "#dfe6e9",
                            borderBottom: "1px solid #b2bec3",
                          }}
                        >
                          Total
                        </th>
                        <th
                          style={{
                            padding: "6px",
                            textAlign: "left",
                            background: "#dfe6e9",
                            borderBottom: "1px solid #b2bec3",
                          }}
                        >
                          Grade
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map((subject, index) => (
                        <tr key={subject.id}>
                          <td
                            style={{
                              padding: "6px",
                              borderBottom: "1px solid #e9ecef",
                            }}
                          >
                            {subject.name}
                          </td>
                          <td
                            style={{
                              padding: "6px",
                              borderBottom: "1px solid #e9ecef",
                            }}
                          >
                            <input
                              type="number"
                              value={subjectScores[index]?.cat_score || ""}
                              onChange={(e) =>
                                handleSubjectScoreChange(
                                  index,
                                  "cat_score",
                                  e.target.value
                                )
                              }
                              style={{
                                padding: "4px",
                                borderRadius: "3px",
                                border: "1px solid #dfe6e9",
                                width: "60px",
                                fontSize: "12px",
                              }}
                              min="0"
                              max="100"
                            />
                          </td>
                          <td
                            style={{
                              padding: "6px",
                              borderBottom: "1px solid #e9ecef",
                            }}
                          >
                            <input
                              type="number"
                              value={subjectScores[index]?.exam_score || ""}
                              onChange={(e) =>
                                handleSubjectScoreChange(
                                  index,
                                  "exam_score",
                                  e.target.value
                                )
                              }
                              style={{
                                padding: "4px",
                                borderRadius: "3px",
                                border: "1px solid #dfe6e9",
                                width: "60px",
                                fontSize: "12px",
                              }}
                              min="0"
                              max="100"
                            />
                          </td>
                          <td
                            style={{
                              padding: "6px",
                              borderBottom: "1px solid #e9ecef",
                            }}
                          >
                            {subjectScores[index]?.total_score || ""}
                          </td>
                          <td
                            style={{
                              padding: "6px",
                              borderBottom: "1px solid #e9ecef",
                            }}
                          >
                            {subjectScores[index]?.grade || ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                <button
                  type="submit"
                  style={{
                    padding: "8px",
                    background: "#0984e3",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "13px",
                    flex: "1",
                  }}
                >
                  {formData.id ? "Update" : "Add"}
                </button>
                {formData.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        id: null,
                        student_id: null,
                        term: "",
                        position: "",
                        vacation_date: "",
                        reopening_date: "",
                        promoted_to: "",
                        conduct: "",
                        interest: "",
                        class_teacher_remarks: "",
                        head_teacher_remarks: "",
                        raw_score: "",
                        average_mark: "",
                        performance_grade: "",
                      });
                      setSubjectScores([]);
                      setQuestionResponses([]);
                      setShowForm(false);
                    }}
                    style={{
                      padding: "8px",
                      background: "#dfe6e9",
                      color: "#2d3436",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "13px",
                      flex: "1",
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {/* Filters */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "10px",
            flexDirection: "column",
          }}
        >
          <input
            type="text"
            placeholder="Search by student name..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px",
              borderRadius: "4px",
              border: "1px solid #dfe6e9",
              outline: "none",
              fontSize: "13px",
            }}
          />
          <select
            value={filterClassId}
            onChange={(e) => {
              setFilterClassId(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px",
              borderRadius: "4px",
              border: "1px solid #dfe6e9",
              outline: "none",
              fontSize: "13px",
            }}
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
        </div>

        {/* Reports Table */}
        <div
          style={{
            background: "white",
            borderRadius: "6px",
            overflowX: "auto",
          }}
        >
          <h3
            style={{
              fontSize: "14px",
              fontWeight: "500",
              padding: "10px",
              margin: "0",
            }}
          >
            Report Records
          </h3>
          {loading ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>Loading...</p>
          ) : filteredReports.length === 0 ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>
              No reports found.
            </p>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Student
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Class
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Term
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Average
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentReports.map((report) => (
                  <tr key={report.id}>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {report.studentName}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {report.className}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      Term {report.term}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {report.average_mark || "N/A"}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      <button
                        onClick={() => handleEdit(report)}
                        style={{
                          padding: "4px 8px",
                          background: "#0984e3",
                          color: "white",
                          border: "none",
                          borderRadius: "3px",
                          cursor: "pointer",
                          fontSize: "12px",
                          marginRight: "4px",
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(report.id)}
                        style={{
                          padding: "4px 8px",
                          background: "#d63031",
                          color: "white",
                          border: "none",
                          borderRadius: "3px",
                          cursor: "pointer",
                          fontSize: "12px",
                          marginRight: "4px",
                        }}
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => triggerPrint(report)}
                        style={{
                          padding: "4px 8px",
                          background: "#0984e3",
                          color: "white",
                          border: "none",
                          borderRadius: "3px",
                          cursor: "pointer",
                          fontSize: "12px",
                        }}
                      >
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Report Print Component */}
        <div style={{ position: "absolute", left: "-9999px" }}>
          {selectedReport && (
            <div
              ref={receiptRef}
              style={{
                padding: "20px",
                fontFamily: "'Roboto', sans-serif",
                maxWidth: "600px",
                background: "white",
                border: "1px solid #dfe6e9",
                borderRadius: "6px",
              }}
            >
              <h2
                style={{
                  textAlign: "center",
                  fontSize: "18px",
                  marginBottom: "15px",
                }}
              >
                Terminal Report
              </h2>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <p style={{ fontSize: "13px" }}>
                  <strong>Student:</strong> {selectedReport.studentName}
                </p>
                <p style={{ fontSize: "13px" }}>
                  <strong>Class:</strong> {selectedReport.className}
                </p>
              </div>
              <p style={{ fontSize: "13px", marginBottom: "10px" }}>
                <strong>Term:</strong> {selectedReport.term}
              </p>
              {selectedReport.className === "KG 1" ? (
                <>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#636e72",
                      marginBottom: "10px",
                    }}
                  >
                    Key: A = Always, S = Sometimes, N = Never, NEA = Needs
                    Help/Attention
                  </p>
                  {Object.keys(groupedItems(selectedReport.items)).map(
                    (section) => (
                      <div key={section} style={{ marginBottom: "10px" }}>
                        <h3
                          style={{
                            fontSize: "14px",
                            fontWeight: "500",
                            marginBottom: "6px",
                          }}
                        >
                          {section}
                        </h3>
                        <table
                          style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "12px",
                            marginBottom: "10px",
                          }}
                        >
                          <thead>
                            <tr>
                              <th
                                style={{
                                  padding: "6px",
                                  border: "1px solid #dfe6e9",
                                  textAlign: "left",
                                }}
                              >
                                Question
                              </th>
                              <th
                                style={{
                                  padding: "6px",
                                  border: "1px solid #dfe6e9",
                                  textAlign: "center",
                                }}
                              >
                                A
                              </th>
                              <th
                                style={{
                                  padding: "6px",
                                  border: "1px solid #dfe6e9",
                                  textAlign: "center",
                                }}
                              >
                                S
                              </th>
                              <th
                                style={{
                                  padding: "6px",
                                  border: "1px solid #dfe6e9",
                                  textAlign: "center",
                                }}
                              >
                                N
                              </th>
                              <th
                                style={{
                                  padding: "6px",
                                  border: "1px solid #dfe6e9",
                                  textAlign: "center",
                                }}
                              >
                                NEA
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {groupedItems(selectedReport.items)[section].map(
                              (item) => (
                                <tr key={item.id}>
                                  <td
                                    style={{
                                      padding: "6px",
                                      border: "1px solid #dfe6e9",
                                    }}
                                  >
                                    {item.questionText}
                                  </td>
                                  <td
                                    style={{
                                      padding: "6px",
                                      border: "1px solid #dfe6e9",
                                      textAlign: "center",
                                    }}
                                  >
                                    {item.is_always ? "✔" : ""}
                                  </td>
                                  <td
                                    style={{
                                      padding: "6px",
                                      border: "1px solid #dfe6e9",
                                      textAlign: "center",
                                    }}
                                  >
                                    {item.is_sometimes ? "✔" : ""}
                                  </td>
                                  <td
                                    style={{
                                      padding: "6px",
                                      border: "1px solid #dfe6e9",
                                      textAlign: "center",
                                    }}
                                  >
                                    {item.is_never ? "✔" : ""}
                                  </td>
                                  <td
                                    style={{
                                      padding: "6px",
                                      border: "1px solid #dfe6e9",
                                      textAlign: "center",
                                    }}
                                  >
                                    {item.is_needs_attention ? "✔" : ""}
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}
                </>
              ) : (
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "12px",
                    marginBottom: "15px",
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          padding: "6px",
                          border: "1px solid #dfe6e9",
                          textAlign: "left",
                        }}
                      >
                        Subject
                      </th>
                      <th
                        style={{
                          padding: "6px",
                          border: "1px solid #dfe6e9",
                          textAlign: "left",
                        }}
                      >
                        CAT (50%)
                      </th>
                      <th
                        style={{
                          padding: "6px",
                          border: "1px solid #dfe6e9",
                          textAlign: "left",
                        }}
                      >
                        Exam (50%)
                      </th>
                      <th
                        style={{
                          padding: "6px",
                          border: "1px solid #dfe6e9",
                          textAlign: "left",
                        }}
                      >
                        Total
                      </th>
                      <th
                        style={{
                          padding: "6px",
                          border: "1px solid #dfe6e9",
                          textAlign: "left",
                        }}
                      >
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedReport.items.map((item) => (
                      <tr key={item.id}>
                        <td
                          style={{
                            padding: "6px",
                            border: "1px solid #dfe6e9",
                          }}
                        >
                          {item.subjectName}
                        </td>
                        <td
                          style={{
                            padding: "6px",
                            border: "1px solid #dfe6e9",
                          }}
                        >
                          {item.cat_score}
                        </td>
                        <td
                          style={{
                            padding: "6px",
                            border: "1px solid #dfe6e9",
                          }}
                        >
                          {item.exam_score}
                        </td>
                        <td
                          style={{
                            padding: "6px",
                            border: "1px solid #dfe6e9",
                          }}
                        >
                          {item.total_score}
                        </td>
                        <td
                          style={{
                            padding: "6px",
                            border: "1px solid #dfe6e9",
                          }}
                        >
                          {item.grade}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {!isKG1 && (
                <>
                  <p style={{ fontSize: "13px" }}>
                    <strong>Raw Score:</strong> {selectedReport.raw_score}
                  </p>
                  <p style={{ fontSize: "13px" }}>
                    <strong>Average Mark:</strong> {selectedReport.average_mark}
                  </p>
                  <p style={{ fontSize: "13px" }}>
                    <strong>Performance Grade:</strong>{" "}
                    {selectedReport.performance_grade}
                  </p>
                </>
              )}
              <p style={{ fontSize: "13px" }}>
                <strong>Position:</strong> {selectedReport.position || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Vacation Date:</strong>{" "}
                {selectedReport.vacation_date || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Reopening Date:</strong>{" "}
                {selectedReport.reopening_date || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Promoted To:</strong>{" "}
                {selectedReport.promoted_to || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Conduct:</strong> {selectedReport.conduct || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Interest:</strong> {selectedReport.interest || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Class Teacher Remarks:</strong>{" "}
                {selectedReport.class_teacher_remarks || "N/A"}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Head Teacher Remarks:</strong>{" "}
                {selectedReport.head_teacher_remarks || "N/A"}
              </p>
              <div style={{ marginTop: "20px", textAlign: "center" }}>
                <p style={{ fontSize: "12px", color: "#636e72" }}>
                  School Stamp
                </p>
                <div
                  style={{
                    width: "100px",
                    height: "100px",
                    border: "1px solid #dfe6e9",
                    margin: "10px auto",
                  }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "6px",
              marginTop: "10px",
            }}
          >
            <button
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: "6px 10px",
                background: currentPage === 1 ? "#dfe6e9" : "#0984e3",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: currentPage === 1 ? "not-allowed" : "pointer",
                fontSize: "12px",
              }}
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => paginate(page)}
                style={{
                  padding: "6px 10px",
                  background: currentPage === page ? "#0984e3" : "#f8f9fa",
                  color: currentPage === page ? "white" : "#2d3436",
                  border: "1px solid #dfe6e9",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: "6px 10px",
                background: currentPage === totalPages ? "#dfe6e9" : "#0984e3",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                fontSize: "12px",
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default TerminalReport;
