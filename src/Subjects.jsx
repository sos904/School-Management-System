import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

function Subjects() {
  const navigate = useNavigate();

  // State
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    class_id: "",
  });
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [subjectsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subjectsResult, classesResult] = await Promise.all([
          window.api.getSubjects(),
          window.api.getClasses(),
        ]);

        if (subjectsResult.success) setSubjects(subjectsResult.subjects);
        else toast.error(subjectsResult.message || "Failed to load subjects");

        if (classesResult.success) setClasses(classesResult.classes);
        else toast.error(classesResult.message || "Failed to load classes");
      } catch (error) {
        toast.error("Error loading data");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Form input handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.class_id) {
      toast.error("Subject name and class are required");
      return;
    }
    try {
      let result;
      if (formData.id) {
        // Update subject
        result = await window.api.updateSubject({
          id: formData.id,
          name: formData.name,
          class_id: parseInt(formData.class_id),
        });
        if (result.success) {
          setSubjects(
            subjects.map((s) =>
              s.id === formData.id
                ? {
                    ...s,
                    name: formData.name,
                    class_id: parseInt(formData.class_id),
                    className: classes.find(
                      (c) => c.id === parseInt(formData.class_id)
                    )?.name,
                  }
                : s
            )
          );
          toast.success("Subject updated!");
        }
      } else {
        // Add subject
        result = await window.api.addSubject({
          name: formData.name,
          class_id: parseInt(formData.class_id),
        });
        if (result.success) {
          setSubjects([
            ...subjects,
            {
              id: result.id,
              name: formData.name,
              class_id: parseInt(formData.class_id),
              className: classes.find(
                (c) => c.id === parseInt(formData.class_id)
              )?.name,
            },
          ]);
          toast.success("Subject added!");
        }
      }
      if (result.success) {
        setFormData({ id: null, name: "", class_id: "" });
        setShowForm(false);
      } else {
        toast.error(result.message || "Failed to save subject");
      }
    } catch (error) {
      toast.error("Error saving subject");
      console.error(error);
    }
  };

  // Edit subject
  const handleEdit = (subject) => {
    setFormData({
      id: subject.id,
      name: subject.name,
      class_id: subject.class_id,
    });
    setShowForm(true);
  };

  // Delete subject
  const handleDelete = async (id) => {
    if (window.confirm("Delete this subject?")) {
      try {
        const result = await window.api.deleteSubject(id);
        if (result.success) {
          setSubjects(subjects.filter((s) => s.id !== id));
          toast.success("Subject deleted!");
        } else {
          toast.error(result.message || "Failed to delete subject");
        }
      } catch (error) {
        toast.error("Error deleting subject");
        console.error(error);
      }
    }
  };

  // Filter and search
  const filteredSubjects = subjects.filter((subject) => {
    const matchesSearch = subject.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesClass = filterClassId
      ? subject.class_id === parseInt(filterClassId)
      : true;
    return matchesSearch && matchesClass;
  });

  // Pagination
  const indexOfLastSubject = currentPage * subjectsPerPage;
  const indexOfFirstSubject = indexOfLastSubject - subjectsPerPage;
  const currentSubjects = filteredSubjects.slice(
    indexOfFirstSubject,
    indexOfLastSubject
  );
  const totalPages = Math.ceil(filteredSubjects.length / subjectsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Handle back
  const handleBack = () => navigate("/dashboard");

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
          Subjects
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
              ? "Edit Subject"
              : "Add Subject"}
          </button>
        </div>

        {/* Subject Form */}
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
              {formData.id ? "Edit Subject" : "Add Subject"}
            </h3>
            <div
              style={{ display: "flex", gap: "8px", flexDirection: "column" }}
            >
              <input
                type="text"
                name="name"
                placeholder="Subject Name"
                value={formData.name}
                onChange={handleInputChange}
                required
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <select
                name="class_id"
                value={formData.class_id}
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
                  Select Class
                </option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
              <div style={{ display: "flex", gap: "8px" }}>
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
                    onClick={() =>
                      setFormData({ id: null, name: "", class_id: "" })
                    }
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
            placeholder="Search subject..."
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

        {/* Subjects Table */}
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
            Subject Records
          </h3>
          {loading ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>Loading...</p>
          ) : filteredSubjects.length === 0 ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>
              No subjects found.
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
                    Subject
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
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentSubjects.map((subject) => (
                  <tr key={subject.id}>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {subject.name}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {subject.className}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      <button
                        onClick={() => handleEdit(subject)}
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
                        onClick={() => handleDelete(subject.id)}
                        style={{
                          padding: "4px 8px",
                          background: "#d63031",
                          color: "white",
                          border: "none",
                          borderRadius: "3px",
                          cursor: "pointer",
                          fontSize: "12px",
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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

export default Subjects;
