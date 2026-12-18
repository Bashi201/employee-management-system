import { CalendarDays, Clock } from 'lucide-react';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/**
 * Current date and time in a pill. Not a live region, so screen readers are not interrupted
 * every minute; they read it when they reach it.
 */
export default function LiveClock({ now }) {
  return (
    <time className="live-clock" dateTime={now.toISOString()}>
      <span className="live-clock-part live-clock-date">
        <CalendarDays aria-hidden="true" size={15} />
        {dateFormatter.format(now)}
      </span>
      <span className="live-clock-sep" aria-hidden="true" />
      <span className="live-clock-part live-clock-time">
        <Clock aria-hidden="true" size={15} />
        {timeFormatter.format(now)}
      </span>
    </time>
  );
}
