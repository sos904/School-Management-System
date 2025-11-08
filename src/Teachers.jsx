import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

function Teachers() {
  const navigate = useNavigate();

  // State
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    gender: "",
    date_of_birth: "",
    department_id: "",
    phone_number: "",
    address: "",
  });
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [teachersPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartmentId, setFilterDepartmentId] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teachersResult, departmentsResult] = await Promise.all([
          window.api.getTeachers(),
          window.api.getDepartments(),
        ]);

        if (teachersResult.success) setTeachers(teachersResult.teachers);
        else toast.error(teachersResult.message || "Failed to load teachers");

        if (departmentsResult.success)
          setDepartments(departmentsResult.departments);
        else
          toast.error(
            departmentsResult.message || "Failed to load departments"
          );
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
    if (!formData.name || !formData.department_id) {
      toast.error("Name and department are required");
      return;
    }
    try {
      let result;
      if (formData.id) {
        // Update teacher
        result = await window.api.updateTeacher(formData);
        if (result.success) {
          setTeachers(
            teachers.map((t) =>
              t.id === formData.id
                ? {
                    ...formData,
                    departmentName: departments.find(
                      (d) => d.id === parseInt(formData.department_id)
                    )?.name,
                  }
                : t
            )
          );
          toast.success("Teacher updated!");
        }
      } else {
        // Add teacher
        result = await window.api.addTeacher({
          name: formData.name,
          gender: formData.gender,
          date_of_birth: formData.date_of_birth,
          department_id: parseInt(formData.department_id),
          phone_number: formData.phone_number,
          address: formData.address,
        });
        if (result.success) {
          setTeachers([
            ...teachers,
            {
              id: result.id,
              name: formData.name,
              gender: formData.gender,
              date_of_birth: formData.date_of_birth,
              department_id: parseInt(formData.department_id),
              phone_number: formData.phone_number,
              address: formData.address,
              departmentName: departments.find(
                (d) => d.id === parseInt(formData.department_id)
              )?.name,
            },
          ]);
          toast.success("Teacher added!");
        }
      }
      if (result.success) {
        setFormData({
          id: null,
          name: "",
          gender: "",
          date_of_birth: "",
          department_id: "",
          phone_number: "",
          address: "",
        });
        setShowForm(false);
      } else {
        toast.error(result.message || "Failed to save teacher");
      }
    } catch (error) {
      toast.error("Error saving teacher");
      console.error(error);
    }
  };

  // Edit teacher
  const handleEdit = (teacher) => {
    setFormData({
      id: teacher.id,
      name: teacher.name,
      gender: teacher.gender || "",
      date_of_birth: teacher.date_of_birth || "",
      department_id: teacher.department_id || "",
      phone_number: teacher.phone_number || "",
      address: teacher.address || "",
    });
    setShowForm(true);
  };

  // Delete teacher
  const handleDelete = async (id) => {
    if (window.confirm("Delete this teacher?")) {
      try {
        const result = await window.api.deleteTeacher(id);
        if (result.success) {
          setTeachers(teachers.filter((t) => t.id !== id));
          toast.success("Teacher deleted!");
        } else {
          toast.error(result.message || "Failed to delete teacher");
        }
      } catch (error) {
        toast.error("Error deleting teacher");
        console.error(error);
      }
    }
  };

  // Filter and search
  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch = teacher.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesDepartment = filterDepartmentId
      ? teacher.department_id === parseInt(filterDepartmentId)
      : true;
    return matchesSearch && matchesDepartment;
  });

  // Pagination
  const indexOfLastTeacher = currentPage * teachersPerPage;
  const indexOfFirstTeacher = indexOfLastTeacher - teachersPerPage;
  const currentTeachers = filteredTeachers.slice(
    indexOfFirstTeacher,
    indexOfLastTeacher
  );
  const totalPages = Math.ceil(filteredTeachers.length / teachersPerPage);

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
          Teachers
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
              ? "Edit Teacher"
              : "Add Teacher"}
          </button>
        </div>

        {/* Teacher Form */}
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
              {formData.id ? "Edit Teacher" : "Add Teacher"}
            </h3>
            <div
              style={{ display: "flex", gap: "8px", flexDirection: "column" }}
            >
              <input
                type="text"
                name="name"
                placeholder="Name"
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
                name="gender"
                value={formData.gender}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <select
                name="department_id"
                value={formData.department_id}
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
                  Select Department
                </option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                name="phone_number"
                placeholder="Phone Number"
                value={formData.phone_number}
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
                name="address"
                placeholder="Address"
                value={formData.address}
                onChange={handleInputChange}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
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
                      setFormData({
                        id: null,
                        name: "",
                        gender: "",
                        date_of_birth: "",
                        department_id: "",
                        phone_number: "",
                        address: "",
                      })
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
            placeholder="Search teacher..."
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
            value={filterDepartmentId}
            onChange={(e) => {
              setFilterDepartmentId(e.target.value);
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
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {/* Teachers Table */}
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
            Teacher Records
          </h3>
          {loading ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>Loading...</p>
          ) : filteredTeachers.length === 0 ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>
              No teachers found.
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
                    Name
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Gender
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    DOB
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Dept
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Phone
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Address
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
                {currentTeachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.name}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.gender || "N/A"}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.date_of_birth || "N/A"}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.departmentName}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.phone_number || "N/A"}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {teacher.address || "N/A"}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      <button
                        onClick={() => handleEdit(teacher)}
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
                        onClick={() => handleDelete(teacher.id)}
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

export default Teachers;
