import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

const bookEventTicketsInDB = async (
  payload: { event_id: number; tickets_booked: number },
  userId: number,
) => {
  if (!payload) {
    throw new AppError(400, "Validation failure");
  }

  const { event_id, tickets_booked } = payload;

  if (
    typeof event_id !== "number" ||
    !Number.isInteger(event_id) ||
    event_id < 1 ||
    event_id > 2147483647 ||
    typeof tickets_booked !== "number" ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked < 1
  ) {
    throw new AppError(400, "Validation failure");
  }

  const event = await pool.query(
    `
        SELECT * FROM events
            WHERE id = $1
    `,
    [event_id],
  );

  if (event.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  if (event.rows[0].organizer_id === userId) {
    throw new AppError(403, "Organizer booking own event");
  }

  if (new Date(event.rows[0].date).getTime() <= Date.now()) {
    throw new AppError(400, "Event already passed");
  }

  if (event.rows[0].available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient seats");
  }

  const total_price = Number(event.rows[0].price) * tickets_booked;

  const seats = await pool.query(
    `
        UPDATE events
           SET available_seats = available_seats - $1, updated_at = NOW()
             WHERE id = $2 AND available_seats >= $1
    `,
    [tickets_booked, event_id],
  );

  if (seats.rowCount === 0) {
    throw new AppError(400, "Insufficient seats");
  }

  const result = await pool.query(
    `
        INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
            VALUES ($1, $2, $3, $4, 'confirmed')
                RETURNING *
    `,
    [event_id, userId, tickets_booked, total_price],
  );

  return result.rows[0];
};

const getUserBookingsInDB = async (userId: number) => {
  const result = await pool.query(
    `
        SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
               e.id AS event_id, e.title, e.date, e.location
        FROM bookings b
        INNER JOIN events e ON b.event_id = e.id
            WHERE b.attendee_id = $1
        ORDER BY b.id DESC
    `,
    [userId],
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingInDB = async (id: string, userId: number) => {
  const bookingId = Number(id);

  if (!Number.isInteger(bookingId) || bookingId < 1 || bookingId > 2147483647) {
    throw new AppError(400, "Invalid id");
  }

  const booking = await pool.query(
    `
        SELECT * FROM bookings
            WHERE id = $1
    `,
    [bookingId],
  );

  if (booking.rows.length === 0) {
    throw new AppError(404, "Booking not found");
  }

  if(booking.rows[0].attendee_id !== userId) {
    throw new AppError(403, "Booking belongs to another user");
  }

  if(booking.rows[0].status === "cancelled") {
    throw new AppError(409, "Already cancelled");
  }

  const event = await pool.query(
    `
        SELECT date FROM events
            WHERE id = $1
    `,
    [booking.rows[0].event_id],
  );

  if (new Date(event.rows[0].date).getTime() <= Date.now()) {
    throw new AppError(400, "Event already passed");
  }

  await pool.query(
    `
        UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
                WHERE id = $2
    `,
    [booking.rows[0].tickets_booked, booking.rows[0].event_id],
  );

  const result = await pool.query(
    `
        UPDATE bookings
            SET status = 'cancelled', updated_at = NOW()
                WHERE id = $1
                    RETURNING *
    `,
    [bookingId],
  );

  return result.rows[0];
};

export const bookingService = {
  bookEventTicketsInDB,
  getUserBookingsInDB,
  cancelBookingInDB,
};
