import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import API from "../axios";

interface LoginResponse {
  token: string;
  username?: string;
  role?: string;
}

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      const response = await API.post<LoginResponse>("/auth/login", {
        username,
        password,
      });

      const { token, username: name, role } = response.data;

      localStorage.setItem("token", token);
      if (name) localStorage.setItem("username", name);
      if (role) localStorage.setItem("role", role);

      window.dispatchEvent(new Event("authChanged"));
      navigate("/");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: unknown } };
      const data = axiosErr?.response?.data;
      if (typeof data === "string" && data) {
        setError(data);
      } else {
        setError("Login failed");
      }
    }
  }

  function handleUsernameChange(e: ChangeEvent<HTMLInputElement>) {
    setUsername(e.target.value);
  }

  function handlePasswordChange(e: ChangeEvent<HTMLInputElement>) {
    setPassword(e.target.value);
  }

  let errorAlert = null;
  if (error) {
    errorAlert = <div className="alert alert-danger">{error}</div>;
  }

  return (
    <div className="container" style={{ marginTop: 80, maxWidth: 480 }}>
      <div className="card p-3">
        <h4 className="mb-3">Login</h4>
        {errorAlert}
        <form onSubmit={function (e) { void submit(e); }}>
          <div className="mb-2">
            <label className="form-label">Username</label>
            <input className="form-control" value={username} onChange={handleUsernameChange} />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" value={password} onChange={handlePasswordChange} />
          </div>
          <button className="btn btn-primary">Login</button>
        </form>
      </div>
    </div>
  );
}

export default Login;
