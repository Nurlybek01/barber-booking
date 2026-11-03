import { apiRequest } from "./client";
import type { Master, Service } from "../types";

export const getServices = () => apiRequest<Service[]>("/catalog/services");
export const getMasters = () => apiRequest<Master[]>("/catalog/masters");
