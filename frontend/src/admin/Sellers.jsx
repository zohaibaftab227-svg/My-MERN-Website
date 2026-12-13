import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import useFetch from '../hooks/useFetch';
import { adminSellerApprove, adminSellerKycDocument, adminSellerStatus, adminSellers } from '../services/sellerService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { PageHeader, TableWrap } from './ui';

export default function Sellers() {
  const { data, loading, reload } = useFetch(adminSellers, []);
  const [kyc, setKyc] = useState(null);
  const [kycLoading, setKycLoading] = useState(null);
  useEffect(() => () => {
    if (kyc) Object.values(kyc.documents).forEach((url) => URL.revokeObjectURL(url));
  }, [kyc]);

  const toggle = async (s) => {
    try { await adminSellerStatus(s._id, s.status === 'active' ? 'suspended' : 'active'); toast.success('Seller updated'); reload(); } catch (e) { toast.error(getErrorMessage(e)); }
  };
  const approve = async (seller) => {
    try { await adminSellerApprove(seller._id); toast.success('Fee verified and seller approved'); reload(); } catch (e) { toast.error(getErrorMessage(e)); }
  };
  const viewKyc = async (seller) => {
    setKycLoading(seller._id);
    try {
      const types = ['cnicFront', 'cnicBack', 'selfie'];
      const blobs = await Promise.all(types.map((type) => adminSellerKycDocument(seller._id, type)));
      const documents = Object.fromEntries(types.map((type, index) => [type, URL.createObjectURL(blobs[index])]));
      setKyc({ storeName: seller.storeName, documents });
    } catch (e) {
      toast.error(getErrorMessage(e, 'Could not load identity documents'));
    } finally {
      setKycLoading(null);
    }
  };
  if (loading && !data) return <Loader full />;
  return (
    <div>
      <PageHeader title="Sellers" subtitle="Superadmin-only review of JazzCash fee references and private identity documents" />
      <TableWrap><table className="tbl"><thead><tr><th>Store</th><th>City</th><th>Joined</th><th>Rs. 200 fee reference</th><th>Documents</th><th className="text-right">Products</th><th className="text-right">Orders</th><th className="text-right">Revenue</th><th>Status</th><th /></tr></thead>
        <tbody>{(data || []).map((s) => (
          <tr key={s._id}><td><b>{s.storeName}</b><span className="block text-xs text-ink-mute">{s.email}</span></td><td>{s.city}</td><td>{formatDate(s.createdAt)}</td><td><span className="block">{s.feePaymentReference || '—'}</span><StatusBadge status={s.feeStatus === 'paid' ? 'ok' : 'pending'}>{s.feeStatus || 'paid'}</StatusBadge></td>
            <td>{s.hasKycDocuments ? <button className="btn-outline btn-sm" disabled={kycLoading === s._id} onClick={() => viewKyc(s)}>{kycLoading === s._id ? 'Loading...' : 'Review'}</button> : 'Missing'}</td>
            <td className="text-right">{s.products}</td><td className="text-right">{s.orders}</td><td className="text-right">{formatCurrency(s.revenue)}</td>
            <td><StatusBadge status={s.status === 'active' ? 'ok' : s.status === 'pending_review' ? 'pending' : 'cancelled'}>{s.status}</StatusBadge></td>
            <td className="whitespace-nowrap">{s.status === 'pending_review' ? <button className="btn-primary btn-sm" disabled={!s.hasKycDocuments || !s.feePaymentReference} onClick={() => approve(s)}>Verify & approve</button> : <button className={`btn-sm ${s.status === 'active' ? 'btn-danger' : 'btn-primary'}`} onClick={() => toggle(s)}>{s.status === 'active' ? 'Suspend' : 'Activate'}</button>}</td></tr>))}</tbody></table></TableWrap>
      <Modal open={!!kyc} onClose={() => setKyc(null)} title={`Identity documents: ${kyc?.storeName || ''}`} size="xl">
        {kyc && <div className="grid gap-4 sm:grid-cols-2">
          {[['cnicFront', 'CNIC front'], ['cnicBack', 'CNIC back'], ['selfie', 'Seller photo']].map(([key, title]) => (
            <figure key={key}><figcaption className="mb-2 font-semibold">{title}</figcaption><img src={kyc.documents[key]} alt={title} className="max-h-96 w-full rounded-lg border border-line object-contain" /></figure>
          ))}
        </div>}
      </Modal>
    </div>
  );
}
