import { useEffect, useState } from "react";
import RegisterPage from "./RegisterPage.jsx";
import UsersPage from "./UsersPage.jsx";

// very small hash based router: #/ -> register form, #/users -> users table
function getRoute() {
  return window.location.hash === "#/users" ? "users" : "register";
}

export default function App() {
  const [route, setRoute] = useState(getRoute());

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <>
      <nav className="navbar">
        <span className="brand">Registration App</span>
        <div className="nav-links">
          <a href="#/" className={route === "register" ? "active" : ""}>Register</a>
          <a href="#/users" className={route === "users" ? "active" : ""}>Registered Users</a>
        </div>
      </nav>

      {route === "users" ? <UsersPage /> : <RegisterPage />}
    </>
  );
}
