import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import Select from "react-select";
import { useReactToPrint } from "react-to-print";

function Canteen() {
  const navigate = useNavigate();
  const receiptRef = useRef(null);

  // State
  const [formData, setFormData] = useState({
    student_id: null,
    amount_paid: "",
    payment_date: "",
  });
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [paymentsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  // Load data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsResult, paymentsResult] = await Promise.all([
          window.api.getStudents(),
          window.api.getCanteenPayments(),
        ]);

        if (studentsResult.success) setStudents(studentsResult.students);
        else toast.error(studentsResult.message || "Failed to load students");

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

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.student_id) {
      toast.error("Please select a student");
      return;
    }
    if (formData.amount_paid <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (!formData.payment_date) {
      toast.error("Please select a date");
      return;
    }
    try {
      const result = await window.api.addCanteenPayment({
        student_id: parseInt(formData.student_id),
        amount_paid: parseInt(formData.amount_paid),
        payment_date: formData.payment_date,
      });
      if (result.success) {
        const student = students.find(
          (s) => s.id === parseInt(formData.student_id)
        );
        setPayments([
          ...payments,
          {
            id: result.id,
            student_id: parseInt(formData.student_id),
            amount_paid: parseInt(formData.amount_paid),
            payment_date: formData.payment_date,
            name: student.name,
            className: student.className,
            departmentName: student.departmentName,
          },
        ]);
        toast.success("Payment added!");
        setFormData({ student_id: null, amount_paid: "", payment_date: "" });
        setShowForm(false);
      } else {
        toast.error(result.message || "Failed to add payment");
      }
    } catch (error) {
      toast.error("Error adding payment");
      console.error(error);
    }
  };

  // Print receipt
  // ✅ Fixed react-to-print logic for v3+
  const handlePrintReceipt = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: "Payment_Receipt",
  });

  const triggerPrint = (payment) => {
    setSelectedPayment(payment);
    // Wait for the receipt to render
    setTimeout(() => {
      handlePrintReceipt();
    }, 300);
  };

  // Filter and search
  const filteredPayments = payments.filter((payment) =>
    payment.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination
  const indexOfLastPayment = currentPage * paymentsPerPage;
  const indexOfFirstPayment = indexOfLastPayment - paymentsPerPage;
  const currentPayments = filteredPayments.slice(
    indexOfFirstPayment,
    indexOfLastPayment
  );
  const totalPages = Math.ceil(filteredPayments.length / paymentsPerPage);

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
          Canteen Payments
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
            {showForm ? "Hide Form" : "Add Payment"}
          </button>
        </div>

        {/* Payment Form */}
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
              Add Canteen Payment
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
              <input
                type="number"
                name="amount_paid"
                placeholder="Amount Paid"
                value={formData.amount_paid}
                onChange={handleInputChange}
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
                value={formData.payment_date}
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
        </div>

        {/* Payments Table */}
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
            Payment Records
          </h3>
          {loading ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>Loading...</p>
          ) : filteredPayments.length === 0 ? (
            <p style={{ padding: "10px", fontSize: "13px" }}>
              No payments found.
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
                    Amount
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Date
                  </th>
                  <th
                    style={{
                      padding: "8px",
                      textAlign: "left",
                      background: "#dfe6e9",
                      borderBottom: "1px solid #b2bec3",
                    }}
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {payment.name}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {payment.className}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      ${payment.amount_paid.toLocaleString()}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      {payment.payment_date}
                    </td>
                    <td
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid #e9ecef",
                      }}
                    >
                      <button
                        onClick={() => triggerPrint(payment)}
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
                Canteen Payment Receipt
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

export default Canteen;
