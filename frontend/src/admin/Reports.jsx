import { useSelector } from 'react-redux';
import { isAdminRole } from '../utils/format';
import { PageHeader } from './ui';
import { Comparison, Profitable, SalesChart, SlowMoving } from './SalesPanels';

// Admins see full analytics; inventory managers only get slow-moving products (API permission)
export default function Reports() {
  const role = useSelector((s) => s.auth.user?.role);
  const admin = isAdminRole(role);
  return (
    <div className="space-y-8">
      <PageHeader title="Reports & analytics" subtitle={admin ? 'Sales trends, profit and product movement.' : 'Product movement report.'} />
      {admin && <><SalesChart /><Comparison /><Profitable /></>}
      <SlowMoving />
    </div>
  );
}
