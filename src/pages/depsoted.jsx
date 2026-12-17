import React, { useState, useRef, useEffect } from "react";
import { api } from "./Home";

export const MOBILE = ["bkash", "nagad", "rocket"];
const NAMES = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket" };
const ACTION = { personal: "Send Money", agent: "Cash Out", merchant: "Payment" };

const fmt = (v, max = 2) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: max });

export default function MobileDeposit({ methods, step, setStep, W, L, errText, compress }) {
  const [id, setId] = useState(methods[0]?.id ?? null);
  const [amt, setAmt] = useState("");
  const [sender, setSender] = useState("");
  const [txid, setTxid] = useState("");
  const [proof, setProof] = useState("");
  const [quote, setQuote] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);

  const method = methods.find((m) => m.id === id) || methods[0];
  const a = Number(amt);
  const inRange = a >= Number(method.min_amount) && a <= Number(method.max_amount);
  const name = NAMES[method.method_type];
  const action = ACTION[method.account_type] || ACTION.personal;

  const fail = (e) =>
    e?.message === "rateNotSet"
      ? L("dpNoRate", "BDT deposit is unavailable right now. Please contact support.")
      : errText(e);

  // USDT preview: rate backend থেকে আসে
  useEffect(() => {
    setQuote(null);
    if (W.guest || !inRange) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api(`/deposit/quote?payment_method_id=${method.id}&amount=${a}`);
        if (alive) setQuote(res?.data ?? res);
      } catch (e) {
        if (alive) setMsg(fail(e));
      }
    }, 400);
    return () => { alive = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method.id, a, inRange, W.guest]);

  const rangeMsg = `${L("dpLimit", "Limit")}: ${fmt(method.min_amount)} - ${fmt(method.max_amount)} BDT`;

  const next = () => {
    if (!inRange) return setMsg(rangeMsg);
    setMsg("");
    setStep(2);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(method.account_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setMsg(L("dpCopyFail", "Could not copy"));
    }
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setProof(await compress(f));
      setMsg("");
    } catch {
      setMsg(L("dpImgFail", "Could not read the image"));
    }
  };

  const submit = async () => {
    if (busy) return;
    if (W.guest) return W.needLogin();
    if (!inRange) return setMsg(rangeMsg);
    if (!/^01\d{9,10}$/.test(sender.trim())) return setMsg(L("dpBadSender", "Enter the number you paid from"));
    if (txid.trim().length < 3) return setMsg(L("dpBadTxid", "Enter a valid transaction ID"));
    if (!proof) return setMsg(L("dpProof", "Upload the payment screenshot"));

    setBusy(true);
    setMsg("");
    try {
      await api("/deposit", {
        method: "POST",
        body: {
          payment_method_id: method.id,
          amount: a,
          txid: txid.trim(),
          sender_info: sender.trim(),
          proof_url: proof,
        },
      });
      setStep(4);
    } catch (e) {
      setMsg(fail(e));
    }
    setBusy(false);
  };

  const field = (label, value, set, extra) => (
    <div className="dp-field">
      <div className="dp-flbl">{label}</div>
      <input className="dp-in" value={value} autoComplete="off" onChange={(e) => { set(e.target.value); setMsg(""); }} {...extra} />
    </div>
  );

  return (
    <>
      <div className="dp-card">
        {step === 1 ? (
          <>
            <h2 className="dp-h">{L("dpSelMethod", "Select payment method")}</h2>
            <div className="dp-coins">
              {methods.map((m) => (
                <button key={m.id} className={"dp-coin" + (m.id === method.id ? " on" : "")} onClick={() => { setId(m.id); setMsg(""); }}>
                  <span><b>{NAMES[m.method_type]}</b><small>{m.name}</small></span>
                </button>
              ))}
            </div>
            <h2 className="dp-h sp">{L("dpEnterAmt", "Deposit amount")}</h2>
            <div className="dp-amount">
              <input value={amt} inputMode="decimal" placeholder="0" onChange={(e) => { setAmt(e.target.value); setMsg(""); }} />
              <em>BDT</em>
            </div>
            <div className="dp-limit">{rangeMsg}</div>
          </>
        ) : (
          <div className="dp-sum">
            <div>
              <b>{fmt(a)} BDT</b>
              <small>{name}</small>
            </div>
          </div>
        )}

        {quote && (
          <div className="dp-limit">
            {L("dpReceive", "You will receive")}: <b>{fmt(quote.credit_amount, 8)} {quote.coin}</b> (1 {quote.coin} = {fmt(quote.rate)} BDT)
          </div>
        )}

        {step === 2 && (
          <>
            <div className="dp-kv"><span>{L("dpType", "Account type")}</span><b>{method.account_type || "personal"}</b></div>
            {method.account_name && <div className="dp-kv"><span>{L("dpAccName", "Account name")}</span><b>{method.account_name}</b></div>}
            <div className="dp-lbl">{name} {L("dpNumber", "number")}</div>
            <div className="dp-addr">
              <span>{method.account_number}</span>
              <button className={"dp-copy" + (copied ? " done" : "")} onClick={copy}>
                {copied ? L("dpCopied", "Copied") : L("dpCopy", "Copy")}
              </button>
            </div>
            {method.qr_image_url && <div className="dp-qr" style={{ marginTop: 16 }}><img src={method.qr_image_url} alt="QR code" /></div>}
            <div className="dp-warn" role="alert">
              <span>
                {L("dpMobileWarn", "Use {action} in your {name} app to pay exactly {amt} BDT to this number. Then keep the transaction ID.")
                  .replace("{action}", action).replace("{name}", name).replace("{amt}", fmt(a))}
              </span>
            </div>
            {method.instructions && <div className="dp-note">{method.instructions}</div>}
          </>
        )}

        {step === 3 && (
          <>
            {field(L("dpSender", "Your " + name + " number"), sender, setSender, { inputMode: "numeric", placeholder: "01XXXXXXXXX" })}
            {field(L("dpTxid", "Transaction ID (TrxID)"), txid, setTxid, { spellCheck: false })}
            <div className="dp-field">
              <div className="dp-flbl">{L("dpVoucher", "Payment screenshot")}</div>
              <div className="dp-drop" onClick={() => fileRef.current?.click()}>
                {proof ? <img src={proof} alt="Payment screenshot" /> : <span>{L("dpUpload", "Upload screenshot")}</span>}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            </div>
          </>
        )}

        {msg && <div className="dp-msg bad">{msg}</div>}
      </div>

      <button className="dp-primary" disabled={busy || (step === 1 && !(a > 0))} onClick={step === 1 ? next : step === 2 ? () => setStep(3) : submit}>
        <span>
          {step === 1 ? L("dpNext", "Next") : step === 2 ? L("dpConfirmPay", "Confirm payment") : busy ? L("dpSubmitting", "Submitting...") : L("dpSubmit", "Submit")}
        </span>
      </button>
    </>
  );
}
