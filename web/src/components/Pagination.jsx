import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGE_SIZES } from '../utils/listQuery.js';

/**
 * "Showing 11–20 of 42" + rows-per-page + Previous/Next. Ends of the range use aria-disabled
 * (not disabled) so keyboard focus stays on the button instead of dropping to <body>.
 */
export default function Pagination({ from, to, total, currentPage, totalPages, size, onPageChange, onSizeChange }) {
  const atStart = currentPage <= 1;
  const atEnd = currentPage >= totalPages;

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination-summary">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </p>

      <div className="pagination-controls">
        <label className="pagination-size">
          <span>Rows per page</span>
          <select
            className="form-select form-select-sm"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
          >
            {PAGE_SIZES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <span className="pagination-page" aria-live="polite">
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          className="icon-btn"
          aria-label="Previous page"
          title="Previous page"
          aria-disabled={atStart}
          onClick={() => !atStart && onPageChange(currentPage - 1)}
        >
          <ChevronLeft aria-hidden="true" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Next page"
          title="Next page"
          aria-disabled={atEnd}
          onClick={() => !atEnd && onPageChange(currentPage + 1)}
        >
          <ChevronRight aria-hidden="true" size={16} />
        </button>
      </div>
    </nav>
  );
}
