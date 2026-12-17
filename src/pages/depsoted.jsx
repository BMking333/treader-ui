import React, { useState, useRef, useEffect } from "react";
import { useT, api } from "./Home";

export const NETS = { USDT: ["TRC20", "ERC20"], USDC: ["ERC20"], ETH: ["ERC20"], BTC: ["BTC"] };

const SUPPORT = [
  { name: "Customer service-1", url: "https://t.me/cexvo_service" },
  { name: "Customer service-2", url: "https://t.me/cexvo_service" },
];
const ERR_KEY = { badAmt: "dpBadAmt", badTxid: "dpBadTxid", duplicateTxid: "dpDup", paymentProofRequired: "dpProof", paymentUnavailable: "dpUnavail" };
const MOBILE = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket" };
const ACTION = { personal: "Send Money", agent: "Cash Out", merchant: "Payment" };
const COLORS = { USDT: "#26A17B", USDC: "#2775CA", ETH: "#627EEA", BTC: "#F7931A", bKash: "#E2136E", Nagad: "#EC1C24", Rocket: "#8C3494" };

const isDone = (x) => x.type === "dep" || /done|success|complete|approved|paid/i.test(x.status || "");

export function TxList({ txs, type }) {
  const t = useT();
  const l = txs.filter((x) => x.type === type);
  return (
    <div className="cx-hist">
      <h3>{t("hist")}</h3>
      {l.length ? l.map((x) => (
        <div key={x.id} className="cx-tx">
          <span><b>{x.type === "dep" ? "+" : "-"}{x.amt} {x.coin}</b><small>{x.net} · {new Date(x.time).toLocaleString()}</small></span>
          <span className={"st " + (isDone(x) ? "dep" : "wd")}>{t(isDone(x) ? "done" : "proc")}</span>
        </div>
      )) : <div className="cx-empty2">{t("norec")}</div>}
    </div>
  );
}

export function Chips({ list, v, set }) {
  return <div className="cx-chips">{list.map((x) => <button key={x} className={x === v ? "on" : ""} onClick={() => set(x)}>{x}</button>)}</div>;
}

const unwrap = (r) => r?.data ?? r?.result ?? r;
const toList = (r) => {
  const d = unwrap(r);
  return Array.isArray(d) ? d : d?.items || d?.methods || d?.results || [];
};
const fmt = (v) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 8 });
const preferNet = (list) => list.find((m) => /trc ?-?20/i.test(m.network || "")) || list[0];
const inRange = (m, a) => a >= Number(m.min_amount) && a <= Number(m.max_amount);

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.7));
    };
    img.src = url;
  });
}

const CSS = `
.dp,.dp *{box-sizing:border-box}
.dp{--bg:#f4f6fa;--panel:#fff;--soft:#f4f6fb;--line:#d8dfeb;--text:#0f1b2e;--muted:#66758c;--red:#d93d43;
  background:var(--bg);color:var(--text);min-height:100vh;padding-bottom:60px;font-family:Inter,system-ui,Arial,sans-serif}
.cx.dark .dp{--bg:#070e1a;--panel:#0e1a2c;--soft:#0a1424;--line:#243955;--text:#f3f7fd;--muted:#8494ae;--red:#ff6b7a}
.dp-top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;height:58px;padding:0 10px;background:var(--panel);border-bottom:1px solid var(--line)}
.dp-top h1{margin:0;font-size:17px}
.dp-wrap{max-width:520px;margin:0 auto;padding:18px 16px 0}
.dp-card{background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:20px 18px;margin-bottom:16px}
.dp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.dp-tabs{display:flex;gap:6px;margin-bottom:16px}
.dp button.dp-ibtn{background:transparent!important;border:0!important;color:var(--text)!important;font-size:22px;width:42px;height:42px;cursor:pointer}
.dp button.dp-opt{display:flex;align-items:center;gap:10px;padding:12px;border-radius:14px;cursor:pointer;text-align:start;background:var(--panel)!important;color:var(--text)!important;border:1.5px solid var(--line)!important}
.dp button.dp-tab{flex:1;height:44px;border-radius:12px;cursor:pointer;font-weight:700;background:var(--soft)!important;color:var(--muted)!important;border:1px solid var(--line)!important}
.dp button.dp-opt.on{border-color:#1a6bff!important;box-shadow:0 0 0 3px rgba(26,107,255,.15)}
.dp button.dp-tab.on,.dp button.dp-main,.dp button.dp-copy{background:linear-gradient(135deg,#3b86ff,#1448c8)!important;color:#fff!important;border:0!important}
.dp button.dp-main{width:100%;height:56px;border-radius:16px;font-size:16px;font-weight:700;cursor:pointer}
.dp button.dp-main:disabled{opacity:.45;cursor:not-allowed}
.dp button.dp-copy{padding:9px 14px;border-radius:9px;font-weight:700;cursor:pointer}
.dp-logo{width:36px;height:36px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;object-fit:cover}
.dp-opt span small{display:block;color:var(--muted);font-size:11.5px}
.dp-lbl{margin:16px 0 8px;font-size:13px;color:var(--muted);font-weight:600}
.dp input.dp-in{width:100%;height:52px;padding:0 14px;border-radius:12px;background:var(--soft);border:1.5px solid var(--line);color:var(--text);font-size:16px;outline:none}
.dp-big{margin:0;font-size:20px;font-weight:700}
.dp-qr{display:block;width:100%;max-width:220px;margin:16px auto 0;padding:10px;background:#fff;border-radius:16px}
.dp-addr{display:flex;align-items:center;gap:10px;background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.dp-addr span{flex:1;min-width:0;word-break:break-all;font-family:monospace}
.dp-warn{margin-top:16px;padding:12px 14px;border-radius:12px;border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.55;font-weight:600}
.dp-note{margin-top:12px;font-size:13px;color:var(--muted);white-space:pre-wrap}
.dp-drop{display:block;cursor:pointer;border:1.5px dashed var(--line);border-radius:14px;background:var(--soft);min-height:120px;padding:12px;text-align:center;line-height:96px;color:var(--muted)}
.dp-drop img{max-width:100%;max-height:260px;vertical-align:middle}
.dp-center{text-align:center;padding:50px 16px}
.dp-ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
.dp-sheet{width:100%;max-width:640px;background:var(--panel);border-radius:24px 24px 0 0;padding:20px 20px 28px}
.dp-sheet a{display:block;padding:18px 2px;border-top:1px solid var(--line);color:var(--text);text-decoration:none}
`;

const Logo = ({ label, url }) =>
  url ? <img className="dp-logo" src={url} alt={label} /> : <span className="dp-logo" style={{ background: COLORS[label] || "#3a4a66" }}>{label.slice(0, 1)}</span>;

export default function Deposit({ W, go }) {
  const t = useT();
  const L = (key, fb) => {
    const s = t(key);
    return s && s !== key ? s : fb;
  };

  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1); // 1 select, 2 pay, 3 proof, 4 done
  const [mode, setMode] = useState("crypto");
  const [id, setId] = useState(null);
  const [amt, setAmt] = useState("");
  const [sender, setSender] = useState("");
  const [txid, setTxid] = useState("");
  const [proof, setProof] = useState("");
  const [quote, setQuote] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [support, setSupport] = useState(false);

  const errText = (e) => {
    if (e?.message === "rateNotSet") return L("dpNoRate", "BDT deposit is unavailable right now. Please contact support.");
    return e?.message ? t(ERR_KEY[e.message] || e.message) : t("dpGeneric");
  };

  const crypto = methods.filter((m) => m.method_type === "crypto");
  const mobile = methods.filter((m) => MOBILE[m.method_type]);
  const list = mode === "crypto" ? crypto : mobile;
  const method = list.find((m) => m.id === id) || preferNet(list);
  const isMobile = mode === "mobile";
  const a = Number(amt);
  const cur = isMobile ? "BDT" : method?.coin;
  const same = isMobile ? [method] : crypto.filter((m) => m.coin === method?.coin);
  const coins = [...new Set(crypto.map((m) => m.coin))];
  const nameOf = (m) => (isMobile ? MOBILE[m.method_type] : m.coin);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const all = toList(await api("/deposit/methods"));
        if (!alive) return;
        setMethods(all);
        if (!all.some((m) => m.method_type === "crypto")) setMode("mobile");
      } catch (e) {
        if (alive) setMsg(errText(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  // BDT -> USDT preview
  useEffect(() => {
    setQuote(null);
    if (!isMobile || W.guest || !method || !inRange(method, a)) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api(`/deposit/quote?payment_method_id=${method.id}&amount=${a}`);
        if (alive) setQuote(unwrap(res));
      } catch (e) {
        if (alive) setMsg(errText(e));
      }
    }, 400);
    return () => { alive = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, method?.id, a, W.guest]);

  const pick = (value) => { setId(value); setMsg(""); setCopied(false); };
  const range = (m) => `${L("dpLimit", "Limit")}: ${fmt(m.min_amount)} - ${fmt(m.max_amount)} ${cur}`;

  const toPay = () => {
    const ok = same.filter((m) => inRange(m, a));
    if (!ok.length) return setMsg(range(method));
    pick(preferNet(ok).id);
    setStep(2);
  };

  const back = () => {
    setMsg("");
    if (step === 2 || step === 3) setStep(step - 1);
    else go("home");
  };

  const address = isMobile ? method?.account_number : method?.address;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setMsg(t("dpCopyFail"));
    }
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setProof(await compressImage(f));
      setMsg("");
    } catch {
      setMsg(t("dpImgFail"));
    }
  };

  const submit = async () => {
    if (busy) return;
    if (W.guest) return W.needLogin();
    if (!inRange(method, a)) return setMsg(range(method));
    if (isMobile && !/^01\d{9,10}$/.test(sender.trim())) return setMsg(L("dpBadSender", "Enter the number you paid from"));
    if (txid.trim().length < 3) return setMsg(t("dpBadTxid"));
    if (!proof) return setMsg(t("dpProof"));
    setBusy(true);
    setMsg("");
    try {
      await api("/deposit", {
        method: "POST",
        body: { payment_method_id: method.id, amount: a, txid: txid.trim(), sender_info: isMobile ? sender.trim() : null, proof_url: proof },
      });
      setStep(4);
    } catch (e) {
      setMsg(errText(e));
    }
    setBusy(false);
  };

  const qr = method && (method.qr_image_url || (!isMobile && address
    ? "https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=0&data=" + encodeURIComponent(address)
    : ""));

  const warning = !method ? "" : isMobile
    ? L("dpMobileWarn", "Use {action} in your {name} app to pay exactly {amt} BDT to this number. Then keep the transaction ID.")
        .replace("{action}", ACTION[method.account_type] || ACTION.personal).replace("{name}", nameOf(method)).replace("{amt}", fmt(a))
    : L("dpWarn", "Send only {coin} on the {net} network to this address. Anything else will result in permanent loss of your funds.")
        .replace("{coin}", method.coin).replace("{net}", method.network || "");

  const input = (label, value, set, props) => (
    <>
      <div className="dp-lbl">{label}</div>
      <input className="dp-in" value={value} autoComplete="off" onChange={(e) => { set(e.target.value); setMsg(""); }} {...props} />
    </>
  );

  return (
    <div className="dp">
      <style>{CSS}</style>
      <div className="dp-top">
        <button className="dp-ibtn" onClick={back} aria-label="Back">‹</button>
        <h1>{t("dpTitle")}</h1>
        <button className="dp-ibtn" onClick={() => setSupport(true)} aria-label="Customer service">🎧</button>
      </div>

      <div className="dp-wrap">
        {loading && <div className="dp-center">{t("dpLoading")}</div>}
        {!loading && !method && step === 1 && !(crypto.length || mobile.length) && <div className="dp-center">{msg || t("dpNone")}</div>}

        {step === 1 && crypto.length > 0 && mobile.length > 0 && (
          <div className="dp-tabs">
            {[["crypto", "Crypto"], ["mobile", "bKash / Nagad / Rocket"]].map(([k, label]) => (
              <button key={k} className={"dp-tab" + (mode === k ? " on" : "")} onClick={() => { setMode(k); setAmt(""); pick(null); }}>{label}</button>
            ))}
          </div>
        )}

        {method && step < 4 && (
          <>
            <div className="dp-card">
              {step === 1 && (
                <>
                  <div className="dp-grid">
                    {(isMobile ? mobile : coins.map((c) => preferNet(crypto.filter((m) => m.coin === c)))).map((m) => (
                      <button key={m.id} className={"dp-opt" + (nameOf(m) === nameOf(method) && (!isMobile || m.id === method.id) ? " on" : "")} onClick={() => pick(m.id)}>
                        <Logo label={nameOf(m)} url={m.logo_url || m.icon_url} />
                        <span><b>{nameOf(m)}</b><small>{isMobile ? m.name : m.network}</small></span>
                      </button>
                    ))}
                  </div>
                  {input(`${L("dpEnterAmt", "Deposit amount")} (${cur})`, amt, setAmt, { inputMode: "decimal", placeholder: "0", onKeyDown: (e) => e.key === "Enter" && toPay() })}
                  <div className="dp-note">{range(method)}</div>
                </>
              )}

              {step > 1 && <p className="dp-big">{fmt(a)} {cur} · {isMobile ? nameOf(method) : method.network}</p>}
              {quote && <div className="dp-note">{L("dpReceive", "You will receive")}: {fmt(quote.credit_amount)} {quote.coin} (1 {quote.coin} = {fmt(quote.rate)} BDT)</div>}

              {step === 2 && (
                <>
                  {!isMobile && same.filter((m) => inRange(m, a)).length > 1 && (
                    <div className="dp-tabs" style={{ marginTop: 14 }}>
                      {same.filter((m) => inRange(m, a)).map((m) => (
                        <button key={m.id} className={"dp-tab" + (m.id === method.id ? " on" : "")} onClick={() => pick(m.id)}>{m.network}</button>
                      ))}
                    </div>
                  )}
                  {qr && <img className="dp-qr" src={qr} alt="QR code" />}
                  {isMobile && method.account_name && <div className="dp-note">{method.account_name}</div>}
                  <div className="dp-lbl">{isMobile ? `${nameOf(method)} ${L("dpNumber", "number")} (${method.account_type || "personal"})` : L("dpAddr", "Deposit address")}</div>
                  <div className="dp-addr">
                    <span>{address}</span>
                    <button className="dp-copy" onClick={copy}>{copied ? t("dpCopied") : t("dpCopy")}</button>
                  </div>
                  <div className="dp-warn" role="alert">{warning}</div>
                  {method.instructions && <div className="dp-note">{method.instructions}</div>}
                </>
              )}

              {step === 3 && (
                <>
                  {isMobile && input(L("dpSender", "Your number"), sender, setSender, { inputMode: "numeric", placeholder: "01XXXXXXXXX" })}
                  {input(L("dpTxid", "Transaction ID (TxID)"), txid, setTxid, { spellCheck: false })}
                  <div className="dp-lbl">{L("dpVoucher", "Deposit slip screenshot")}</div>
                  <label className="dp-drop">
                    {proof ? <img src={proof} alt="Deposit slip" /> : L("dpUpload", "Upload screenshot")}
                    <input type="file" accept="image/*" hidden onChange={onFile} />
                  </label>
                </>
              )}

              {msg && <div className="dp-warn">{msg}</div>}
            </div>

            <button className="dp-main" disabled={busy || !(a > 0)} onClick={step === 1 ? toPay : step === 2 ? () => { setMsg(""); setStep(3); } : submit}>
              {step === 1 ? L("dpNext", "Next") : step === 2 ? L("dpConfirmPay", "Confirm payment") : busy ? t("dpSubmitting") : t("dpSubmit")}
            </button>
          </>
        )}

        {step === 4 && <div className="dp-center" role="status"><h2>✓ {L("dpReqOk", "Payment request submitted successfully")}</h2></div>}
      </div>

      {support && (
        <div className="dp-ov" onClick={() => setSupport(false)}>
          <div className="dp-sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{L("dpSupport", "Customer service")}</h3>
            {SUPPORT.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
