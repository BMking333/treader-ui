import React, { useEffect, useState } from "react";
import { useT, api } from "./Home";
import bkashLogo from "../assets/bkash.png";
import nagadLogo from "../assets/Nagad.png";
import rocketLogo from "../assets/Rocket.png";

// Crypto withdraw: shudhu USDT ar BTC
const ALLOWED_COINS = ["USDT", "BTC"];
const NETS_FB = { USDT: ["TRC20", "ERC20"], BTC: ["BITCOIN"] }; // backend na ashle fallback
const WFEE = { USDT: 1, BTC: 0.0002 };

const TOAST_MS = 2600;
const BDT_MIN = 50; // BDT withdraw minimum (USDT) - backend theke na ashle fallback

const BDT_LIST = ["bkash", "nagad", "rocket", "bank"];
const LABEL = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "Bank" };
const LOGOS = { bkash: bkashLogo, nagad: nagadLogo, rocket: rocketLogo };

// t(key) na pele ei fallback text dekhabe
const FALLBACK = {
  eAddr: "Enter withdrawal address",
  bAddr: "Invalid address",
  eAmt: "Enter amount",
  feeLow: "Amount must be more than the fee",
  badAmt: "Invalid amount",
  minAmt: "Amount is below the minimum",
  iB: "Insufficient balance",
  wdOk: "Withdraw request submitted",
  eNumber: "Enter a valid account number",
  eBank: "Enter bank name",
  eName: "Enter account holder name",
  eBranch: "Enter branch name",
  eRouting: "Enter a valid routing number",
  rateNotSet: "BDT withdraw is unavailable right now",
  paymentNumberRequired: "Enter a valid account number",
  bankNameRequired: "Enter bank name",
  accountNameRequired: "Enter account holder name",
  branchRequired: "Enter branch name",
  routingRequired: "Enter a valid routing number",
  badPaymentMethod: "Invalid payment method",
  badNetwork: "Invalid network",
  badCoin: "Invalid coin",
  badAddress: "Invalid address",
};

const fmt = (v, d = 8) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: d });

const CSS = `
.wd{
  --w-card:#ffffff;--w-tx:#141b29;--w-mu:#8590a3;--w-ln:#e8ebf0;--w-bd:#c3cad6;--w-soft:#f4f6f9;
  --w-ink:#141b29;--w-inkx:#ffffff;--w-gr:#0a9f72;--w-rd:#d84d5a;
  --w-sh:0 10px 28px -18px rgba(20,27,41,.35);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Noto Sans","Noto Sans Bengali","Helvetica Neue",Arial,sans-serif;
  -webkit-font-smoothing:antialiased;color:var(--w-tx);padding:0 14px 32px;
}
.cx.dark .wd{--w-card:#14233b;--w-tx:#eaf0f8;--w-mu:#8795ac;--w-ln:#22324f;--w-bd:#3d4f70;--w-soft:#0f1c31;--w-ink:#eaf0f8;--w-inkx:#0d1626;--w-sh:none}
.wd,.wd *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.wd button{font-family:inherit;cursor:pointer}

.wd-hero{position:relative;overflow:hidden;margin:12px 0;padding:20px 20px 18px;border-radius:18px;color:#fff;text-align:center;
  background:linear-gradient(135deg,#1d222c 0%,#2a303c 100%);box-shadow:0 14px 30px -18px rgba(0,0,0,.6)}
.wd-hero::after{content:"";position:absolute;right:-50px;top:-60px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.06)}
.wd-hero small{display:block;font-size:12px;opacity:.7;letter-spacing:.3px}
.wd-hero b{position:relative;z-index:1;display:block;margin-top:8px;font-size:24px;font-weight:700;letter-spacing:-.3px;font-variant-numeric:tabular-nums;word-break:break-all}
.wd-hero b em{font-style:normal;font-size:13px;font-weight:600;opacity:.8;margin-inline-start:6px}

.wd-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;margin-bottom:12px;background:var(--w-card);border:1px solid var(--w-ln);border-radius:14px}
.wd .wd-tab{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
  min-height:44px;padding:5px!important;border-radius:10px!important;border:0!important;background:transparent!important;color:var(--w-mu)!important;
  font-size:14px;font-weight:650;transition:.2s}
.wd .wd-tab.on{background:var(--w-ink)!important;color:var(--w-inkx)!important}

.wd-card{margin-bottom:12px;padding:16px;border-radius:16px;background:var(--w-card);border:1px solid var(--w-ln);box-shadow:var(--w-sh)}
.wd-card h4{margin:0 0 10px;font-size:12.5px;font-weight:600;color:var(--w-mu);letter-spacing:.3px}
.wd-card h4:not(:first-child){margin-top:18px}

.wd-pills{display:flex;flex-wrap:wrap;gap:8px}
.wd .wd-pill{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
  min-width:68px;height:40px;padding:0 16px!important;border-radius:11px!important;
  border:1.5px solid var(--w-bd)!important;background:var(--w-card)!important;color:var(--w-tx)!important;
  font-size:13.5px;font-weight:600;line-height:1;transition:background .15s ease,border-color .15s ease,color .15s ease}
.wd .wd-pill:active{transform:scale(.97)}
.wd .wd-pill.on{background:var(--w-ink)!important;border-color:var(--w-ink)!important;color:var(--w-inkx)!important}

.wd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.wd .wd-opt{display:flex!important;align-items:center!important;gap:10px;min-width:0;padding:11px 10px!important;border-radius:13px!important;text-align:start;
  background:var(--w-card)!important;color:var(--w-tx)!important;border:1.5px solid var(--w-bd)!important;transition:.15s}
.wd .wd-opt.on{border-color:var(--w-ink)!important;background:var(--w-soft)!important}
.wd-opt img,.wd-opt .lg{width:34px;height:34px;border-radius:50%;flex-shrink:0;object-fit:contain;background:#fff;padding:3px;border:1px solid var(--w-ln)}
.wd-opt .lg{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:#fff;background:#3a4a66;padding:0;border:0}
.wd-opt b{font-size:14px}

.wd-in{display:flex;align-items:center;gap:8px;height:50px;padding:0 8px 0 14px;border-radius:12px;background:var(--w-soft);border:1.5px solid var(--w-bd);transition:border-color .2s,box-shadow .2s}
.wd-in:focus-within{border-color:var(--w-ink);box-shadow:none}
.wd .wd-in input{flex:1;min-width:0;height:100%;margin:0;padding:0;border:0!important;border-radius:0!important;outline:0!important;box-shadow:none!important;
  -webkit-appearance:none;appearance:none;background:transparent!important;color:var(--w-tx);caret-color:var(--w-tx);font-size:14.5px;font-weight:500;line-height:normal}
.wd .wd-in input:focus,.wd .wd-in input:focus-visible,.wd .wd-in input:active{border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important}
.wd .wd-in input::placeholder{color:var(--w-mu);font-weight:400}
.wd .wd-in input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px var(--w-soft) inset!important;-webkit-text-fill-color:var(--w-tx)!important}
.wd-in b{display:flex;align-items:center;font-size:13px;font-weight:700;color:var(--w-tx);padding-inline-end:4px}
.wd .wd-in .all{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
  height:34px;padding:0 14px!important;border-radius:9px!important;border:1px solid var(--w-bd)!important;
  background:var(--w-card)!important;color:var(--w-tx)!important;font-size:12.5px;font-weight:700;line-height:1}
.wd .wd-in .all:active{background:var(--w-ink)!important;color:var(--w-inkx)!important}
.wd-note{margin-top:8px;font-size:12px;color:var(--w-mu);line-height:1.5}

.wd-sum{margin-bottom:12px;padding:6px 16px;border-radius:16px;background:var(--w-card);border:1px solid var(--w-ln);box-shadow:var(--w-sh)}
.wd-sum .r{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;font-size:13px;border-bottom:1px dashed var(--w-bd)}
.wd-sum .r:last-child{border-bottom:0}
.wd-sum .r span{color:var(--w-mu)}
.wd-sum .r b{font-weight:600;text-align:end;font-variant-numeric:tabular-nums;word-break:break-all}
.wd-sum .r.rv b{font-size:15px;font-weight:700;color:var(--w-gr)}

.wd .wd-go{display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;
  width:100%;height:52px;padding:0 20px!important;border:0!important;border-radius:14px!important;
  background:linear-gradient(135deg,#2a303c,#141b29)!important;color:#fff!important;font-size:15px;font-weight:600;letter-spacing:.3px;line-height:1;
  box-shadow:0 12px 24px -14px rgba(20,27,41,.8);transition:transform .12s ease,opacity .2s}
.cx.dark .wd .wd-go{background:linear-gradient(135deg,#f4f7fb,#cfd7e4)!important;color:#0d1626!important;box-shadow:0 12px 24px -14px rgba(0,0,0,.7)}
.wd .wd-go:active{transform:scale(.985)}
.wd .wd-go:disabled{opacity:.6}

.wd-tov{position:fixed;inset:0;z-index:700;display:flex;align-items:center;justify-content:center;padding:0 28px;
  background:rgba(8,14,26,.28);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);animation:wdfade .18s ease}
.wd-toast{width:100%;max-width:300px;padding:24px 22px 22px;border-radius:20px;text-align:center;background:var(--w-card);color:var(--w-tx);
  border:1px solid var(--w-ln);box-shadow:0 28px 60px -22px rgba(0,0,0,.55);animation:wdpop .22s cubic-bezier(.2,.8,.2,1)}
.wd-toast i{display:grid;place-items:center;width:52px;height:52px;margin:0 auto 14px;border-radius:50%;font-style:normal;font-size:26px;font-weight:700;line-height:1;color:#fff}
.wd-toast.ok i{background:linear-gradient(135deg,#22c493,#0a9f72);box-shadow:0 10px 20px -10px var(--w-gr)}
.wd-toast.bad i{background:linear-gradient(135deg,#ee6a75,#d84d5a);box-shadow:0 10px 20px -10px var(--w-rd)}
.wd-toast p{margin:0;font-size:14.5px;font-weight:600;line-height:1.45;word-break:break-word}
.wd-toast em{display:block;margin-top:14px;height:3px;border-radius:3px;background:var(--w-ln);overflow:hidden;font-style:normal}
.wd-toast em::after{content:"";display:block;height:100%;border-radius:3px;transform-origin:left;animation:wdbar ${TOAST_MS}ms linear forwards}
.wd-toast.ok em::after{background:var(--w-gr)}
.wd-toast.bad em::after{background:var(--w-rd)}
@keyframes wdpop{from{transform:scale(.9) translateY(6px);opacity:0}to{transform:none;opacity:1}}
@keyframes wdfade{from{opacity:0}to{opacity:1}}
@keyframes wdbar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@media(prefers-reduced-motion:reduce){.wd-tov,.wd-toast,.wd-toast em::after{animation:none!important}}
`;

function Pills({ list, v, set }) {
  return (
    <div className="wd-pills">
      {list.map((x) => (
        <button key={x} type="button" className={"wd-pill" + (x === v ? " on" : "")} onClick={() => set(x)}>{x}</button>
      ))}
    </div>
  );
}

export default function Withdraw({ W, go }) {
  const t = useT();
  const L = (key, fb) => {
    const s = t(key);
    return s && s !== key ? s : fb;
  };
  const txt = (k) => L(k, FALLBACK[k] || k);

  const [mode, setMode] = useState("crypto"); // crypto | bdt
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ k: "", ok: false, n: 0 });

  // backend rules
  const [rules, setRules] = useState({ crypto: {}, local: null });

  // crypto
  const [coin, setCoin] = useState("USDT");
  const [net, setNet] = useState("TRC20");
  const [addr, setAddr] = useState("");

  // bdt
  const [bm, setBm] = useState("bkash");
  const [accNo, setAccNo] = useState("");
  const [accName, setAccName] = useState(""); // shudhu Bank e lagbe
  const [bankName, setBankName] = useState("");
  const [branch, setBranch] = useState("");
  const [routing, setRouting] = useState("");

  const [amt, setAmt] = useState("");

  const isBdt = mode === "bdt";
  const isBank = bm === "bank";

  // ---------- coins / networks (shudhu USDT + BTC) ----------
  const cr = rules.crypto || {};
  const fromServer = ALLOWED_COINS.filter((c) => cr[c]);
  const coins = fromServer.length ? fromServer : ALLOWED_COINS;
  const netsOf = (c) => (cr[c]?.networks?.length ? cr[c].networks : NETS_FB[c] || []);
  const nl = netsOf(coin);
  const nn = nl.includes(net) ? net : nl[0];

  const pickCoin = (c) => { setCoin(c); setNet(netsOf(c)[0]); };

  // ---------- amounts ----------
  const local = rules.local;
  const activeCoin = isBdt ? "USDT" : coin;
  const held = W.w[activeCoin] || 0;
  const a = parseFloat(amt) || 0;

  let fee, min;
  if (isBdt) {
    fee = local ? parseFloat(local.fee) : 0.5;
    min = local ? parseFloat(local.min) : BDT_MIN;
  } else {
    fee = cr[coin] ? parseFloat(cr[coin].fee) : WFEE[coin] || 0;
    min = cr[coin] ? parseFloat(cr[coin].min) : 0;
  }
  const rate = local ? parseFloat(local.rate) : 0;
  const netAmt = Math.max(0, a - fee);
  const bdtOut = Math.floor(netAmt * rate * 100) / 100;

  const flash = (k, ok = false) => setMsg({ k, ok, n: Date.now() });

  useEffect(() => {
    let alive = true;
    api("/withdraw/methods")
      .then((r) => { if (alive && r) setRules({ crypto: r.crypto || {}, local: r.local || null }); })
      .catch(() => {
        // purano endpoint fallback
        api("/withdraw/rules").then((r) => { if (alive && r) setRules({ crypto: r, local: null }); }).catch(() => {});
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!msg.k) return undefined;
    const id = setTimeout(() => setMsg((m) => ({ ...m, k: "" })), TOAST_MS);
    return () => clearTimeout(id);
  }, [msg.n, msg.k]);

  const switchMode = (m) => {
    if (m === mode) return;
    setMode(m);
    setAmt("");
  };

  const submit = async () => {
    if (busy) return;
    if (W.guest) return W.needLogin();

    let body;

    if (!isBdt) {
      const ad = addr.trim();
      if (!ad) return flash("eAddr");
      if (!/^[A-Za-z0-9]{20,100}$/.test(ad)) return flash("bAddr");
      body = { method_type: "crypto", coin, network: nn, address: ad, amount: a };
    } else {
      if (!local) return flash("rateNotSet");
      const no = accNo.trim();

      if (isBank) {
        // Bank: sob detail bodhyotamulok
        if (!accName.trim()) return flash("eName");
        if (!bankName.trim()) return flash("eBank");
        if (!branch.trim()) return flash("eBranch");
        if (!/^\d{5,20}$/.test(routing.trim())) return flash("eRouting");
        if (!/^\d{5,30}$/.test(no)) return flash("eNumber");

        body = {
          method_type: "bank",
          coin: "USDT",
          amount: a,
          account_number: no,
          account_name: accName.trim(),
          account_type: null,
          bank_name: bankName.trim(),
          branch: branch.trim(),
          routing_number: routing.trim(),
        };
      } else {
        if (!/^01\d{9}$/.test(no)) return flash("eNumber");

        body = {
          method_type: bm,
          coin: "USDT",
          amount: a,
          account_number: no,
          account_name: null,
          account_type: "personal",
          bank_name: null,
          branch: null,
          routing_number: null,
        };
      }
    }

    if (!(a > 0)) return flash("eAmt");
    if (a <= fee) return flash("feeLow");
    if (a < min) return flash("minAmt");
    if (a > held) return flash("iB");

    setBusy(true);
    try {
      await api("/withdraw", { method: "POST", body });
      await W.reload();
      setAmt(""); setAddr(""); setAccNo(""); setAccName("");
      setBankName(""); setBranch(""); setRouting("");
      flash("wdOk", true);
    } catch (e) {
      flash(e.message, false);
    }
    setBusy(false);
  };

  const input = (value, set, placeholder, props = {}) => (
    <div className="wd-in">
      <input value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} autoComplete="off" {...props} />
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="cx-top"><button onClick={() => go("home")}>‹</button><h1>{t("wd")}</h1><span /></div>

      <div className="wd">
        <div className="wd-hero">
          <small>{t("avail")}</small>
          <b>{held.toFixed(8)}<em>{activeCoin}</em></b>
        </div>

        <div className="wd-tabs">
          {[["crypto", "Crypto"], ["bdt", "BDT"]].map(([k, label]) => (
            <button key={k} type="button" className={"wd-tab" + (mode === k ? " on" : "")} aria-pressed={mode === k} onClick={() => switchMode(k)}>
              {label}
            </button>
          ))}
        </div>

        <div className="wd-card">
          {!isBdt && (
            <>
              <h4>{t("coin")}</h4>
              <Pills list={coins} v={coin} set={pickCoin} />
              <h4>{t("net")}</h4>
              <Pills list={nl} v={nn} set={setNet} />
              <h4>{t("addr")}</h4>
              {input(addr, setAddr, t("addr"))}
            </>
          )}

          {isBdt && (
            <>
              <h4>{L("wdMethod", "Withdraw method")}</h4>
              <div className="wd-grid">
                {BDT_LIST.map((k) => (
                  <button key={k} type="button" className={"wd-opt" + (bm === k ? " on" : "")} onClick={() => setBm(k)}>
                    {LOGOS[k] ? <img src={LOGOS[k]} alt={LABEL[k]} /> : <span className="lg">{LABEL[k].slice(0, 1)}</span>}
                    <b>{LABEL[k]}</b>
                  </button>
                ))}
              </div>

              {isBank && (
                <>
                  <h4>{L("wdAccName", "Account holder name")}</h4>
                  {input(accName, setAccName, L("wdAccName", "Account holder name"))}
                  <h4>{L("wdBankName", "Bank name")}</h4>
                  {input(bankName, setBankName, L("wdBankName", "Bank name"))}
                  <h4>{L("wdBranchName", "Branch name")}</h4>
                  {input(branch, setBranch, L("wdBranchName", "Branch name"))}
                  <h4>{L("wdRoutingNo", "Routing number")}</h4>
                  {input(routing, setRouting, L("wdRoutingNo", "Routing number"), { inputMode: "numeric" })}
                </>
              )}

              <h4>{isBank ? L("wdAccNo", "Account number") : `${LABEL[bm]} ${L("dpNumber", "number")}`}</h4>
              {input(accNo, setAccNo, isBank ? L("wdAccNo", "Account number") : "01XXXXXXXXX", { inputMode: "numeric" })}
            </>
          )}

          <h4>{isBdt ? `${t("amount")} (USDT)` : t("amount")}</h4>
          <div className="wd-in">
            <input value={amt} onChange={(e) => setAmt(e.target.value)} placeholder={t("amount")} inputMode="decimal" />
            <b>{activeCoin}</b>
            <button type="button" className="all" onClick={() => setAmt(String(held))}>{t("all")}</button>
          </div>
          {min > 0 && <div className="wd-note">{L("wdMin", "Minimum")}: {fmt(min)} {activeCoin}</div>}
          {isBdt && !local && <div className="wd-note">{txt("rateNotSet")}</div>}
        </div>

        <div className="wd-sum">
          <div className="r"><span>{t("avail")}</span><b>{held.toFixed(8)} {activeCoin}</b></div>
          <div className="r"><span>{t("fee")}</span><b>{fee} {activeCoin}</b></div>
          {isBdt && local && (
            <div className="r"><span>{L("wdRate", "Rate")}</span><b>1 USDT = {fmt(rate, 2)} BDT</b></div>
          )}
          {isBdt ? (
            <div className="r rv"><span>{t("recv")}</span><b>{fmt(bdtOut, 2)} BDT</b></div>
          ) : (
            <div className="r rv"><span>{t("recv")}</span><b>{netAmt.toFixed(8)} {coin}</b></div>
          )}
        </div>

        <button type="button" className="wd-go" disabled={busy || (isBdt && !local)} onClick={submit}>{t("submit")}</button>

        {msg.k && (
          <div className="wd-tov" key={msg.n} onClick={() => setMsg((m) => ({ ...m, k: "" }))}>
            <div className={"wd-toast " + (msg.ok ? "ok" : "bad")} role="alert" onClick={(e) => e.stopPropagation()}>
              <i>{msg.ok ? "✓" : "!"}</i>
              <p>{txt(msg.k)}</p>
              <em />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
