import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { getPayments } from '../services/orderService';
import { formatCurrency, formatDate } from '../utils/format';
import { PageHeader, TableWrap } from './ui';

export default function Payments() {
  const { data, loading } = useFetch(getPayments, []);
  const rows = data || [];
  return (
    <div>
      <PageHeader title="Payments" subtitle="All payment transactions (sandbox)." />
      {loading ? <Loader /> : !rows.length ? <EmptyState title="No payments yet" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Date</th><th>Customer</th><th>Order</th><th>Transaction</th><th>Card</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p._id}>
                  <td>{formatDate(p.createdAt, true)}</td>
                  <td>{p.user?.name || 'Guest checkout'}</td>
                  <td>#{String(p.order?._id || p.order).slice(-6).toUpperCase()}</td>
                  <td className="font-mono text-xs">{p.transactionId || '-'}</td>
                  <td>{p.cardLast4 ? `•••• ${p.cardLast4}` : p.method}</td>
                  <td className="text-right font-semibold">{formatCurrency(p.amount)}</td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
