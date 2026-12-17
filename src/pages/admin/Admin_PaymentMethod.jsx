import React, { useCallback, useEffect, useState } from "react";
import { api } from "../Home";

const NETWORKS = {
  USDT: ["TRC20", "ERC20"], BTC: ["BITCOIN"], USDC: ["ERC20"], ETH: ["ETHEREUM"],
  DOGE: ["DOGECOIN"], XRP: ["XRPL"], SOL: ["SOLANA"], PYUSD: ["ERC20"],
};
const TYPES = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "Bank", crypto: "Crypto" };
const TEXT_KEYS = ["address", "account_number", "account_name", "bank_name", "branch", "routing_number", "qr_image_url", "instructions"];
const EMPTY = {
  method_type: "bkash", name: "bKash", coin: "USDT", network: "TRC20", account_type: "personal",
  ...Object.fromEntries(TEXT_KEYS.map((k) => [k, ""])),
  min_amount: "100", max_amount: "25000", is_active: true,
};
const ERRORS = {
  unauth: "Your admin session has expired. Please log in again.",
  unauthorized: "Your admin session has expired. Please log in again.",
  forbidden: "You do not have permission to do this.",
  badAmount: "Invalid minimum or maximum amount.",
  badRate: "Rate must be greater than zero.",
  badNetwork: "Invalid network for this coin.",
  paymentNumberRequired: "Account number is required.",
  bankNameRequired: "Bank name is required.",
  cryptoAddressRequired: "Wallet address is required.",
};
const msg = (e) => ERRORS[e?.message] || e?.message || "Something went wrong.";

const CSS = `
.apm,.apm *{box-sizing:border-box}
.apm{min-height:100vh;background:#f4f6fa;color:#0f1b30;padding:16px;font-family:system-ui,sans-serif}
.apm-in{max-width:900px;margin:auto}
.apm h1{font-size:22px;margin:0} .apm h2{font-size:16px;margin:0 0 14px}
.apm-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.apm-card{background:#fff;border:1px solid #e5e9f0;border-radius:14px;padding:16px;margin-top:14px}
.apm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:12px 0}
.apm label{display:grid;gap:6px;font-size:13px;font-weight:600;min-width:0}
.apm input,.apm select,.apm textarea{width:100%;padding:11px;border:1px solid #d8dfea;border-radius:10px;font:inherit;font-size:16px;background:#f8fafd}
.apm button{min-height:40px;padding:0 15px;border:1px solid #d8dfea;border-radius:10px;background:#fff;font:inherit;font-weight:600;cursor:pointer}
.apm button.on{background:#1f7acb;border-color:#1f7acb;color:#fff}
.apm button:disabled{opacity:.5}
.apm-alert{padding:11px;border-radius:10px;margin-top:12px;background:#fdebee;color:#b3243f}
.apm-alert.ok{background:#e3f6ee;color:#087a54}
.apm-item{border-top:1px solid #eef1f6;padding:12px 0;overflow-wrap:anywhere}
.apm small{color:#6b778c;font-weight:400}
`;

export default function Admin_PaymentMethod({ go } = {}) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [rate, setRate] = useState("");
  const [savedRate, setSavedRate] = useState(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  const type = form.method_type;
  const isCrypto = type === "crypto";
  const isBank = type === "bank";
  const cur = isCrypto ? form.coin : "BDT";

  const load = useCallback(async () => {
    try {
      const [methods, r] = await Promise.all([api("/admin/payment-methods"), api("/admin/rate")]);
      setList(Array.isArray(methods) ? methods : methods?.data || []);
      const value = (r?.data || r)?.rate;
      setSavedRate(value ?? null);
      setRate(value != null ? String(Number(value)) : "");
    } catch (e) {
      setNote({ text: msg(e) });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(EMPTY); setEditId(null); };

  const pickType = (t) => {
    const crypto = t === "crypto";
    setForm((f) => ({
      ...f, method_type: t, name: TYPES[t] === "Crypto" ? f.coin : TYPES[t],
      min_amount: crypto ? "1" : "100", max_amount: crypto ? "10000" : "25000",
    }));
  };

  const run = async (action, okText) => {
    setBusy(true);
    setNote(null);
    try {
      await action();
      await load();
      setNote({ ok: true, text: okText });
      return true;
    } catch (e) {
      setNote({ text: msg(e) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveRate = (e) => {
    e.preventDefault();
    run(() => api("/admin/rate", { method: "PUT", body: { rate } }), "Exchange rate saved.");
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = {
      method_type: type,
      name: form.name.trim(),
      coin: isCrypto ? form.coin : null,
      network: isCrypto ? form.network : null,
      account_type: isCrypto || isBank ? null : form.account_type,
      min_amount: form.min_amount,
      max_amount: form.max_amount,
      is_active: form.is_active,
    };
    TEXT_KEYS.forEach((k) => { body[k] = form[k].trim() || null; });
    const ok = await run(
      () => api(editId ? `/admin/payment-methods/${editId}` : "/admin/payment-methods",
        { method: editId ? "PATCH" : "POST", body }),
      editId ? "Payment method updated." : "Payment method created."
    );
    if (ok) reset();
  };

  const edit = (m) => {
    const next = { ...EMPTY };
    Object.keys(EMPTY).forEach((k) => { if (m[k] != null) next[k] = m[k]; });
    next.min_amount = String(Number(m.min_amount));
    next.max_amount = String(Number(m.max_amount));
    setForm(next);
    setEditId(m.id);
    setNote(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const input = (key, label, props = {}) => (
    <label>
      {label}
      <input value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </label>
  );

  return (
    <div className="apm">
      <style>{CSS}</style>
      <div className="apm-in">
        <div className="apm-row">
          <h1>Payment Methods</h1>
          {go && <button onClick={() => go("admin")}>‹ Dashboard</button>}
        </div>
        {note && <div className={"apm-alert" + (note.ok ? " ok" : "")}>{note.text}</div>}

        <form className="apm-card" onSubmit={saveRate}>
          <h2>Exchange rate: 1 USDT = {savedRate != null ? Number(savedRate) : "not set"} BDT</h2>
          <div className="apm-grid">
            <input type="number" step="any" min="0.00000001" required value={rate}
              onChange={(e) => setRate(e.target.value)} placeholder="e.g. 122.50" />
            <button className="on" disabled={busy}>Save rate</button>
          </div>
        </form>

        <form className="apm-card" onSubmit={submit}>
          <h2>{editId ? `Edit method #${editId}` : "Add payment method"}</h2>
          <div className="apm-row" style={{ justifyContent: "flex-start" }}>
            {Object.entries(TYPES).map(([k, v]) => (
              <button type="button" key={k} className={type === k ? "on" : ""} onClick={() => pickType(k)}>{v}</button>
            ))}
          </div>

          <div className="apm-grid">
            {input("name", "Display name", { required: true, minLength: 2, maxLength: 80 })}

            {isCrypto ? (
              <>
                <label>Coin
                  <select value={form.coin} onChange={(e) => {
                    const c = e.target.value;
                    setForm((f) => ({ ...f, coin: c, name: c, network: NETWORKS[c][0] }));
                  }}>
                    {Object.keys(NETWORKS).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Network
                  <select value={form.network} onChange={(e) => set("network", e.target.value)}>
                    {(NETWORKS[form.coin] || []).map((n) => <option key={n}>{n}</option>)}
                  </select>
                </label>
                {input("address", "Wallet address", { required: true })}
              </>
            ) : (
              <>
                {isBank && input("bank_name", "Bank name", { required: true })}
                {input("account_number", isBank ? "Account number" : `${TYPES[type]} number`, { required: true, maxLength: 50 })}
                {input("account_name", "Account holder name")}
                {isBank ? (
                  <>
                    {input("branch", "Branch")}
                    {input("routing_number", "Routing number", { maxLength: 30 })}
                  </>
                ) : (
                  <label>Account type
                    <select value={form.account_type} onChange={(e) => set("account_type", e.target.value)}>
                      <option value="personal">Personal (Send Money)</option>
                      <option value="agent">Agent (Cash Out)</option>
                      <option value="merchant">Merchant (Payment)</option>
                    </select>
                  </label>
                )}
              </>
            )}

            {input("min_amount", `Minimum (${cur})`, { type: "number", step: "any", min: "0.00000001", required: true })}
            {input("max_amount", `Maximum (${cur})`, { type: "number", step: "any", min: "0.00000001", required: true })}
            {input("qr_image_url", "QR image URL (optional)")}
          </div>

          <label>Instructions (optional)
            <textarea rows={3} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} />
          </label>
          <div className="apm-row" style={{ marginTop: 12 }}>
            <button type="button" className={form.is_active ? "on" : ""} onClick={() => set("is_active", !form.is_active)}>
              {form.is_active ? "✓ Enabled" : "Disabled"}
            </button>
            <div className="apm-row">
              {editId && <button type="button" onClick={reset}>Cancel</button>}
              <button className="on" disabled={busy}>{busy ? "Saving..." : editId ? "Update" : "Create"}</button>
            </div>
          </div>
        </form>

        <div className="apm-card">
          <div className="apm-row">
            <h2>Methods ({list.length})</h2>
            <select style={{ width: "auto" }} value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All</option>
              {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {list.filter((m) => filter === "all" || m.method_type === filter).map((m) => (
            <div className="apm-item apm-row" key={m.id}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <b>{m.name}</b> <small>{TYPES[m.method_type]} {m.network || m.account_type || m.bank_name || ""}</small>
                <div>{m.address || m.account_number}</div>
                <small>
                  {Number(m.min_amount)} – {Number(m.max_amount)} {m.currency}, {m.is_active ? "Active" : "Disabled"}
                </small>
              </div>
              <button onClick={() => edit(m)}>Edit</button>
              <button disabled={busy} onClick={() => run(
                () => api(`/admin/payment-methods/${m.id}`, { method: "PATCH", body: { is_active: !m.is_active } }),
                "Status updated."
              )}>{m.is_active ? "Disable" : "Enable"}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
