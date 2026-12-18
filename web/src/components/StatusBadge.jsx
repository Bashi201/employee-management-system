import { formatStatus } from '../utils/format.js';

// Status shown as text and colour, never colour alone
export default function StatusBadge({ status }) {
  const isActive = status === 'ACTIVE';
  return (
    <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>{formatStatus(status)}</span>
  );
}
