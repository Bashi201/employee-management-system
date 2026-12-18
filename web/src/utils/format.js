const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

// Show an ISO date (YYYY-MM-DD) in the reader's locale, e.g. "14 Mar 2022"
export function formatDate(isoDate) {
  if (!isoDate) {
    return '—';
  }
  const [year, month, day] = String(isoDate).split('-').map(Number);
  // Build a local date so the day never shifts across time zones
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? String(isoDate) : dateFormatter.format(date);
}

// ACTIVE -> "Active", INACTIVE -> "Inactive"
export function formatStatus(status) {
  return status === 'ACTIVE' ? 'Active' : 'Inactive';
}

// "Alice Perera" -> "AP"; "hr@company.com" -> "HR"
export function getInitials(nameOrEmail) {
  const source = String(nameOrEmail || '').split('@')[0].trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Time since hire as "3 yrs 2 mos", "5 mos", "Joined this month" or "Starts soon"
export function formatTenure(isoDate, now = new Date()) {
  if (!isoDate) {
    return '';
  }
  const [year, month, day] = String(isoDate).split('-').map(Number);
  let months = (now.getFullYear() - year) * 12 + (now.getMonth() - (month - 1));
  if (now.getDate() < day) {
    months -= 1;
  }
  if (months < 0) {
    return 'Starts soon';
  }
  if (months === 0) {
    return 'Joined this month';
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years) {
    parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  }
  if (rest) {
    parts.push(`${rest} ${rest === 1 ? 'mo' : 'mos'}`);
  }
  return parts.join(' ');
}

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

// ISO local date-time ("2025-06-01T09:30:00") -> "1 Jun 2025, 9:30 am"
export function formatDateTime(isoDateTime) {
  if (!isoDateTime) {
    return '—';
  }
  const date = new Date(isoDateTime);
  return Number.isNaN(date.getTime()) ? String(isoDateTime) : dateTimeFormatter.format(date);
}
