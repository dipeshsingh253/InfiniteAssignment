import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { ApiError, api, startGoogleLogin } from "../lib/api";

const initialState = {
  name: "",
  email: "",
  password: "",
};

export default function AuthScreen({ onAuthenticated }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response =
        mode === "register"
          ? await api.register(form)
          : await api.login({
              email: form.email,
              password: form.password,
            });

      onAuthenticated(response.access_token);
      navigate("/app/coins", { replace: true });
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setError(requestError.message);
      } else {
        setError("Could not complete the request. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-panel auth-panel--compact">
        <div className="mode-switch" role="tablist" aria-label="Auth mode">
          <button
            type="button"
            className={mode === "login" ? "mode-switch__active" : ""}
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "mode-switch__active" : ""}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" ? (
            <label>
              <span>Name</span>
              <input
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Dipesh Singh"
                required
              />
            </label>
          ) : null}

          <label>
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="dipesh@example.com"
              required
            />
          </label>

          <label>
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="Secret@123"
              required
            />
          </label>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading
              ? "Working..."
              : mode === "register"
                ? "Create account"
                : "Sign in"}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={startGoogleLogin}
            disabled={loading}
          >
            Continue with Google
          </button>

          {error ? <p className="form-error">{error}</p> : null}
          <p className="form-hint">
            Passwords must include upper, lower, number, and symbol.
          </p>
        </form>
      </section>
    </main>
  );
}
