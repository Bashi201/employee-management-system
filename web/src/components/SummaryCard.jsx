/**
 * Headline number with a navy icon tile. When `share` (0–1) is given, a thin bar and a
 * "N% of total" caption show the proportion; the bar is decorative, the caption carries the meaning.
 */
export default function SummaryCard({ icon: Icon, label, value, meta, share = null }) {
  const percent = share === null ? null : Math.round(share * 100);

  return (
    <div className="card summary-card">
      <div className="summary-card-top">
        <span className="summary-label">{label}</span>
        <span className="summary-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
      </div>
      <div className="summary-value">{value}</div>
      {percent !== null && (
        <div className="summary-bar" aria-hidden="true">
          <span className="summary-bar-fill" style={{ width: `${percent}%` }} />
        </div>
      )}
      <span className="summary-meta">{percent !== null ? `${percent}% of total · ${meta}` : meta}</span>
    </div>
  );
}
