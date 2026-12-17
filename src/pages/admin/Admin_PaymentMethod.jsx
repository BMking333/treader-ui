import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../Home";

/* src/pages/admin/Admin_PaymentMethod.jsx - Crypto Payment Methods */

const NETWORKS = {
  USDT: ["TRC20", "ERC20"],
  BTC: ["BITCOIN"],
  USDC: ["ERC20"],
  ETH: ["ETHEREUM"],
  DOGE: ["DOGECOIN"],
  XRP: ["XRPL"],
  SOL: ["SOLANA"],
  PYUSD: ["ERC20"],
};
const COINS = Object.keys(NETWORKS);
const SYMBOLS = { USDT: "₮", BTC: "₿", USDC: "$", ETH: "◆", DOGE: "Ð", XRP: "X", SOL: "◎", PYUSD: "$" };

const EMPTY_FORM = {
  name: "USDT",
  coin: "USDT",
  network: "TRC20",
  address: "",
  qr_image_url: "",
  instructions: "",
  min_amount: "1",
  max_amount: "10000",
  is_active: true,
};

const ERROR_MESSAGES = {
  unauthorized: "আপনার Admin session শেষ হয়েছে। আবার Login করুন।",
  forbidden: "আপনার এই কাজ করার অনুমতি নেই।",
  neterr: "সার্ভারের সাথে সংযোগ করা যাচ্ছে না।",
  err: "Request failed. Please try again.",
  notFound: "Payment method পাওয়া যায়নি।",
  badPaymentMethod: "Payment method type সঠিক নয়।",
  badCoin: "Coin সঠিক নয়।",
  badNetwork: "এই Coin-এর জন্য Network সঠিক নয়।",
  badAmount: "Minimum/Maximum amount সঠিক নয়।",
  badCurrency: "Currency সঠিক নয়।",
  nameRequired: "Display name আবশ্যক।",
  cryptoAddressRequired: "Crypto wallet address আবশ্যক।",
};

/* আগের ফাইলের CSS অংশটুকু নিচের দুই backtick-এর ভেতরে বসান */
const CSS = `
`;

function getErrorMessage(err) {
  const message = err?.message || "";
  return ERROR_MESSAGES[message] || message || "Something went wrong.";
}

function normalizeMethods(res) {
  const data = res?.data ?? res?.result ?? res;
  if (Array.isArray(data)) return data;
  return data?.items || data?.methods || data?.results || [];
}

function money(value) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 8 }) : "0";
}

function isCryptoMethod(item) {
  return (
    String(item?.method_type || "").toLowerCase() === "crypto" &&
    COINS.includes(String(item?.coin || "").toUpperCase())
  );
}

function Logo({ coin }) {
  const key = String(coin || "").toUpperCase();
  return <span className={`apm-logo ${key.toLowerCase()}`}>{SYMBOLS[key] || "₿"}</span>;
}

function Status({ active }) {
  return <span className={`apm-pill ${active ? "on" : "off"}`}>{active ? "ACTIVE" : "DISABLED"}</span>;
}

export default function Admin_PaymentMethod({ go } = {}) {
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const clearAlerts = () => {
    setError("");
    setSuccess("");
  };

  const loadMethods = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api("/admin/payment-methods");
      setMethods(normalizeMethods(response).filter(isCryptoMethod));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMethods();
  }, [loadMethods]);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    clearAlerts();
  };

  const selectCoin = (coin) =>
    setForm((prev) => ({ ...prev, coin, name: coin, network: NETWORKS[coin][0] }));

  const editMethod = (item) => {
    const coin = String(item.coin).toUpperCase();
    setEditingId(item.id);
    setForm({
      name: item.name || coin,
      coin,
      network: item.network || NETWORKS[coin][0],
      address: item.address || "",
      qr_image_url: item.qr_image_url || "",
      instructions: item.instructions || "",
      min_amount: String(item.min_amount ?? "1"),
      max_amount: String(item.max_amount ?? "10000"),
      is_active: Boolean(item.is_active),
    });
    clearAlerts();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleActive = async (item) => {
    if (togglingId !== null) return;
    setTogglingId(item.id);
    clearAlerts();
    try {
      await api(`/admin/payment-methods/${item.id}`, {
        method: "PATCH",
        body: { is_active: !item.is_active },
      });
      await loadMethods();
      setSuccess(`${item.name} has been ${item.is_active ? "disabled" : "enabled"}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const validateForm = (p) => {
    if (!p.name) return "Display name is required.";
    if (!NETWORKS[p.coin]?.includes(p.network)) return "Please select a valid network for this coin.";
    if (!p.address) return "Crypto wallet address is required.";
    const min = Number(p.min_amount);
    const max = Number(p.max_amount);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return "Please enter valid deposit limits.";
    if (min <= 0) return "Minimum amount must be greater than zero.";
    if (max < min) return "Maximum amount cannot be lower than minimum amount.";
    return "";
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    clearAlerts();

    // amount string হিসেবেই যাচ্ছে, যাতে decimal-এর মান না বদলায়
    const payload = {
      method_type: "crypto",
      name: form.name.trim(),
      coin: form.coin,
      currency: form.coin,
      network: form.network,
      address: form.address.trim(),
      qr_image_url: form.qr_image_url.trim() || null,
      instructions: form.instructions.trim() || null,
      min_amount: String(form.min_amount).trim(),
      max_amount: String(form.max_amount).trim(),
      is_active: form.is_active,
    };

    const problem = validateForm(payload);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      const editing = editingId !== null;
      await api(editing ? `/admin/payment-methods/${editingId}` : "/admin/payment-methods", {
        method: editing ? "PATCH" : "POST",
        body: payload,
      });
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadMethods();
      setSuccess(`Crypto payment method ${editing ? "updated" : "created"} successfully.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return methods;
    return methods.filter((m) =>
      [m.name, m.coin, m.network, m.address, m.instructions].join(" ").toLowerCase().includes(query)
    );
  }, [methods, search]);

  const activeCount = methods.filter((m) => m.is_active).length;
  const stats = [
    ["TOTAL", methods.length, "#1f7acb"],
    ["ACTIVE", activeCount, "#0e9f6e"],
    ["DISABLED", methods.length - activeCount, "#e0415f"],
  ];

  const field = (key, label, props = {}, full = false) => (
    <div className={"apm-field" + (full ? " full" : "")}>
      <label htmlFor={`apm-${key}`}>{label}</label>
      <input
        id={`apm-${key}`}
        className="apm-input"
        value={form[key]}
        onChange={(e) => update(key, e.target.value)}
        {...props}
      />
    </div>
  );

  const numberProps = { type: "number", inputMode: "decimal", min: "0.00000001", step: "any", required: true };
  const textProps = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false };

  const actions = (item, size) => (
    <>
      <button type="button" className={`apm-btn ${size} edit`} onClick={() => editMethod(item)}>
        Edit
      </button>
      <button
        type="button"
        className={`apm-btn ${size} ${item.is_active ? "disable" : "enable"}`}
        onClick={() => toggleActive(item)}
        disabled={togglingId !== null}
      >
        {togglingId === item.id ? "..." : item.is_active ? "Disable" : "Enable"}
      </button>
    </>
  );

  const identity = (item) => (
    <div className="apm-method">
      <Logo coin={item.coin} />
      <div>
        <div className="apm-mn">{item.name}</div>
        <div className="apm-muted">{item.coin}</div>
      </div>
    </div>
  );

  return (
    <div className="apm">
      <style>{CSS}</style>
      <div className="apm-in">
        <header className="apm-head">
          <div className="apm-brand">
            <div className="apm-mark">₿</div>
            <div>
              <h1 className="apm-title">Crypto Payment Methods</h1>
              <div className="apm-sub">Configure wallet addresses, blockchain networks and deposit limits.</div>
            </div>
          </div>
          <div className="apm-hbtns">
            {go && (
              <button type="button" className="apm-btn" onClick={() => go("admin")}>
                ‹ Dashboard
              </button>
            )}
            <button type="button" className="apm-btn primary" onClick={loadMethods} disabled={loading}>
              ↻ {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </header>

        <div className="apm-stats">
          {stats.map(([label, value, color]) => (
            <div className="apm-stat" key={label}>
              <div className="apm-stat-top">
                <i className="apm-dot" style={{ background: color }} />
                <span className="apm-stat-label">{label}</span>
              </div>
              <div className="apm-stat-val">{value}</div>
            </div>
          ))}
        </div>

        <section className="apm-card">
          <div className="apm-ch">
            <div>
              <h2 className="apm-ct">
                {editingId !== null ? `Edit Crypto Method #${editingId}` : "Add Crypto Payment Method"}
              </h2>
              <div className="apm-cs">Set the receiving wallet and supported blockchain network.</div>
            </div>
            {editingId !== null && <span className="apm-pill blue">EDITING</span>}
          </div>

          <div className="apm-cb">
            {error && <div className="apm-alert error">{error}</div>}
            {success && <div className="apm-alert success">{success}</div>}

            <form onSubmit={submit}>
              <div className="apm-grid">
                <div className="apm-field full">
                  <label>Select Cryptocurrency</label>
                  <div className="apm-coins">
                    {COINS.map((coin) => (
                      <button
                        type="button"
                        key={coin}
                        className={"apm-coin-opt" + (form.coin === coin ? " on" : "")}
                        onClick={() => selectCoin(coin)}
                      >
                        <Logo coin={coin} />
                        <span className="apm-coin-name">{coin}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {field("name", "Display Name", { placeholder: "Example: USDT TRC20", required: true })}

                <div className="apm-field">
                  <label htmlFor="apm-net">Blockchain Network</label>
                  <select
                    id="apm-net"
                    className="apm-select"
                    value={form.network}
                    onChange={(e) => update("network", e.target.value)}
                  >
                    {NETWORKS[form.coin].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>

                {field("address", "Receiving Wallet Address", {
                  ...textProps,
                  required: true,
                  placeholder: `Enter your ${form.coin} ${form.network} wallet address`,
                }, true)}

                {field("min_amount", `Minimum Deposit (${form.coin})`, numberProps)}
                {field("max_amount", `Maximum Deposit (${form.coin})`, numberProps)}
                {field("qr_image_url", "QR Image URL (Optional)", {
                  ...textProps,
                  placeholder: "https://your-domain.com/crypto-qr.png",
                }, true)}

                <div className="apm-field full">
                  <label htmlFor="apm-ins">Deposit Instructions (Optional)</label>
                  <textarea
                    id="apm-ins"
                    className="apm-textarea"
                    value={form.instructions}
                    onChange={(e) => update("instructions", e.target.value)}
                    placeholder={`Enter instructions for ${form.coin} deposits on ${form.network}...`}
                  />
                </div>

                <div className="apm-field full">
                  <label className="apm-switch">
                    <span>
                      <b>Enable this crypto payment method</b>
                      <small>Users can deposit using this method when enabled.</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => update("is_active", e.target.checked)}
                    />
                    <span className="apm-sw" />
                  </label>
                </div>
              </div>

              <div className="apm-actions">
                <button className="apm-btn primary" type="submit" disabled={saving}>
                  {saving ? "Saving..." : editingId !== null ? "Update Crypto Method" : "Create Crypto Method"}
                </button>
                {editingId !== null && (
                  <button className="apm-btn" type="button" onClick={resetForm} disabled={saving}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        <section className="apm-card">
          <div className="apm-ch">
            <h2 className="apm-ct">Configured Crypto Wallets ({filtered.length})</h2>
          </div>
          <div className="apm-search-row">
            <input
              className="apm-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coin, network or address..."
            />
          </div>

          {loading ? (
            <div className="apm-empty">Loading crypto payment methods...</div>
          ) : !filtered.length ? (
            <div className="apm-empty">No crypto payment methods found.</div>
          ) : (
            <>
              <div className="apm-table-wrap">
                <table className="apm-table">
                  <thead>
                    <tr>
                      {["CRYPTO ASSET", "NETWORK", "WALLET ADDRESS", "DEPOSIT LIMIT", "STATUS", "ACTION"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => (
                      <tr key={item.id}>
                        <td>{identity(item)}</td>
                        <td><span className="apm-pill blue">{item.network || "—"}</span></td>
                        <td><div className="apm-addr">{item.address || "—"}</div></td>
                        <td>
                          {money(item.min_amount)} – {money(item.max_amount)}
                          <div className="apm-muted">{item.coin}</div>
                        </td>
                        <td><Status active={item.is_active} /></td>
                        <td><div className="apm-acts">{actions(item, "sm")}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="apm-list">
                {filtered.map((item) => (
                  <div className="apm-item" key={item.id}>
                    <div className="apm-item-top">
                      {identity(item)}
                      <Status active={item.is_active} />
                    </div>
                    <div className="apm-kv">
                      <div><span>Network</span><b>{item.network || "—"}</b></div>
                      <div><span>Wallet</span><b>{item.address || "—"}</b></div>
                      <div>
                        <span>Limit</span>
                        <b>{money(item.min_amount)} – {money(item.max_amount)} {item.coin}</b>
                      </div>
                    </div>
                    <div className="apm-item-acts">{actions(item, "")}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
