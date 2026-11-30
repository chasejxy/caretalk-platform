
import { useState } from "react";
import type { FormEvent } from "react";

interface LoginFormProps {
  loading: boolean;
  onLogin: (
    email: string,
    password: string
  ) => Promise<void>;
}

export function LoginForm({
  loading,
  onLogin
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    await onLogin(email.trim(), password);

    setPassword("");
  }

  return (
    <section className="panel login-panel">
      <h2>Welcome back</h2>

      <p className="subtitle">
        Sign in to your staff account.
      </p>

      <form
        className="login-form"
        onSubmit={handleSubmit}
      >
        <div className="form-field">
          <label htmlFor="email">
            Email address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="Enter your email address"
            value={email}
            onChange={event =>
              setEmail(event.target.value)
            }
            disabled={loading}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="password">
            Password
          </label>

          <div className="password-wrapper">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={event =>
                setPassword(event.target.value)
              }
              disabled={loading}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowPassword(previous => !previous)
              }
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="primary login-button"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="security-note">
        Authorized healthcare staff only
      </p>
    </section>
  );
}
