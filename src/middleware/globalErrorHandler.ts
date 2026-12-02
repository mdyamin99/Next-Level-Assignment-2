import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";
import sendResponse from "../utils/sendResponse";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  }

  sendResponse(res, {
    statusCode,
    success: false,
    message,
  });
};

export default globalErrorHandler;
