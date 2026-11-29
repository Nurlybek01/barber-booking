import { apiRequest } from "./client";
import type { Booking } from "../types";

export const getBookings = () => apiRequest<Booking[]>("/bookings");
export const createBooking = (booking: unknown) =>
  apiRequest<Booking>("/bookings", { method: "POST", body: JSON.stringify(booking) });
export const getSlots = (masterId: number, serviceId: number, date: string) =>
  apiRequest<{ slots: string[] }>(`/bookings/slots?master_id=${masterId}&service_id=${serviceId}&target_date=${date}`);
export const lookupBooking = (code: string, phone: string) =>
  apiRequest<{
    id: number;
    code: string;
    client_name: string;
    phone: string;
    master_name: string;
    service_name: string;
    starts_at: string;
    ends_at: string;
    status: string;
  }>("/bookings/lookup", {
    method: "POST",
    body: JSON.stringify({ code, phone }),
  });
export const getStaffBookings = (date?: string) =>
  apiRequest<unknown[]>(`/bookings${date ? `?target_date=${date}` : ""}`);
export const createStaffBooking = (booking: unknown) =>
  apiRequest<unknown>("/bookings/staff", { method: "POST", body: JSON.stringify(booking) });
export const cancelClientBooking = (code: string, phone: string) =>
  apiRequest<unknown>(`/bookings/${encodeURIComponent(code)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
export const updateStaffBooking = (id: number, payload: unknown) =>
  apiRequest<unknown>(`/bookings/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const cancelStaffBooking = (id: number) =>
  apiRequest<unknown>(`/bookings/${id}`, { method: "DELETE" });
