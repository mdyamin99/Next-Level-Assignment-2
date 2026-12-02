import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IEventPayload } from "./event.interface";

const createEventIntoDB = async (
  payload: IEventPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof date !== "string" ||
    !date.trim() ||
    typeof location !== "string" ||
    !location.trim()
  ) {
    throw new AppError(400, "Validation failure");
  }

  if (Number.isNaN(Date.parse(date))) {
    throw new AppError(400, "Validation failure");
  }

  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0
  ) {
    throw new AppError(400, "Validation failure");
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError(400, "Validation failure");
  }

  const result = await pool.query(
    `
    INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1,$2,$3,$4,$5,$6,$6,$7,$8)
            RETURNING *
  `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result;
};

const getAllEventFromDB = async (search?: string) => {
  if (!search) {
    const result = pool.query(`
        SELECT * FROM events
            ORDER BY created_at DESC
    `);

    return result;
  }

  const result = pool.query(
    `
        SELECT * FROM events
            WHERE (title ILIKE $1 OR description ILIKE $1)
              ORDER BY created_at DESC
    `,
    [`%${search}%`],
  );

  return result;
};

const getSingleEventFromDB = async (id: string) => {
  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > 2147483647) {
    throw new AppError(400, "Invalid id");
  }

  const result = await pool.query(
    `
        SELECT e.id, e.title, e.description, e.category, e.date, e.location,
               e.total_seats, e.available_seats, e.price, e.organizer_id,
               e.created_at, e.updated_at,
               u.id AS organizer_user_id,
               u.name AS organizer_name,
               u.email AS organizer_email
        FROM events e
        INNER JOIN users u ON u.id = e.organizer_id
            WHERE e.id = $1
    `,
    [eventId],
  );

  if (result.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  const row = result.rows[0];

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_user_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const updateEventInDB = async (
  id: string,
  payload: Partial<IEventPayload>,
  userId: number,
) => {
  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > 2147483647) {
    throw new AppError(400, "Validation failure");
  }

  const event = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [eventId],
  );

  if (event.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  if (event.rows[0].organizer_id !== userId) {
    throw new AppError(403, "Not the owner");
  }

  if (!payload) {
    throw new AppError(400, "Validation failure");
  }

  const { title, description, category, date, location, total_seats, price } =
    payload;

  let availableSeats: number | null = null;

  if (total_seats !== undefined) {
    const soldResult = await pool.query(
      `
    SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
        FROM bookings
            WHERE event_id = $1 AND status = 'confirmed'
      `,
      [eventId],
    );

    availableSeats = (total_seats as number) - soldResult.rows[0].sold;

    if (availableSeats < 0) {
      throw new AppError(400, "Validation failure");
    }
  }

  const result = await pool.query(
    `UPDATE events
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           category = COALESCE($3, category),
           date = COALESCE($4, date),
           location = COALESCE($5, location),
           total_seats = COALESCE($6, total_seats),
           available_seats = COALESCE($7, available_seats),
           price = COALESCE($8, price),
           updated_at = NOW()
     WHERE id = $9
        RETURNING *
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      availableSeats,
      price ?? null,
      eventId,
    ],
  );

  return result.rows[0];
};

const deleteEventInDB = async (id: string, userId: number) => {
  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > 2147483647) {
    throw new AppError(400, "Validation failure");
  }

  const event = await pool.query(`
    SELECT * FROM events
      WHERE id = $1
  `, [eventId])

  if (event.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  if (event.rows[0].organizer_id !== userId) {
    throw new AppError(403, "Not the owner");
  }

  const booking = await pool.query(
    `
    SELECT * FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
  `,
    [eventId],
  );

  if (booking.rows.length !== 0) {
    throw new AppError(400, "Event has confirmed bookings");
  }

  const result = await pool.query(
    `
    DELETE FROM events 
      WHERE id = $1
  `,
    [eventId],
  );

  return result;
};

export const eventService = {
  createEventIntoDB,
  getAllEventFromDB,
  getSingleEventFromDB,
  updateEventInDB,
  deleteEventInDB,
};
