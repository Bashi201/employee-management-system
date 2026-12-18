import { getInitials } from '../utils/format.js';

/**
 * Placeholder profile picture: initials in the brand palette (one style everywhere).
 * Decorative because the person's name is always shown next to it.
 */
export default function EmployeeAvatar({ name, size = 'md', className = '' }) {
  return (
    <span className={`avatar avatar-${size} ${className}`.trim()} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
