import { useState } from "react";
import { validateField, validateAll } from "./validators.js";

const initialValues = { name: "", email: "", phone: "", password: "", confirmPassword: "" };

const fields = [
  { name: "name", label: "Name", type: "text", placeholder: "Enter your name" },
  { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
  { name: "phone", label: "Phone No", type: "tel", placeholder: "10 digit number", maxLength: 10 },
  { name: "password", label: "Password", type: "password", placeholder: "Letter, digit & special character" },
  { name: "confirmPassword", label: "Confirm Password", type: "password", placeholder: "Re-enter password" },
];

export default function RegisterPage() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    setErrors((prev) => {
      const updated = { ...prev, [name]: validateField(name, value, next) };
      // keep confirm password in sync when password changes
      if (name === "password" && next.confirmPassword) {
        updated.confirmPassword = validateField("confirmPassword", next.confirmPassword, next);
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    const validationErrors = validateAll(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (res.ok) {
        setStatus({ type: "success", message: data.message });
        setValues(initialValues);
        setErrors({});
      } else {
        if (data.errors) setErrors(data.errors); // backend validation errors
        setStatus({ type: "error", message: data.message || "Please fix the errors below." });
      }
    } catch {
      setStatus({ type: "error", message: "Cannot reach the server. Is the backend running?" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <form className="card" onSubmit={handleSubmit} noValidate>
        <h2>Register</h2>

        {status.message && <div className={`alert ${status.type}`}>{status.message}</div>}

        {fields.map((f) => (
          <div className="field" key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              placeholder={f.placeholder}
              maxLength={f.maxLength}
              value={values[f.name]}
              onChange={handleChange}
              className={errors[f.name] ? "invalid" : ""}
            />
            {errors[f.name] && <span className="error">{errors[f.name]}</span>}
          </div>
        ))}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? "Submitting..." : "Submit"}
        </button>
      </form>
    </div>
  );
}
