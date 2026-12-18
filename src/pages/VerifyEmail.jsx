import { useEffect, useRef, useState } from "react";
import { verifyEmail } from "../services/api";

export default function VerifyEmail() {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
      setMessage("The verification link is missing a token.");
      setStatus("error");
      return;
    }

    verifyEmail(token)
      .then(() => setStatus("ok"))
      .catch((err) => {
        setMessage(err.message || "");
        setStatus("error");
      });
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#f1f5f9",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#fff",
          padding: 32,
          borderRadius: 12,
          maxWidth: 420,
          width: "100%",
          textAlign: "center",
          border: "1px solid #e2e8f0",
        }}
      >
        {status === "loading" && <p>Verifying your email...</p>}

        {status === "ok" && (
          <>
            <h2>Email verified ✅</h2>
            <p>Your account is now active.</p>
            <a href="/" style={{ color: "#2563eb" }}>
              Go to login
            </a>
          </>
        )}

        {status === "error" && (
          <>
            <h2>Invalid or expired link</h2>
            {message && <p style={{ color: "#64748b" }}>{message}</p>}
            <a href="/" style={{ color: "#2563eb" }}>
              Back to home
            </a>
          </>
        )}
      </div>
    </div>
  );
}
