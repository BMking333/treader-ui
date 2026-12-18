import { useEffect, useRef, useState } from "react";
import { verifyEmail, apiPost } from "../services/api";

const COOLDOWN = 60;
const mailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

const CONTENT = {
  ok: {
    tone: "ok",
    title: "Email verified",
    text: "Your email address has been confirmed and your account is now active.",
    cta: "Continue to login",
  },
  already: {
    tone: "info",
    title: "Already verified",
    text: "This email address has already been confirmed. You can log in to your account.",
    cta: "Go to login",
  },
  expired: {
    tone: "warn",
    title: "Link expired",
    text: "This confirmation link has expired or was replaced by a newer one. Enter your email to receive a new link.",
  },
  invalid: {
    tone: "bad",
    title: "Invalid link",
    text: "This confirmation link is not valid. Enter your email to receive a new link.",
  },
  network: {
    tone: "bad",
    title: "Connection problem",
    text: "We could not reach the server. Please check your connection and try again.",
  },
};

const ICONS = {
  ok: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  info: (
    <>
      <path d="M12 11v6" />
      <path d="M12 7v.01" />
    </>
  ),
  warn: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  bad: (
    <>
      <path d="M12 7v6" />
      <path d="M12 17v.01" />
    </>
  ),
};

function Icon({ tone }) {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[tone]}
    </svg>
  );
}

export default function VerifyEmail() {
  const [status, setStatus] = useState("loading");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
  const [cool, setCool] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
      setStatus("invalid");
      return;
    }

    verifyEmail(token)
      .then((r) => {
        const s = r && r.status;
        setStatus(CONTENT[s] ? s : "invalid");
      })
      .catch((err) => setStatus(err && err.status ? "invalid" : "network"));
  }, []);

  useEffect(() => {
    if (cool <= 0) return undefined;
    const id = setTimeout(() => setCool((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cool]);

  const resend = async () => {
    if (busy || cool > 0) return;
    const mail = email.trim().toLowerCase();

    if (!mailOk(mail)) {
      setFormError("Enter a valid email address.");
      return;
    }

    setFormError("");
    setBusy(true);

    try {
      await apiPost("/auth/resend-confirm", { email: mail });
      setSent(true);
      setCool(COOLDOWN);
    } catch (e) {
      setFormError((e && e.message) || "Something went wrong. Please try again.");
    }

    setBusy(false);
  };

  const c = CONTENT[status];
  const canResend = status === "expired" || status === "invalid";

  return (
    <div className="vf">
      <style>{CSS}</style>

      <div className="vf-card">
        <div className="vf-brand">cexvo</div>

        {status === "loading" && (
          <div className="vf-body" role="status">
            <div className="vf-spin" />
            <h1>Verifying your email</h1>
            <p>Please wait a moment.</p>
          </div>
        )}

        {c && (
          <div className="vf-body" role="status">
            <div className={"vf-ic " + c.tone}>
              <Icon tone={c.tone} />
            </div>
            <h1>{c.title}</h1>
            <p>{c.text}</p>

            {c.cta && (
              <a className="vf-btn" href="/login">
                {c.cta}
              </a>
            )}

            {status === "network" && (
              <button
                type="button"
                className="vf-btn"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            )}

            {canResend && !sent && (
              <div className="vf-form">
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && resend()}
                  className={formError ? "err" : ""}
                />
                {formError && <div className="vf-er">{formError}</div>}
                <button
                  type="button"
                  className="vf-btn"
                  onClick={resend}
                  disabled={busy}
                >
                  {busy ? "Sending..." : "Send new link"}
                </button>
              </div>
            )}

            {canResend && sent && (
              <div className="vf-sent">
                <p>
                  If this email is registered and not yet verified, a new link has been sent
                  to <b>{email.trim().toLowerCase()}</b>. Check your spam folder too.
                </p>
                <button
                  type="button"
                  className="vf-link"
                  onClick={resend}
                  disabled={busy || cool > 0}
                >
                  {cool > 0 ? `Resend in ${cool}s` : "Resend email"}
                </button>
              </div>
            )}

            {(status === "expired" || status === "invalid" || status === "network") && (
              <a className="vf-link" href="/">
                Back to home
              </a>
            )}
          </div>
        )}
      </div>

      <div className="vf-foot">&copy; {new Date().getFullYear()} cexvo. All rights reserved.</div>
    </div>
  );
}

const CSS = `
.vf, .vf * { box-sizing: border-box; }
.vf {
  --bg: #f1f5f9; --card: #ffffff; --line: #e2e8f0; --text: #0f172a;
  --muted: #64748b; --field: #f8fafc; --ok: #0fa968; --info: #2f8cff;
  --warn: #d89a1f; --bad: #e0415f;
  min-height: 100vh; width: 100%;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 16px; padding: 24px 16px;
  background: var(--bg); color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
}
@media (prefers-color-scheme: dark) {
  .vf {
    --bg: #070d1a; --card: #121c30; --line: #22314b; --text: #f1f5fb;
    --muted: #8fa0ba; --field: #0b1424;
  }
}
.vf-card {
  width: 100%; max-width: 440px; overflow: hidden;
  background: var(--card); border: 1px solid var(--line); border-radius: 20px;
  box-shadow: 0 20px 50px rgba(15, 30, 60, .10);
}
.vf-brand {
  padding: 20px 28px; background: #0f172a; color: #fff;
  font-size: 22px; font-weight: 700; letter-spacing: .5px;
}
.vf-body { padding: 36px 28px 32px; text-align: center; }
.vf-body h1 { margin: 0 0 10px; font-size: 24px; line-height: 1.25; font-weight: 800; }
.vf-body p { margin: 0 0 22px; font-size: 15px; line-height: 1.6; color: var(--muted); }
.vf-ic {
  width: 72px; height: 72px; margin: 0 auto 20px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}
.vf-ic.ok { color: var(--ok); background: rgba(15,169,104,.12); box-shadow: 0 0 0 8px rgba(15,169,104,.08); }
.vf-ic.info { color: var(--info); background: rgba(47,140,255,.12); box-shadow: 0 0 0 8px rgba(47,140,255,.08); }
.vf-ic.warn { color: var(--warn); background: rgba(216,154,31,.14); box-shadow: 0 0 0 8px rgba(216,154,31,.08); }
.vf-ic.bad { color: var(--bad); background: rgba(224,65,95,.12); box-shadow: 0 0 0 8px rgba(224,65,95,.08); }
.vf-spin {
  width: 44px; height: 44px; margin: 0 auto 22px; border-radius: 50%;
  border: 4px solid rgba(47,140,255,.2); border-top-color: var(--info);
  animation: vfspin .8s linear infinite;
}
@keyframes vfspin { to { transform: rotate(360deg); } }
.vf-btn {
  display: flex; align-items: center; justify-content: center;
  width: 100%; min-height: 52px; margin-top: 4px; padding: 0 16px;
  border: 0; border-radius: 14px; cursor: pointer;
  background: linear-gradient(110deg, #1fbad0, #2a7de1); color: #fff;
  font: inherit; font-size: 16px; font-weight: 700; text-decoration: none;
  box-shadow: 0 10px 22px rgba(40,125,225,.28);
}
.vf-btn:disabled { opacity: .6; cursor: not-allowed; }
.vf-btn:active { transform: scale(.98); }
.vf-form { margin-top: 4px; text-align: left; }
.vf-form input {
  width: 100%; height: 52px; margin-bottom: 10px; padding: 0 14px;
  border: 1px solid var(--line); border-radius: 14px; outline: none;
  background: var(--field); color: var(--text); font: inherit; font-size: 15px;
}
.vf-form input:focus { border-color: #2a7de1; }
.vf-form input.err { border-color: var(--bad); }
.vf-er { margin: -4px 0 10px 2px; font-size: 12.5px; color: var(--bad); }
.vf-sent p { margin-bottom: 8px; font-size: 14px; }
.vf-sent b { color: var(--text); overflow-wrap: anywhere; }
.vf-link {
  display: inline-block; margin-top: 14px; padding: 6px 10px;
  border: 0; background: none; cursor: pointer;
  color: #2a7de1; font: inherit; font-size: 14px; font-weight: 600; text-decoration: none;
}
.vf-link:disabled { color: var(--muted); cursor: not-allowed; }
.vf-foot { font-size: 12px; color: var(--muted); }
@media (prefers-reduced-motion: reduce) { .vf-spin { animation: none; } }
`;
