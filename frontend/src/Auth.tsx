import { useState, type FormEvent } from "react";
import {
  Music2,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
} from "lucide-react";

type AuthUser = {
  id: number;
  name: string;
  email: string;
};

type AuthProps = {
  onLogin: (token: string, user: AuthUser) => void;
};

function Auth({ onLogin }: AuthProps) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const apiUrl = import.meta.env.VITE_API_URL;

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!apiUrl) {
      setError("Backend URL is not configured.");
      return;
    }

    if (typeof onLogin !== "function") {
      setError("App login connection is missing. Check App.tsx.");
      return;
    }

    if (isSignup && !name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? "register" : "login";

      const response = await fetch(
        `${apiUrl}/api/auth/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(isSignup ? { name: name.trim() } : {}),
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (isSignup) {
        setIsSignup(false);
        setPassword("");
        setMessage("Account created successfully! Please log in.");
        return;
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      onLogin(data.token, data.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">
            <Music2 size={28} />
          </div>
          <h1>
            PULSE<span className="brand-dot">.</span>
          </h1>
        </div>

        <div className="auth-heading">
          <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>
          <p>
            {isSignup
              ? "Join PULSE and discover your music world."
              : "Sign in to continue your music journey."}
          </p>
        </div>

        <form onSubmit={submitForm}>
          {isSignup && (
            <div className="auth-input">
              <User size={19} />
              <input
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="auth-input">
            <Mail size={19} />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-input">
            <Lock size={19} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
            />

            <button
              type="button"
              className="auth-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-success">{message}</div>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isSignup
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        <div className="auth-switch">
          {isSignup
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
              setMessage("");
            }}
          >
            {isSignup ? "Login" : "Sign Up"}
          </button>
        </div>

        <div className="auth-footer">
          <Music2 size={15} />
          Feel every beat. Discover every moment.
        </div>
      </div>
    </div>
  );
}

export default Auth;