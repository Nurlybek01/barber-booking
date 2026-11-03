import { apiRequest } from "./client";

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
}

export const login = (username: string, password: string) =>
  apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
