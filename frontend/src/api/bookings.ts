import { apiRequest } from "./client";
import type { Booking } from "../types";

export const getBookings = () => apiRequest<Booking[]>("/bookings");
export const createBooking = (booking: Omit<Booking, "id">) =>
  apiRequest<Booking>("/bookings", { method: "POST", body: JSON.stringify(booking) });
