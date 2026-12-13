import { useState } from 'react';
import { Banknote, Landmark, Smartphone, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import useFetch from '../hooks/useFetch';
import { sellerWallet, sellerWithdraw } from '../services/sellerService';
import { addMethod, listMethods, removeMethod, setDefaultMethod } from '../services/paymentMethodService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { Field, KpiCard, PageHeader, TableWrap } from '../admin/ui';

const KINDS = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account' };
const EMPTY = { kind: 'jazzcash', accountTitle: '', accountNumber: '', bankName: '' };

export default function SellerPayments() {
  const wallet = useFetch(sellerWallet, []);
  const methods = useFetch(listMethods, []);
  const [form, setForm] = useState(null);
  const [wd, setWd] = useState(null);
  const [busy, setBusy] = useState(false);
  const w = wallet.data;
  const list = methods.data || [];

  const add = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await addMethod(form); toast.success('Payout account added'); setForm(null); methods.reload(); wallet.reload(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const withdraw = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await sellerWithdraw({ amount: Number(wd.amount), methodId: wd.methodId }); toast.success('Withdrawal requested'); setWd(null); wallet.reload(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  if (wallet.loading && !w) return <Loader full />;
  return (
    <div>
      <PageHeader title="Payments" subtitle="Your earnings, payout accounts and withdrawals" actions={<button className="btn-accent" disabled={!w?.hasPayoutMethod || !w?.balance} onClick={() => setWd({ amount: '', methodId: (list.find((m) => m.isDefault) || list[0])?._id })}><Banknote size={16} /> Withdraw</button>} />
      {w && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Available balance" value={formatCurrency(w.balance)} icon={Banknote} tone="gold" />
          <KpiCard label="Total earned" value={formatCurrency(w.totalEarned)} icon={Banknote} />
          <KpiCard label="Paid out" value={formatCurrency(w.totalPaidOut)} icon={Banknote} tone="ink" />
          <KpiCard label="COD awaiting delivery" value={formatCurrency(w.pendingCod)} icon={Banknote} />
        </div>
      )}
      <p className="mt-2 text-xs text-ink-mute">Card payments are credited when the customer pays; cash on delivery orders are credited once delivered. No sale or withdrawal fee is deducted. Demo mode: payouts are simulated.</p>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Payout accounts</h2><button className="btn-outline btn-sm" onClick={() => setForm(EMPTY)}>Add account</button></div>
        {!list.length ? <p className="panel p-5 text-sm text-ink-soft">Add JazzCash, Easypaisa or a bank account to receive your earnings.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">{list.map((m) => (
            <li key={m._id} className="panel flex items-center gap-3 p-4">
              {m.kind === 'bank' ? <Landmark className="text-pine-600" /> : <Smartphone className="text-pine-600" />}
              <div className="min-w-0 flex-1"><p className="font-semibold">{KINDS[m.kind]}{m.bankName ? ` · ${m.bankName}` : ''}</p><p className="font-mono text-sm text-ink-soft">{m.masked}</p><p className="text-xs text-ink-mute">{m.accountTitle}</p></div>
              {m.isDefault ? <span className="chip bg-pine-100 text-pine-700">Default</span> : <button className="btn-outline btn-sm" onClick={async () => { await setDefaultMethod(m._id); methods.reload(); }}>Default</button>}
              <button className="btn-ghost btn-sm text-brick-600" aria-label={`Remove ${m.label}`} onClick={async () => { try { await removeMethod(m._id); methods.reload(); wallet.reload(); } catch (e) { toast.error(getErrorMessage(e)); } }}><Trash2 size={15} /></button>
            </li>))}</ul>
        )}
      </section>

      <h2 className="mb-3 mt-8 text-lg font-bold">Transactions</h2>
      <TableWrap><table className="tbl"><thead><tr><th>Date</th><th>Type</th><th>Details</th><th className="text-right">Amount</th><th className="text-right">Balance</th></tr></thead>
        <tbody>{(w?.transactions || []).map((t) => <tr key={t._id}><td>{formatDate(t.createdAt, true)}</td><td className="capitalize">{t.type}</td><td className="text-xs">{t.description}{t.order?.trackingId ? ` (${t.order.trackingId})` : ''}{t.reference ? ` · ${t.reference}` : ''}</td><td className={`text-right font-semibold ${t.amount < 0 ? 'text-brick-600' : 'text-pine-700'}`}>{t.amount < 0 ? '-' : '+'}{formatCurrency(Math.abs(t.amount))}</td><td className="text-right">{formatCurrency(t.balanceAfter)}</td></tr>)}</tbody></table></TableWrap>

      <Modal open={!!form} onClose={() => setForm(null)} title="Add payout account">
        {form && (
          <form onSubmit={add} className="space-y-4">
            <Field label="Account type" id="m-k"><select id="m-k" className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Account title (name)" id="m-t"><input id="m-t" required className="input" value={form.accountTitle} onChange={(e) => setForm({ ...form, accountTitle: e.target.value })} /></Field>
            {form.kind === 'bank' && <Field label="Bank name" id="m-b"><input id="m-b" required className="input" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></Field>}
            <Field label={form.kind === 'bank' ? 'IBAN (PK + 22 characters)' : 'Mobile account number'} id="m-n"><input id="m-n" required className="input font-mono" placeholder={form.kind === 'bank' ? 'PK36SCBL0000001123456702' : '03001234567'} value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Save account</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!wd} onClose={() => setWd(null)} title="Withdraw earnings">
        {wd && (
          <form onSubmit={withdraw} className="space-y-4">
            <p className="text-sm text-ink-soft">Available: <b>{formatCurrency(w.balance)}</b></p>
            <Field label="Amount (PKR)" id="w-a"><input id="w-a" type="number" required min="0.01" step="0.01" max={w.balance} className="input" value={wd.amount} onChange={(e) => setWd({ ...wd, amount: e.target.value })} /></Field>
            <Field label="Send to" id="w-m"><select id="w-m" className="input" value={wd.methodId} onChange={(e) => setWd({ ...wd, methodId: e.target.value })}>{list.map((m) => <option key={m._id} value={m._id}>{m.label}</option>)}</select></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setWd(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Withdraw</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
