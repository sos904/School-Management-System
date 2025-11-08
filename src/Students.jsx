import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

function Students() {
  const navigate = useNavigate();

  // State for form inputs
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    gender: "",
    date_of_birth: "",
    class_id: "",
    department_id: "",
    address: "",
    parent_name: "",
    parent_phone: "",
  });

  // State for student data, departments, and classes
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load students, departments, and classes on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsResult, departmentsResult, classesResult] =
          await Promise.all([
            window.api.getStudents(),
            window.api.getDepartments(),
            window.api.getClasses(),
          ]);

        if (studentsResult.success) {
          setStudents(studentsResult.students);
        } else {
          toast.error(studentsResult.message || "Failed to load students");
        }

        if (departmentsResult.success) {
          setDepartments(departmentsResult.departments);
        } else {
          toast.error(
            departmentsResult.message || "Failed to load departments"
          );
        }

        if (classesResult.success) {
          setClasses(classesResult.classes);
        } else {
          toast.error(classesResult.message || "Failed to load classes");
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

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Handle form submission (add or update student)
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (formData.id !== null) {
        // Update existing student
        const result = await window.api.updateStudent(formData);
        if (result.success) {
          setStudents(
            students.map((student) =>
              student.id === formData.id
                ? {
                    ...formData,
                    className: classes.find(
                      (c) => c.id === parseInt(formData.class_id)
                    )?.name,
                    departmentName: departments.find(
                      (d) => d.id === parseInt(formData.department_id)
                    )?.name,
                  }
                : student
            )
          );
          toast.success("Student updated successfully!");
        } else {
          toast.error(result.message || "Failed to update student");
        }
      } else {
        // Add new student
        const result = await window.api.addStudent(formData);
        if (result.success) {
          setStudents([
            ...students,
            {
              ...formData,
              id: result.id,
              className: classes.find(
                (c) => c.id === parseInt(formData.class_id)
              )?.name,
              departmentName: departments.find(
                (d) => d.id === parseInt(formData.department_id)
              )?.name,
            },
          ]);
          toast.success("Student added successfully!");
        } else {
          toast.error(result.message || "Failed to add student");
        }
      }
      // Reset form
      setFormData({
        id: null,
        name: "",
        gender: "",
        date_of_birth: "",
        class_id: "",
        department_id: "",
        address: "",
        parent_name: "",
        parent_phone: "",
      });
    } catch (error) {
      toast.error("Error saving student");
      console.error(error);
    }
  };

  // Handle edit button click
  const handleEdit = (student) => {
    setFormData({
      id: student.id,
      name: student.name,
      gender: student.gender,
      date_of_birth: student.date_of_birth,
      class_id: student.class_id,
      department_id: student.department_id,
      address: student.address,
      parent_name: student.parent_name,
      parent_phone: student.parent_phone,
    });
  };

  // Handle delete button click
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      try {
        const result = await window.api.deleteStudent(id);
        if (result.success) {
          setStudents(students.filter((student) => student.id !== id));
          toast.success("Student deleted successfully!");
        } else {
          toast.error(result.message || "Failed to delete student");
        }
      } catch (error) {
        toast.error("Error deleting student");
        console.error(error);
      }
    }
  };

  // Handle back button click
  const handleBack = () => {
    navigate("/dashboard");
  };

  return (
    <div
      style={{
        padding: "40px",
        fontFamily: "Arial, sans-serif",
        background: "linear-gradient(135deg, #74ebd5 0%, #ACB6E5 100%)",
        minHeight: "100vh",
      }}
    >
      <Toaster position="top-center" />
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <h2 style={{ color: "#333", marginBottom: "20px" }}>Students</h2>

        {/* Back Button */}
        <button
          onClick={handleBack}
          style={{
            marginBottom: "20px",
            padding: "10px 20px",
            backgroundColor: "#2575fc",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          Back to Dashboard
        </button>

        {/* Student Form */}
        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
            marginBottom: "30px",
          }}
        >
          <h3 style={{ color: "#333", marginBottom: "15px" }}>
            {formData.id !== null ? "Edit Student" : "Add Student"}
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "15px",
            }}
          >
            <input
              type="text"
              name="name"
              placeholder="Student Name"
              value={formData.name}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            />
            <select
              name="gender"
              value={formData.gender}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            >
              <option value="" disabled>
                Select Gender
              </option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="date"
              name="date_of_birth"
              value={formData.date_of_birth}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            />
            <select
              name="class_id"
              value={formData.class_id}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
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
            <select
              name="department_id"
              value={formData.department_id}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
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
              type="text"
              name="address"
              placeholder="Residential Address"
              value={formData.address}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            />
            <input
              type="text"
              name="parent_name"
              placeholder="Parent Name"
              value={formData.parent_name}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            />
            <input
              type="tel"
              name="parent_phone"
              placeholder="Parent Phone Number"
              value={formData.parent_phone}
              onChange={handleInputChange}
              required
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #ccc",
                outline: "none",
                fontSize: "14px",
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              marginTop: "15px",
              padding: "10px 20px",
              backgroundColor: "#2575fc",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            {formData.id !== null ? "Update Student" : "Add Student"}
          </button>
        </form>

        {/* Students Table */}
        <div
          style={{
            backgroundColor: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
            overflowX: "auto",
          }}
        >
          <h3 style={{ color: "#333", marginBottom: "15px" }}>Student List</h3>
          {loading ? (
            <p>Loading students...</p>
          ) : students.length === 0 ? (
            <p>No students found.</p>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "14px",
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Name
                  </th>
                  <th
                    style={{
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                      color: "#000",
                    }}
                  >
                    Gender
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Date of Birth
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Class
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Department
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Address
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Parent Name
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Parent Phone
                  </th>
                  <th
                    style={{
                      color: "#000",
                      borderBottom: "2px solid #ccc",
                      padding: "10px",
                      textAlign: "left",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.name}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.gender}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.date_of_birth}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.className}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.departmentName}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.address}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.parent_name}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      {student.parent_phone}
                    </td>
                    <td
                      style={{
                        color: "#000",
                        padding: "10px",
                        borderBottom: "1px solid #eee",
                      }}
                    >
                      <button
                        onClick={() => handleEdit(student)}
                        style={{
                          padding: "5px 10px",
                          backgroundColor: "#10ac84",
                          color: "white",
                          border: "none",
                          borderRadius: "5px",
                          cursor: "pointer",
                          marginRight: "5px",
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(student.id)}
                        style={{
                          padding: "5px 10px",
                          backgroundColor: "#ee5253",
                          color: "white",
                          border: "none",
                          borderRadius: "5px",
                          cursor: "pointer",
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
      </div>
    </div>
  );
}

export default Students;
