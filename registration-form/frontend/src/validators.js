// Client-side validation (mirrors backend/validators.js)
const NAME_RE = /^[A-Za-z][A-Za-z\s.'-]*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\d{10}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,}$/;

export function validateField(field, value, values = {}) {
  switch (field) {
    case "name":
      if (!value.trim()) return "Name is required";
      if (!NAME_RE.test(value.trim())) return "Name must not contain numbers or invalid characters";
      return "";
    case "email":
      if (!value.trim()) return "Email is required";
      if (!EMAIL_RE.test(value.trim())) return "Enter a valid email address";
      return "";
    case "phone":
      if (!value) return "Phone number is required";
      if (!PHONE_RE.test(value)) return "Phone number must be exactly 10 digits";
      return "";
    case "password":
      if (!value) return "Password is required";
      if (!PASSWORD_RE.test(value))
        return "Password must be 8+ characters with a letter, a digit and a special character";
      return "";
    case "confirmPassword":
      if (!value) return "Please confirm your password";
      if (value !== values.password) return "Passwords do not match";
      return "";
    default:
      return "";
  }
}

export function validateAll(values) {
  const errors = {};
  Object.keys(values).forEach((f) => {
    const msg = validateField(f, values[f], values);
    if (msg) errors[f] = msg;
  });
  return errors;
}
