import React, { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";

const TYPES = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "Bank", crypto: "Crypto" };
const ERRORS = {
  alreadyReviewed: "This request has already been reviewed. Please refresh.",
  rejectionReasonRequired: "Please enter a rejection reason.",
  unauthorized: "Your admin session has expired. Please log in again.",
  forbidden: "You do not have permission to do this.",
};
const msg = (e) => ERRORS[e?.message] || e?.message || "Something went wrong.";
const fmt = (v) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 8 });
const rows = (r) => (Array.isArray(r) ? r : r?.data || r?.items || []);

const CSS = `
.adp,.adp *{box-sizing:border-box}
.adp{min-height:100vh;background:#f4f6fa;color:#0f1b30;padding:16px;font-family:system-ui,sans-serif}
.adp-in{max-width:900px;margin:auto}
.adp h1{font-size:22px;margin:0}
.adp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.adp-tabs{justify-content:flex-start;margin-top:12px}
.adp-card{background:#fff;border:1px solid #e5e9f0;border-radius:14px;padding:14px;margin-top:12px;overflow-wrap:anywhere}
.adp input,.adp textarea{width:100%;padding:11px;margin-top:12px;border:1px solid #d8dfea;border-radius:10px;font:inherit;font-size:16px}
.adp button{min-height:40px;padding:0 15px;border:1px solid #d8dfea;border-radius:10px;background:#fff;font:inherit;font-weight:600;cursor:pointer}
.adp button.on{background:#1f7acb;border-color:#1f7acb;color:#fff}
.adp button.yes{background:#e3f6ee;color:#087a54}
.adp button.no{background:#fdebee;color:#b3243f}
.adp button:disabled{opacity:.5}
.adp-alert{padding:11px;border-radius:10px;margin-top:12px;background:#fdebee;color:#b3243f}
.adp-alert.ok{background:#e3f6ee;color:#087a54}
.adp small{color:#6b778c}
.adp button.adp-thumb{padding:0;width:84px;height:84px;overflow:hidden;flex:none}
.adp-thumb img{width:100%;height:100%;object-fit:cover}
.adp-view{position:fixed;inset:0;z-index:9999;background:rgba(10,18,32,.9);display:flex;align-items:center;justify-content:center;padding:16px}
.adp-view img{max-width:100%;max-height:100%;object-fit:contain}
`;

export default function Admin_Deposit({ go } = {}) {
  const [list, setList] = useState([]);
  const [methods, setMethods] = useState({});
  const [status, setStatus] = useState("pending");
  const [kind, setKind] = useState("all");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState(null); // { id, action }
  const [text, setText] = useState("");
  const [viewer, setViewer] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [deps, pms] = await Promise.all([
        api(`/admin/deposits${status === "all" ? "" : `?status=${status}`}`),
        api("/admin/payment-methods"),
      ]);
      setList(rows(deps));
      setMethods(Object.fromEntries(rows(pms).map((m) => [m.id, m])));
    } catch (e) {
      setNote({ text: msg(e) });
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { load(); }, [load]);

  const open = (id, action) => { setReview({ id, action }); setText(""); setNote(null); };

  const submit = async (d) => {
    const { action } = review;
    if (action === "reject" && !text.trim()) {
      setNote({ text: ERRORS.rejectionReasonRequired });
      return;
    }
    if (!window.confirm(action === "approve"
      ? `Approve #${d.id} and credit ${fmt(d.credit_amount)} ${d.coin}?`
      : `Reject #${d.id}?`)) return;

    setBusy(true);
    try {
      await api(`/admin/deposits/${d.id}/${action}`, { method: "POST", body: { note: text.trim() || null } });
      setReview(null);
      setNote({ ok: true, text: `Deposit #${d.id} ${action === "approve" ? "approved" : "rejected"}.` });
      await load();
    } catch (e) {
      setNote({ text: msg(e) });
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();
  const shown = list.filter((d) => {
    const isBdt = d.currency === "BDT";
    if (kind !== "all" && isBdt !== (kind === "bdt")) return false;
    return [d.id, d.user_id, d.txid, d.sender_info, d.currency, methods[d.payment_method_id]?.name]
      .join(" ").toLowerCase().includes(q);
  });
  const sum = (items, key) => items.reduce((t, d) => t + Number(d[key] || 0), 0);
  const bdt = shown.filter((d) => d.currency === "BDT");

  const tabs = (options, value, pick) => (
    <div className="adp-row adp-tabs">
      {options.map(([v, label]) => (
        <button key={v} className={value === v ? "on" : ""} onClick={() => pick(v)}>{label}</button>
      ))}
    </div>
  );

  return (
    <div className="adp">
      <style>{CSS}</style>
      <div className="adp-in">
        <div className="adp-row">
          <h1>Deposit Center</h1>
          <div className="adp-row">
            {go && <button onClick={() => go("admin")}>‹ Dashboard</button>}
            <button className="on" onClick={load} disabled={loading}>Refresh</button>
          </div>
        </div>

        {tabs([["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]], status,
          (v) => { setStatus(v); setReview(null); })}
        {tabs([["all", "All methods"], ["bdt", "bKash/Nagad/Rocket/Bank"], ["crypto", "Crypto"]], kind, setKind)}
        <input placeholder="Search ID, User, TXID, sender..." value={search} onChange={(e) => setSearch(e.target.value)} />
        {note && <div className={"adp-alert" + (note.ok ? " ok" : "")}>{note.text}</div>}

        <div className="adp-card">
          <b>{shown.length}</b> requests, BDT <b>{fmt(sum(bdt, "amount"))}</b>, wallet credit
          (USDT) <b>{fmt(sum(shown.filter((d) => d.coin === "USDT"), "credit_amount"))}</b>
        </div>

        {loading && <div className="adp-card">Loading...</div>}
        {!loading && !shown.length && <div className="adp-card">No deposit requests found.</div>}

        {!loading && shown.map((d) => {
          const m = methods[d.payment_method_id];
          return (
            <div className="adp-card" key={d.id}>
              <div className="adp-row">
                <b>#{d.id}, User #{d.user_id}</b>
                <small>{d.status.toUpperCase()}, {d.created_at ? new Date(d.created_at).toLocaleString() : ""}</small>
              </div>
              <div className="adp-row" style={{ flexWrap: "nowrap", alignItems: "flex-start", marginTop: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <b style={{ fontSize: 19 }}>{fmt(d.amount)} {d.currency}</b>
                  <div>Credit: {fmt(d.credit_amount)} {d.coin}{d.currency === "BDT" && ` (rate ${fmt(d.rate_used)})`}</div>
                  <div>{m ? `${TYPES[m.method_type]}: ${m.name}` : `Method #${d.payment_method_id}`}</div>
                  <small>
                    Paid to: {m?.account_number || m?.address || "—"}<br />
                    TXID: {d.txid}<br />
                    Sender: {d.sender_info || "—"}
                  </small>
                </div>
                {d.proof_url && (
                  <button className="adp-thumb" onClick={() => setViewer(d.proof_url)}>
                    <img src={d.proof_url} alt="Payment proof" loading="lazy" />
                  </button>
                )}
              </div>

              {d.admin_note && <div><small>Note: {d.admin_note}</small></div>}

              {d.status === "pending" && (review?.id === d.id ? (
                <>
                  <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)}
                    placeholder={review.action === "reject" ? "Rejection reason (required)" : "Admin note (optional)"} />
                  <div className="adp-row" style={{ marginTop: 8 }}>
                    <button onClick={() => setReview(null)} disabled={busy}>Cancel</button>
                    <button className={review.action === "approve" ? "yes" : "no"} disabled={busy} onClick={() => submit(d)}>
                      {busy ? "Processing..." : `Confirm ${review.action}`}
                    </button>
                  </div>
                </>
              ) : (
                <div className="adp-row" style={{ marginTop: 12 }}>
                  <button className="yes" disabled={busy} onClick={() => open(d.id, "approve")}>Approve</button>
                  <button className="no" disabled={busy} onClick={() => open(d.id, "reject")}>Reject</button>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {viewer && (
        <div className="adp-view" onClick={() => setViewer("")}>
          <img src={viewer} alt="Payment proof" />
        </div>
      )}
    </div>
  );
}
