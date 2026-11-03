import type { Booking } from "../types";

interface BookingsTableProps {
  bookings: Booking[];
}

export function BookingsTable({ bookings }: BookingsTableProps) {
  return (
    <div className="table-list">
      {bookings.map((booking) => (
        <article className="card" key={booking.id}>
          <b>{booking.service}</b>
          <p>{booking.date} · {booking.time} · {booking.master}</p>
        </article>
      ))}
    </div>
  );
}
