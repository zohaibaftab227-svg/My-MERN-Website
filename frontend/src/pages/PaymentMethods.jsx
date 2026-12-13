import { useState } from 'react';
import { CreditCard, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import CardForm, { expiryOk, luhnOk } from '../components/CardForm';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { addMethod, listMethods, removeMethod, setDefaultMethod } from '../services/paymentMethodService';
import { getErrorMessage } from '../services/api';

export default function PaymentMethods() {
  const { data, loading, reload } = useFetch(listMethods, []);
  const [card, setCard] = useState({ holder: '', number: '', expiry: '', cvc: '', fail: false, save: true });
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);
  const list = data || [];

  const add = async (e) => {
    e.preventDefault();
    if (card.holder.trim().length < 3) return toast.error('Enter the name on the card');
    if (!luhnOk(card.number)) return toast.error('Card number is not valid');
    if (!expiryOk(card.expiry)) return toast.error('Card expiry is invalid or in the past');
    setBusy(true);
    try {
      await addMethod({ kind: 'card', accountTitle: card.holder, cardNumber: card.number, expiry: card.expiry });
      toast.success('Card saved');
      setCard({ holder: '', number: '', expiry: '', cvc: '', fail: false, save: true });
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const makeDefault = async (id) => { try { await setDefaultMethod(id); reload(); } catch (e) { toast.error(getErrorMessage(e)); } };
  const doRemove = async () => {
    setBusy(true);
    try { await removeMethod(del._id); toast.success('Card removed'); setDel(null); reload(); } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div className="container-x py-8">
      <h1 className="page-title">Saved cards</h1>
      <p className="mt-1 text-ink-soft">For your safety only the card brand, last 4 digits and expiry are kept. The full number and CVC are never stored.</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_420px]">
        <section>
          {loading ? <Loader /> : !list.length ? <EmptyState icon={CreditCard} title="No saved cards" message="Add a card to check out faster." /> : (
            <ul className="space-y-3">
              {list.map((m) => (
                <li key={m._id} className="panel flex flex-wrap items-center gap-4 p-4">
                  <CreditCard className="text-pine-600" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{m.brand} <span className="font-mono">{m.masked}</span></p>
                    <p className="text-xs text-ink-mute">{m.accountTitle} · expires {m.expiry}</p>
                  </div>
                  {m.isDefault ? <span className="chip bg-pine-100 text-pine-700">Default</span> : <button className="btn-outline btn-sm" onClick={() => makeDefault(m._id)}>Make default</button>}
                  <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(m)} aria-label={`Remove ${m.label}`}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <form onSubmit={add} className="panel h-fit space-y-3 p-5">
          <h2 className="text-xl font-bold">Add a card</h2>
          <CardForm value={card} onChange={setCard} showSimulate={false} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : 'Save card'}</button>
        </form>
      </div>
      <ConfirmDialog open={!!del} danger title="Remove this card?" message={del ? `${del.label} will be deleted from your account.` : ''} confirmLabel="Remove" loading={busy} onConfirm={doRemove} onCancel={() => setDel(null)} />
    </div>
  );
}
