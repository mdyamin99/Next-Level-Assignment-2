import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type { IUser } from "./auth.interface";
import AppError from "../../utils/AppError";
import jwt from "jsonwebtoken";
import config from "../../config/env";

const registerUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new AppError(400, "Validation failure");
  }

  if (
    role !== undefined &&
    role !== null &&
    role !== "attendee" &&
    role !== "organizer"
  ) {
    throw new AppError(400, "Validation failure");
  }

  const user = await pool.query(
    `
    SELECT * FROM users
      WHERE email=$1
  `,
    [email],
  );

  if (user.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
    INSERT INTO users(name,email,password,role)
        VALUES($1,$2,$3,COALESCE($4, 'attendee'))
            RETURNING id, name, email, role, created_at, updated_at
  `,
    [name, email, hashPassword, role],
  );

  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  const { email, password } = payload;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password.trim()
  ) {
    throw new AppError(400, "Validation failure");
  }

  const user = await pool.query(
    `
    SELECT id, name, email, role, password FROM users WHERE email = $1
  `,
    [email],
  );

  if (user.rows.length === 0) {
    throw new AppError(401, "Invalid email or password");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  });

  delete user.rows[0].password;
  return { token: accessToken, user: user.rows[0] };
};

export const authService = {
  registerUserIntoDB,
  loginUserIntoDB,
};
