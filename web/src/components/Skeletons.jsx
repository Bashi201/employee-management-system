/**
 * Loading placeholders shaped like the content they stand in for, so the layout doesn't jump
 * when data arrives. Each block is aria-hidden; the wrapping element carries role="status"
 * with a label, so screen readers hear one "Loading …" message instead of empty shapes.
 */

const TABLE_ROWS = 6;

export function Skeleton({ className = '', style = undefined }) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

// Employee table (desktop) and cards (mobile)
export function EmployeeListSkeleton() {
  const rows = Array.from({ length: TABLE_ROWS }, (_, index) => index);
  return (
    <div role="status" aria-label="Loading employees">
      <div className="card employee-table-view" aria-hidden="true">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                {['Name', 'Job title', 'Department', 'Email', 'Hire date', 'Status', ''].map((label) => (
                  <th key={label || 'actions'}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row}>
                  <td>
                    <span className="employee-name-cell">
                      <Skeleton className="skeleton-avatar" />
                      <Skeleton className="skeleton-line" style={{ width: `${90 + ((row * 23) % 50)}px` }} />
                    </span>
                  </td>
                  <td>
                    <Skeleton className="skeleton-line" style={{ width: `${100 + ((row * 31) % 60)}px` }} />
                  </td>
                  <td>
                    <Skeleton className="skeleton-line" style={{ width: '80px' }} />
                  </td>
                  <td>
                    <Skeleton className="skeleton-line" style={{ width: '170px' }} />
                  </td>
                  <td>
                    <Skeleton className="skeleton-line" style={{ width: '76px' }} />
                  </td>
                  <td>
                    <Skeleton className="skeleton-pill" />
                  </td>
                  <td>
                    <span className="row-actions">
                      <Skeleton className="skeleton-icon" />
                      <Skeleton className="skeleton-icon" />
                      <Skeleton className="skeleton-icon" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="employee-cards-view" aria-hidden="true">
        {rows.slice(0, 3).map((row) => (
          <li key={row} className="card employee-card skeleton-card">
            <span className="skeleton-card-top">
              <Skeleton className="skeleton-avatar skeleton-avatar-md" />
              <span className="skeleton-stack">
                <Skeleton className="skeleton-line" style={{ width: '60%' }} />
                <Skeleton className="skeleton-line short" />
              </span>
            </span>
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-line short" />
          </li>
        ))}
      </ul>
    </div>
  );
}

// Profile header contents (cover band, overlapping avatar, name, role, tags)
export function ProfileHeaderSkeleton() {
  return (
    <>
      <div className="profile-cover" aria-hidden="true" />
      <div className="profile-identity" aria-hidden="true">
        <Skeleton className="skeleton-avatar skeleton-avatar-xl" />
        <span className="skeleton-stack">
          <Skeleton className="skeleton-line skeleton-line-lg" style={{ width: '200px' }} />
          <Skeleton className="skeleton-line" style={{ width: '140px' }} />
          <span className="profile-tags">
            <Skeleton className="skeleton-pill" />
            <Skeleton className="skeleton-pill" />
          </span>
        </span>
      </div>
    </>
  );
}

function InfoTileSkeleton({ wide = false }) {
  return (
    <div className={`info-tile${wide ? ' info-tile-wide' : ''}`}>
      <Skeleton className="skeleton-icon skeleton-icon-tile" />
      <span className="skeleton-stack">
        <Skeleton className="skeleton-line" style={{ width: '70px' }} />
        <Skeleton className="skeleton-line" style={{ width: wide ? '220px' : '110px' }} />
      </span>
    </div>
  );
}

// Change-history timeline
export function TimelineSkeleton() {
  return (
    <ol className="timeline" aria-hidden="true">
      {[0, 1].map((item) => (
        <li key={item} className="timeline-item">
          <span className="timeline-dot" />
          <span className="skeleton-stack">
            <Skeleton className="skeleton-line" style={{ width: '130px' }} />
            <Skeleton className="skeleton-line" style={{ width: item ? '200px' : '240px' }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

// Profile body: Contact, Employment and History sections
export function ProfileBodySkeleton() {
  return (
    <div className="profile-sections" role="status" aria-label="Loading employee">
      <div aria-hidden="true">
        <Skeleton className="skeleton-line skeleton-heading" />
        <div className="info-grid">
          <InfoTileSkeleton wide />
        </div>
      </div>
      <div aria-hidden="true">
        <Skeleton className="skeleton-line skeleton-heading" />
        <div className="info-grid">
          <InfoTileSkeleton />
          <InfoTileSkeleton />
          <InfoTileSkeleton wide />
        </div>
      </div>
      <div aria-hidden="true">
        <Skeleton className="skeleton-line skeleton-heading" />
        <TimelineSkeleton />
      </div>
    </div>
  );
}

// Edit form: six label + field pairs in the same two-column grid
export function FormSkeleton() {
  return (
    <div className="form-grid" role="status" aria-label="Loading employee">
      {[0, 1, 2, 3, 4, 5].map((field) => (
        <div key={field} className="form-group" aria-hidden="true">
          <Skeleton className="skeleton-line" style={{ width: `${70 + ((field * 19) % 40)}px` }} />
          <Skeleton className="skeleton-input" />
        </div>
      ))}
    </div>
  );
}

// Whole signed-in layout, shown while the Firebase session is checked
export function AppShellSkeleton() {
  return (
    <div className="dashboard-shell" role="status" aria-label="Loading your workspace">
      <aside className="sidebar" aria-hidden="true">
        <div className="sidebar-brand">
          <Skeleton className="skeleton-on-dark skeleton-icon skeleton-icon-tile" />
          <span className="skeleton-stack">
            <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '130px' }} />
            <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '100px' }} />
          </span>
        </div>
        <div className="sidebar-nav">
          <Skeleton className="skeleton-on-dark skeleton-nav-item" />
        </div>
        <div className="sidebar-footer">
          <span className="skeleton-card-top">
            <Skeleton className="skeleton-on-dark skeleton-avatar" />
            <span className="skeleton-stack">
              <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '90px' }} />
              <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '140px' }} />
            </span>
          </span>
        </div>
      </aside>
      <div className="main-area" aria-hidden="true">
        <div className="topbar">
          <span className="skeleton-stack">
            <Skeleton className="skeleton-line" style={{ width: '120px' }} />
            <Skeleton className="skeleton-line" style={{ width: '200px' }} />
          </span>
          <Skeleton className="skeleton-pill skeleton-pill-wide" />
        </div>
        <div className="page-container">
          <div className="page-header">
            <span className="skeleton-stack">
              <Skeleton className="skeleton-line skeleton-line-lg" style={{ width: '220px' }} />
              <Skeleton className="skeleton-line" style={{ width: '320px' }} />
            </span>
          </div>
          <div className="grid grid-3 summary-grid">
            {[0, 1, 2].map((card) => (
              <div key={card} className="card summary-card">
                <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '90px' }} />
                <Skeleton className="skeleton-on-dark skeleton-value" />
                <Skeleton className="skeleton-on-dark skeleton-line" style={{ width: '120px' }} />
              </div>
            ))}
          </div>
          <EmployeeListSkeleton />
        </div>
      </div>
    </div>
  );
}
