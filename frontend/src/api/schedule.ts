import { apiRequest } from "./client";
import type { ClosedPeriod, WorkSchedule } from "../types";

export const getWorkSchedule = () => apiRequest<WorkSchedule[]>("/schedule");
export const getClosedPeriods = () => apiRequest<ClosedPeriod[]>("/schedule/closed-periods");
