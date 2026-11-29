import { apiRequest } from "./client";
import type { ClosedPeriod, WorkSchedule } from "../types";

export const getWorkSchedule = () => apiRequest<WorkSchedule[]>("/schedule");
export const getClosedPeriods = () => apiRequest<ClosedPeriod[]>("/schedule/closed-periods");
export const saveWorkSchedule = (items: unknown[]) =>
  apiRequest<unknown[]>("/schedule", { method: "PUT", body: JSON.stringify(items) });
export const addClosedPeriod = (period: unknown) =>
  apiRequest<ClosedPeriod>("/schedule/closed-periods", { method: "POST", body: JSON.stringify(period) });
export const removeClosedPeriod = (id: number) =>
  apiRequest<void>(`/schedule/closed-periods/${id}`, { method: "DELETE" });
