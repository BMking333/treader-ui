
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../services/api";

/* =====================================================================
   src/pages/admin/admin_loan.jsx — Admin: Loan applications

   Backend endpoints used (all require an admin token):
     GET  /admin/loans?status=<applying|approved|repaid|rejected|cancelled>
     GET  /admin/loans/{id}/images
     POST /admin/loans/{id}/approve   body: { note }
     POST /admin/loans/{id}/reject    body: { note }
     POST /admin/loans/{id}/repay     body: { note }
   ===================================================================== */

const STATUSES = [
  { value: "applying", label: "Applying" },
  { value: "approved", label: "Approved" },
  { value: "repaid", label: "Repaid" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

const COLORS = {
  applying: "#00a97a",
  approved: "#1a82d6",
  repaid: "#8a94a6",
  rejected: "#d84d5a",
  cancelled: "#8a94a6",
};

const ACTIONS = {
  approve: { label: "Approve", cls: "ok", text: "Approve this loan? The status will change to Approved." },
  reject: { label: "Reject", cls: "bad", text: "Reject this loan application?" },
  repay: { label: "Mark as repaid", cls: "info", text: "Mark this loan as repaid?" },
};

/* which actions are allowed for each status (mirrors the backend rules) */
const ALLOWED = { applying: ["approve", "reject"], approved: ["repay"] };

const f2 = (n) => Number(n || 0).toFixed(2);
const fdate = (s) => (s ? String(s).replace("T", " ").slice(0, 16) : "--");

const CSS = `
.al{--bg:#f4f6fb;--card:#fff;--tx:#141b29;--mu:#7c8799;--ln:#e5e9f1;--ac:#1a82d6;--ok:#00a97a;--bad:#d84d5a;--soft:#f1f5fb;
  max-width:1100px;margin:0 auto;padding:18px 14px 40px;color:var(--tx);font-size:14px;font-family:inherit}
@media(prefers-color-scheme:dark){.al{--bg:#0b1424;--card:#14233b;--tx:#eaf0f8;--mu:#8795ac;--ln:#22324f;--soft:#0f1c31}}
.al *{box-sizing:border-box}
.al h2{margin:0 0 14px;font-size:20px;font-weight:700}
.al button{font:inherit;cursor:pointer}
.al-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
.al-tabs{display:flex;flex-wrap:wrap;gap:6px}
.al-tabs button{padding:7px 14px;border-radius:20px;border:1px solid var(--ln);background:var(--card);color:var(--mu);font-size:13px;font-weight:500}
.al-tabs button.on{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:600}
.al-bar input{flex:1;min-width:170px;height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--ln);background:var(--card);color:var(--tx)}
.al-bar .rf{height:36px;padding:0 14px;border-radius:10px;border:1px solid var(--ln);background:var(--card);color:var(--tx)}
.al-box{background:var(--card);border:1px solid var(--ln);border-radius:14px;overflow:hidden}
.al-wrap{overflow-x:auto}
.al table{width:100%;border-collapse:collapse;min-width:760px}
.al th,.al td{padding:11px 12px;text-align:left;border-bottom:1px solid var(--ln);white-space:nowrap}
.al th{font-size:12px;font-weight:600;color:var(--mu);background:var(--soft)}
.al tr:last-child td{border-bottom:0}
.al tbody tr{cursor:pointer}
.al tbody tr:hover{background:var(--soft)}
.al td.n{font-variant-numeric:tabular-nums;text-align:right}
.al th.n{text-align:right}
.al-pill{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11.5px;font-weight:600}
.al-empty,.al-err{padding:34px 12px;text-align:center;color:var(--mu)}
.al-err{color:var(--bad)}
.al-mask{position:fixed;inset:0;z-index:1000;background:rgba(10,18,32,.55);display:flex;align-items:center;justify-content:center;padding:14px}
.al-modal{width:100%;max-width:640px;max-height:92vh;overflow:auto;background:var(--card);color:var(--tx);border-radius:16px;border:1px solid var(--ln);padding:18px}
.al-mh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
.al-mh b{font-size:16px}
.al-x{width:32px;height:32px;border-radius:50%;border:1px solid var(--ln);background:var(--soft);color:var(--tx);font-size:18px;line-height:1}
.al-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin-bottom:14px}
.al-grid div{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed var(--ln);font-size:13px}
.al-grid span{color:var(--mu)}
.al-grid b{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
@media(max-width:520px){.al-grid{grid-template-columns:1fr}}
.al-imgs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px}
.al-imgs figure{margin:0;text-align:center;font-size:12px;color:var(--mu)}
.al-imgs img,.al-imgs .ph{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:10px;border:1px solid var(--ln);background:var(--soft);margin-bottom:5px}
.al-imgs img{cursor:zoom-in}
.al-imgs .ph{display:grid;place-items:center;color:var(--mu)}
.al textarea{width:100%;min-height:64px;padding:10px;border-radius:10px;border:1px solid var(--ln);background:var(--soft);color:var(--tx);font:inherit;resize:vertical}
.al-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.al-acts button{flex:1;min-width:120px;height:40px;border-radius:10px;border:0;color:#fff;font-weight:600}
.al-acts button:disabled{opacity:.55;cursor:default}
.al-acts .ok{background:var(--ok)}.al-acts .bad{background:var(--bad)}.al-acts .info{background:var(--ac)}
.al-acts .ghost{background:var(--soft);color:var(--tx);border:1px solid var(--ln)}
.al-cf{margin-top:12px;padding:12px;border-radius:10px;background:var(--soft);border:1px solid var(--ln);font-size:13px}
.al-zoom{position:fixed;inset:0;z-index:1100;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:14px;cursor:zoom-out}
.al-zoom img{max-width:100%;max-height:100%;border-radius:8px}
.al-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:1200;padding:10px 18px;border-radius:10px;color:#fff;font-size:13px;background:#323a49;max-width:90vw}
.al-toast.ok{background:var(--ok)}.al-toast.bad{background:var(--bad)}
`;

export default function AdminLoan() {
  const [status, setStatus] = useState("applying");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [sel, setSel] = useState(null);
  const [imgs, setImgs] = useState(null); /* null | "loading" | "error" | {id_front,id_back,id_hold} */
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(""); /* "" | approve | reject | repay */
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState("");
  const [toast, setToast] = useState(null);

  const imgReq = useRef(0);
  const toastTimer = useRef(null);

  const flash = (msg, type) => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const j = await api("/admin/loans" + (status === "all" ? "" : `?status=${encodeURIComponent(status)}`));
      setRows(Array.isArray(j) ? j : []);
    } catch (e) {
      setRows([]);
      setErr((e && e.message) || "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter(
      (o) =>
        String(o.order_no || "").toLowerCase().includes(s) ||
        String(o.user_id || "") === s ||
        String(o.id || "") === s
    );
  }, [rows, q]);

  const openOrder = async (o) => {
    const rid = ++imgReq.current;
    setSel(o);
    setNote(o.admin_note || "");
    setConfirm("");
    setImgs("loading");
    try {
      const j = await api(`/admin/loans/${o.id}/images`);
      if (rid === imgReq.current) setImgs(j);
    } catch (_) {
      if (rid === imgReq.current) setImgs("error");
    }
  };

  const closeOrder = () => {
    imgReq.current++;
    setSel(null);
    setImgs(null);
    setConfirm("");
    setZoom("");
  };

  const run = async () => {
    if (!sel || !confirm || busy) return;
    setBusy(true);
    try {
      await api(`/admin/loans/${sel.id}/${confirm}`, { method: "POST", body: { note: note.trim() || null } });
      flash(`${ACTIONS[confirm].label}: done`, "ok");
      closeOrder();
      await load();
    } catch (e) {
      flash((e && e.message) || "Failed", "bad");
    } finally {
      setBusy(false);
    }
  };

  const allowed = sel ? ALLOWED[sel.status] || [] : [];

  return (
    <div className="al">
      <style>{CSS}</style>
      <h2>Loan applications</h2>

      <div className="al-bar">
        <div className="al-tabs">
          {STATUSES.map((s) => (
            <button key={s.value} type="button" className={status === s.value ? "on" : ""} onClick={() => setStatus(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no. / user ID / id" />
        <button type="button" className="rf" onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="al-box">
        {err ? (
          <div className="al-err">{err}</div>
        ) : shown.length === 0 ? (
          <div className="al-empty">{loading ? "Loading..." : "No records"}</div>
        ) : (
          <div className="al-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order No.</th>
                  <th>User ID</th>
                  <th>Product</th>
                  <th className="n">Amount</th>
                  <th className="n">Interest</th>
                  <th className="n">Total</th>
                  <th>Repay date</th>
                  <th>Applied</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => {
                  const c = COLORS[o.status] || "#8a94a6";
                  return (
                    <tr key={o.id} onClick={() => openOrder(o)}>
                      <td>{o.order_no}</td>
                      <td>{o.user_id}</td>
                      <td>{o.name}</td>
                      <td className="n">{f2(o.amount)}</td>
                      <td className="n">{f2(o.total_interest)}</td>
                      <td className="n">{f2(o.total)}</td>
                      <td>{o.repay_date || "--"}</td>
                      <td>{fdate(o.created_at)}</td>
                      <td>
                        <span className="al-pill" style={{ color: c, background: c + "1f" }}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {sel && (
        <div className="al-mask" onClick={closeOrder}>
          <div className="al-modal" onClick={(e) => e.stopPropagation()}>
            <div className="al-mh">
              <b>Order {sel.order_no}</b>
              <button type="button" className="al-x" onClick={closeOrder} aria-label="close">×</button>
            </div>

            <div className="al-grid">
              <div><span>User ID</span><b>{sel.user_id}</b></div>
              <div><span>Status</span><b style={{ color: COLORS[sel.status] }}>{sel.status}</b></div>
              <div><span>Product</span><b>{sel.name}</b></div>
              <div><span>Daily rate</span><b>{Number(sel.daily_rate || 0).toFixed(4)} %</b></div>
              <div><span>Amount</span><b>{f2(sel.amount)}</b></div>
              <div><span>Period</span><b>{sel.days} days</b></div>
              <div><span>Total interest</span><b>{f2(sel.total_interest)}</b></div>
              <div><span>Total to repay</span><b>{f2(sel.total)}</b></div>
              <div><span>Repay date</span><b>{sel.repay_date || "--"}</b></div>
              <div><span>Paid back</span><b>{sel.paid ? "Yes" : "No"}</b></div>
            </div>

            <div className="al-imgs">
              {[["id_front", "ID front"], ["id_back", "ID back"], ["id_hold", "ID with holder"]].map(([k, label]) => (
                <figure key={k}>
                  {imgs && typeof imgs === "object" && imgs[k] ? (
                    <img src={imgs[k]} alt={label} onClick={() => setZoom(imgs[k])} />
                  ) : (
                    <div className="ph">{imgs === "error" ? "Failed" : "..."}</div>
                  )}
                  {label}
                </figure>
              ))}
            </div>

            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 255))} placeholder="Admin note (optional, max 255 chars)" />

            {confirm ? (
              <div className="al-cf">
                {ACTIONS[confirm].text}
                <div className="al-acts">
                  <button type="button" className={ACTIONS[confirm].cls} disabled={busy} onClick={run}>
                    {busy ? "Please wait..." : "Confirm"}
                  </button>
                  <button type="button" className="ghost" disabled={busy} onClick={() => setConfirm("")}>
                    Back
                  </button>
                </div>
              </div>
            ) : allowed.length ? (
              <div className="al-acts">
                {allowed.map((a) => (
                  <button key={a} type="button" className={ACTIONS[a].cls} onClick={() => setConfirm(a)}>
                    {ACTIONS[a].label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="al-empty">No actions available for this status.</div>
            )}
          </div>
        </div>
      )}

      {zoom && (
        <div className="al-zoom" onClick={() => setZoom("")}>
          <img src={zoom} alt="" />
        </div>
      )}

      {toast && <div className={"al-toast " + (toast.type || "")}>{toast.msg}</div>}
    </div>
  );
}
