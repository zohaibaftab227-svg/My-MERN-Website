import { formatCurrency, formatDate } from '../utils/format';

// Printable invoice (the rest of the page is hidden with .no-print when printing)
export default function InvoiceView({ data, onClose }) {
  const { order, invoiceNumber, issuedAt } = data;
  return (
    <section className="print-area panel mx-auto mt-6 max-w-3xl bg-white p-8" aria-label="Invoice">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-3xl font-extrabold">ApnaMart</p>
          <p className="text-sm text-ink-mute">Pakistan's online marketplace</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-display text-2xl font-extrabold">INVOICE</p>
          <p className="font-semibold">{invoiceNumber}</p>
          <p className="text-ink-mute">Issued {formatDate(issuedAt)}</p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div><p className="font-semibold">Billed to</p><p>{order.shippingAddress?.fullName}</p><p className="text-ink-soft">{order.shippingAddress?.address}, {order.shippingAddress?.city}</p><p className="text-ink-soft">{order.shippingAddress?.phone}</p></div>
        <div className="sm:text-right"><p className="font-semibold">Order #{String(order._id).slice(-6).toUpperCase()}</p><p className="text-ink-soft">Placed {formatDate(order.createdAt)}</p><p className="capitalize text-ink-soft">Payment: {order.paymentMethod} ({order.paymentStatus})</p></div>
      </div>
      <table className="tbl mt-6">
        <thead><tr><th>Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
        <tbody>{order.items.map((i, k) => (<tr key={k}><td>{i.name}</td><td className="text-right">{i.quantity}</td><td className="text-right">{formatCurrency(i.price)}</td><td className="text-right">{formatCurrency(i.price * i.quantity)}</td></tr>))}</tbody>
      </table>
      <dl className="ml-auto mt-4 w-64 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatCurrency(order.itemsPrice)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{formatCurrency(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Shipping</dt><dd>{formatCurrency(order.shippingPrice)}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-lg font-extrabold"><dt>Total</dt><dd>{formatCurrency(order.totalPrice)}</dd></div>
      </dl>
      <div className="no-print mt-6 flex gap-2">
        <button className="btn-dark" onClick={() => window.print()}>Print invoice</button>
        {onClose && <button className="btn-outline" onClick={onClose}>Close</button>}
      </div>
    </section>
  );
}
