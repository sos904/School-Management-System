import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import Select from "react-select";
import { useReactToPrint } from "react-to-print";

function SchoolFees() {
  const navigate = useNavigate();
  const receiptRef = useRef(null); // Ref for receipt DOM element

  // State
  const [feeFormData, setFeeFormData] = useState({
    department_id: "",
    amount: "",
  });
  const [paymentFormData, setPaymentFormData] = useState({
    student_id: null,
    amount_paid: "",
    payment_date: "",
  });
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentFees, setDepartmentFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [studentsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null); // For printing

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          studentsResult,
          classesResult,
          departmentsResult,
          feesResult,
          paymentsResult,
        ] = await Promise.all([
          window.api.getStudents(),
          window.api.getClasses(),
          window.api.getDepartments(),
          window.api.getDepartmentFees(),
          window.api.getPayments(),
        ]);

        if (studentsResult.success) setStudents(studentsResult.students);
        else toast.error(studentsResult.message || "Failed to load students");

        if (classesResult.success) setClasses(classesResult.classes);
        else toast.error(classesResult.message || "Failed to load classes");

        if (departmentsResult.success)
          setDepartments(departmentsResult.departments);
        else
          toast.error(
            departmentsResult.message || "Failed to load departments"
          );

        if (feesResult.success) setDepartmentFees(feesResult.departmentFees);
        else
          toast.error(feesResult.message || "Failed to load department fees");

        if (paymentsResult.success) setPayments(paymentsResult.payments);
        else toast.error(paymentsResult.message || "Failed to load payments");
      } catch (error) {
        toast.error("Error loading data");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Form input handlers
  const handleFeeInputChange = (e) => {
    const { name, value } = e.target;
    setFeeFormData({ ...feeFormData, [name]: value });
  };

  const handlePaymentInputChange = (e) => {
    const { name, value } = e.target;
    setPaymentFormData({ ...paymentFormData, [name]: value });
  };

  const handleStudentSelect = (selectedOption) => {
    setPaymentFormData({
      ...paymentFormData,
      student_id: selectedOption ? selectedOption.value : null,
    });
  };

  // Form submissions
  const handleFeeSubmit = async (e) => {
    e.preventDefault();
    if (feeFormData.amount <= 0) {
      toast.error("Fee amount must be positive");
      return;
    }
    try {
      const result = await window.api.setDepartmentFee({
        department_id: parseInt(feeFormData.department_id),
        amount: parseInt(feeFormData.amount),
      });
      if (result.success) {
        const deptData = departments.find(
          (d) => d.id === parseInt(feeFormData.department_id)
        );
        setDepartmentFees([
          ...departmentFees.filter(
            (fee) => fee.department_id !== parseInt(feeFormData.department_id)
          ),
          {
            department_id: parseInt(feeFormData.department_id),
            amount: parseInt(feeFormData.amount),
            departmentName: deptData.name,
          },
        ]);
        toast.success("Department fee updated!");
        setFeeFormData({ department_id: "", amount: "" });
        setShowFeeForm(false);
      } else {
        toast.error(result.message || "Failed to update department fee");
      }
    } catch (error) {
      toast.error("Error updating department fee");
      console.error(error);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentFormData.student_id) {
      toast.error("Please select a student");
      return;
    }
    if (paymentFormData.amount_paid <= 0) {
      toast.error("Payment amount must be positive");
      return;
    }
    try {
      const result = await window.api.addPayment({
        student_id: parseInt(paymentFormData.student_id),
        amount_paid: parseInt(paymentFormData.amount_paid),
        payment_date: paymentFormData.payment_date,
      });
      if (result.success) {
        const student = students.find(
          (s) => s.id === parseInt(paymentFormData.student_id)
        );
        setPayments([
          ...payments,
          {
            id: result.id,
            student_id: parseInt(paymentFormData.student_id),
            amount_paid: parseInt(paymentFormData.amount_paid),
            payment_date: paymentFormData.payment_date,
            name: student.name,
            className: student.className,
            departmentName: student.departmentName,
          },
        ]);
        toast.success("Payment added!");
        setPaymentFormData({
          student_id: null,
          amount_paid: "",
          payment_date: "",
        });
        setShowPaymentForm(false);
      } else {
        toast.error(result.message || "Failed to add payment");
      }
    } catch (error) {
      toast.error("Error adding payment");
      console.error(error);
    }
  };

  // Promote student
  const handlePromote = async (studentId, currentClassId) => {
    const currentClass = classes.find((c) => c.id === currentClassId);
    const nextClasses = classes
      .filter(
        (c) =>
          c.department_id === currentClass.department_id &&
          c.id > currentClassId
      )
      .sort((a, b) => a.id - b.id);
    const nextClass = nextClasses[0];
    if (!nextClass) {
      toast.error("No higher class available");
      return;
    }
    if (window.confirm(`Promote to ${nextClass.name}?`)) {
      try {
        const result = await window.api.promoteStudent({
          student_id: studentId,
          new_class_id: nextClass.id,
        });
        if (result.success) {
          setStudents(
            students.map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    class_id: nextClass.id,
                    className: nextClass.name,
                    department_id: nextClass.department_id,
                  }
                : s
            )
          );
          setPayments(
            payments.map((p) =>
              p.student_id === studentId
                ? { ...p, className: nextClass.name }
                : p
            )
          );
          toast.success("Student promoted!");
        } else {
          toast.error(result.message || "Failed to promote student");
        }
      } catch (error) {
        toast.error("Error promoting student");
        console.error(error);
      }
    }
  };

  // Print receipt
  const handlePrintReceipt = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: "Payment_Receipt",
  });

  // ✅ Trigger print only after the selectedPayment is set and rendered
  useEffect(() => {
    if (selectedPayment && receiptRef.current) {
      const timer = setTimeout(() => {
        handlePrintReceipt();
      }, 200); // wait a bit for DOM to render
      return () => clearTimeout(timer);
    }
  }, [selectedPayment]);
  const triggerPrint = (payment) => {
    setSelectedPayment(payment);
  };

  // Calculate fees
  const calculateStudentFees = (studentId, departmentId) => {
    const totalPaid = payments
      .filter((p) => p.student_id === studentId)
      .reduce((sum, p) => sum + p.amount_paid, 0);
    const departmentFee =
      departmentFees.find((f) => f.department_id === departmentId)?.amount || 0;
    return { totalPaid, amountLeft: Math.max(0, departmentFee - totalPaid) };
  };

  // Filter and search
  const filteredStudents = students.filter((student) => {
    const matchesSearch = student.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesClass = filterClassId
      ? student.class_id === parseInt(filterClassId)
      : true;
    return matchesSearch && matchesClass;
  });

  // Pagination
  const indexOfLastStudent = currentPage * studentsPerPage;
  const indexOfFirstStudent = indexOfLastStudent - studentsPerPage;
  const currentStudents = filteredStudents.slice(
    indexOfFirstStudent,
    indexOfLastStudent
  );
  const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Autocomplete options
  const studentOptions = students.map((student) => ({
    value: student.id,
    label: `${student.name} (${student.className})`,
  }));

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
          School Fees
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

        {/* Toggle Buttons */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
          <button
            onClick={() => setShowFeeForm(!showFeeForm)}
            style={{
              padding: "6px 12px",
              background: showFeeForm ? "#dfe6e9" : "#0984e3",
              color: showFeeForm ? "#2d3436" : "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {showFeeForm ? "Hide Fee Form" : "Set Fee"}
          </button>
          <button
            onClick={() => setShowPaymentForm(!showPaymentForm)}
            style={{
              padding: "6px 12px",
              background: showPaymentForm ? "#dfe6e9" : "#0984e3",
              color: showPaymentForm ? "#2d3436" : "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            {showPaymentForm ? "Hide Payment Form" : "Add Payment"}
          </button>
        </div>

        {/* Set Department Fee Form */}
        {showFeeForm && (
          <form
            onSubmit={handleFeeSubmit}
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
              Set Department Fee
            </h3>
            <div
              style={{ display: "flex", gap: "8px", flexDirection: "column" }}
            >
              <select
                name="department_id"
                value={feeFormData.department_id}
                onChange={handleFeeInputChange}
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
                type="number"
                name="amount"
                placeholder="Fee Amount"
                value={feeFormData.amount}
                onChange={handleFeeInputChange}
                required
                min="0"
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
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
                }}
              >
                Set Fee
              </button>
            </div>
          </form>
        )}

        {/* Add Payment Form */}
        {showPaymentForm && (
          <form
            onSubmit={handlePaymentSubmit}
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
              Add Payment
            </h3>
            <div
              style={{ display: "flex", gap: "8px", flexDirection: "column" }}
            >
              <Select
                options={studentOptions}
                value={studentOptions.find(
                  (option) => option.value === paymentFormData.student_id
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
              <input
                type="number"
                name="amount_paid"
                placeholder="Amount Paid"
                value={paymentFormData.amount_paid}
                onChange={handlePaymentInputChange}
                required
                min="0"
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
              <input
                type="date"
                name="payment_date"
                value={paymentFormData.payment_date}
                onChange={handlePaymentInputChange}
                required
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #dfe6e9",
                  outline: "none",
                  fontSize: "13px",
                }}
              />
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
                }}
              >
                Add Payment
              </button>
            </div>
          </form>
        )}

        {/* Department Fees */}
        <div
          style={{
            background: "#f8f9fa",
            borderRadius: "6px",
            padding: "10px",
            marginBottom: "10px",
          }}
        >
          <h3
            style={{ fontSize: "14px", fontWeight: "500", marginBottom: "8px" }}
          >
            Department Fees
          </h3>
          {departmentFees.length === 0 ? (
            <p style={{ fontSize: "13px" }}>No fees set.</p>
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
                    Department
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Fee
                  </th>
                </tr>
              </thead>
              <tbody>
                {departmentFees.map((fee) => (
                  <tr key={fee.department_id}>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {fee.departmentName}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      ${fee.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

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
            placeholder="Search student..."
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

        {/* Fee Records */}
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
            Fee Records
          </h3>
          {loading ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>Loading...</p>
          ) : filteredStudents.length === 0 ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>
              No students found.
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
                    Paid
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Left
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Last Payment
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
                {currentStudents.map((student) => {
                  const { totalPaid, amountLeft } = calculateStudentFees(
                    student.id,
                    student.department_id
                  );
                  const lastPayment = payments
                    .filter((p) => p.student_id === student.id)
                    .sort(
                      (a, b) =>
                        new Date(b.payment_date) - new Date(a.payment_date)
                    )[0];
                  return (
                    <tr
                      key={student.id}
                      style={{
                        background: amountLeft > 0 ? "#fff5f5" : "#e6ffed",
                      }}
                    >
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        {student.name}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        {student.departmentName}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        {student.className}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        ${totalPaid.toLocaleString()}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        ${amountLeft.toLocaleString()}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        {lastPayment ? lastPayment.payment_date : "None"}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #e9ecef",
                        }}
                      >
                        <button
                          onClick={() =>
                            handlePromote(student.id, student.class_id)
                          }
                          style={{
                            padding: "4px 8px",
                            background: "#00b894",
                            color: "white",
                            border: "none",
                            borderRadius: "3px",
                            cursor: "pointer",
                            fontSize: "12px",
                            marginRight: "4px",
                          }}
                        >
                          Promote
                        </button>
                        {lastPayment && (
                          <button
                            onClick={() => triggerPrint(lastPayment)}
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
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Receipt Component */}
        <div style={{ position: "absolute", left: "-9999px" }}>
          {selectedPayment && (
            <div
              ref={receiptRef}
              style={{
                padding: "15px",
                fontFamily: "'Roboto', sans-serif",
                maxWidth: "500px",
                background: "white",
                border: "1px solid #dfe6e9",
                borderRadius: "6px",
              }}
            >
              <h2
                style={{
                  textAlign: "center",
                  fontSize: "18px",
                  marginBottom: "10px",
                }}
              >
                Payment Receipt
              </h2>
              <p style={{ fontSize: "13px" }}>
                <strong>Student:</strong> {selectedPayment.name}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Class:</strong> {selectedPayment.className}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Department:</strong> {selectedPayment.departmentName}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Amount Paid:</strong> $
                {selectedPayment.amount_paid.toLocaleString()}
              </p>
              <p style={{ fontSize: "13px" }}>
                <strong>Date:</strong> {selectedPayment.payment_date}
              </p>
              <p
                style={{
                  marginTop: "10px",
                  textAlign: "center",
                  color: "#636e72",
                  fontSize: "12px",
                }}
              >
                Thank you for your payment!
              </p>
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

export default SchoolFees;
