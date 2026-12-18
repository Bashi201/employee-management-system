// URL-backed list state for the employee directory: parse, sort and page.

export const PAGE_SIZES = [10, 25, 50];
export const SORT_KEYS = ['name', 'department', 'hireDate', 'status'];

export const DEFAULT_QUERY = {
  q: '',
  dept: '',
  status: '',
  sort: 'hireDate',
  dir: 'desc',
  page: 1,
  size: PAGE_SIZES[0],
};

// Newest-first is the natural default for dates; A–Z for everything else
export function defaultDirFor(sortKey) {
  return sortKey === 'hireDate' ? 'desc' : 'asc';
}

// Read and validate list state from URLSearchParams (unknown values fall back to defaults)
export function parseListQuery(params) {
  const sort = SORT_KEYS.includes(params.get('sort')) ? params.get('sort') : DEFAULT_QUERY.sort;
  const dirParam = params.get('dir');
  const size = Number(params.get('size'));
  const page = Number.parseInt(params.get('page'), 10);
  const status = params.get('status');
  return {
    q: (params.get('q') || '').trim(),
    dept: /^\d+$/.test(params.get('dept') || '') ? params.get('dept') : '',
    status: status === 'ACTIVE' || status === 'INACTIVE' ? status : '',
    sort,
    dir: dirParam === 'asc' || dirParam === 'desc' ? dirParam : defaultDirFor(sort),
    page: Number.isFinite(page) && page > 0 ? page : 1,
    size: PAGE_SIZES.includes(size) ? size : DEFAULT_QUERY.size,
  };
}

// Apply changes to URLSearchParams, dropping values equal to their defaults to keep URLs short
export function applyListQuery(params, changes) {
  const next = new URLSearchParams(params);
  const merged = { ...parseListQuery(params), ...changes };
  for (const [key, value] of Object.entries(merged)) {
    const isDefault =
      key === 'dir' ? value === defaultDirFor(merged.sort) : String(value) === String(DEFAULT_QUERY[key]);
    if (value === '' || value === null || value === undefined || isDefault) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  }
  return next;
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

const COMPARATORS = {
  name: (a, b) => collator.compare(a.name, b.name),
  department: (a, b) => collator.compare(a.departmentName, b.departmentName) || collator.compare(a.name, b.name),
  // ISO dates compare as strings; same date -> most recently added record
  hireDate: (a, b) =>
    String(a.hireDate ?? '').localeCompare(String(b.hireDate ?? '')) || a.employeeId - b.employeeId,
  // Active before Inactive, then by name
  status: (a, b) => collator.compare(a.status, b.status) || collator.compare(a.name, b.name),
};

export function sortEmployees(employees, sort, dir) {
  const compare = COMPARATORS[sort] || COMPARATORS.hireDate;
  const sign = dir === 'desc' ? -1 : 1;
  return [...employees].sort((a, b) => sign * compare(a, b));
}

// Slice one page; clamps the page number when the list shrinks (e.g. after a delete)
export function paginate(items, page, size) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * size;
  return {
    pageItems: items.slice(start, start + size),
    currentPage,
    totalPages,
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + size, items.length),
  };
}
