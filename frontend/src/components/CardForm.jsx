import { CreditCard } from 'lucide-react';

const fmtNum = (v) => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
const fmtExp = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export const luhnOk = (num) => {
  const d = String(num).replace(/\D/g, '');
  if (d.length < 13) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
};
export const expiryOk = (exp) => {
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(exp);
  if (!m) return false;
  return new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59, 59) >= new Date();
};

// Sandbox card form. Only the number (for the sandbox verifier), holder and expiry are sent; CVC is never sent or stored.
export default function CardForm({ value, onChange, showSave = false, showSimulate = true }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="space-y-3 rounded-lg border border-line bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><CreditCard size={16} /> Card details <span className="chip bg-marigold-100 text-amber-900">Sandbox</span></p>
      <div>
        <label htmlFor="cc-name" className="label">Name on card</label>
        <input id="cc-name" className="input" autoComplete="cc-name" value={value.holder} onChange={set('holder')} placeholder="As printed on the card" />
      </div>
      <div>
        <label htmlFor="cc-num" className="label">Card number</label>
        <input id="cc-num" inputMode="numeric" autoComplete="off" className="input" placeholder="4242 4242 4242 4242" value={value.number} onChange={(e) => onChange({ ...value, number: fmtNum(e.target.value) })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="cc-exp" className="label">Expiry</label><input id="cc-exp" className="input" placeholder="MM/YY" maxLength={5} value={value.expiry} onChange={(e) => onChange({ ...value, expiry: fmtExp(e.target.value) })} /></div>
        <div><label htmlFor="cc-cvc" className="label">CVC</label><input id="cc-cvc" className="input" inputMode="numeric" placeholder="123" maxLength={4} value={value.cvc} onChange={set('cvc')} /></div>
      </div>
      {showSave && (
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={value.save} onChange={(e) => onChange({ ...value, save: e.target.checked })} /> Save this card for next time (only brand, last 4 digits and expiry are stored)
        </label>
      )}
      {showSimulate && (
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={value.fail} onChange={(e) => onChange({ ...value, fail: e.target.checked })} /> Simulate a failed payment
        </label>
      )}
      <p className="text-xs text-ink-mute">Demo card: 4242 4242 4242 4242, any future expiry, any CVC. Money moves inside a sandbox ledger; no real charge is made.</p>
    </div>
  );
}

export const emptyCard = { holder: '', number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', fail: false, save: false };
