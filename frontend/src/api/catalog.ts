import { apiRequest } from "./client";
import type { Master, Service } from "../types";

export const getServices = () => apiRequest<Service[]>("/catalog/services");
export const getMasters = () => apiRequest<Master[]>("/catalog/masters");
export const getAdminServices = () => apiRequest<Service[]>("/services");
export const getAdminMasters = () => apiRequest<Master[]>("/masters");
export const createService = (payload: { name: string; price: number; duration_minutes: number }) =>
  apiRequest<Service>("/services", { method: "POST", body: JSON.stringify(payload) });
export const updateService = (id: number, payload: unknown) =>
  apiRequest<Service>(`/services/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteService = (id: number) =>
  apiRequest<void>(`/services/${id}`, { method: "DELETE" });
export const createMaster = (payload: { name: string }) =>
  apiRequest<Master>("/masters", { method: "POST", body: JSON.stringify(payload) });
export const updateMaster = (id: number, payload: unknown) =>
  apiRequest<Master>(`/masters/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteMaster = (id: number) =>
  apiRequest<void>(`/masters/${id}`, { method: "DELETE" });
