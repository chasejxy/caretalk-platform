
import type { Staff } from "../types/staff";

import type {
  LoginRequest,
  LoginResponse
} from "../types/auth";

import type {
  AssistantRequest,
  AssistantResponse
} from "../types/assistant";

export const API_URL = window.location.origin;

export async function loginStaff(
  credentials: LoginRequest
): Promise<LoginResponse> {
  const response = await fetch(
    `${API_URL}/api/auth/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(credentials)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message ?? "Login failed"
    );
  }

  return data;
}

export async function getStaff(
  token: string
): Promise<Staff[]> {
  const response = await fetch(
    `${API_URL}/api/staff`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch staff members");
  }

  return response.json();
}

export async function askAssistant(
  token: string,
  request: AssistantRequest
): Promise<AssistantResponse> {
  const response = await fetch(`${API_URL}/api/assistant`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Please sign in again.");
    }

    if (response.status === 429) {
      throw new Error(
        "Too many requests. Please try again later."
      );
    }

    throw new Error("The assistant is temporarily unavailable.");
  }

  return await response.json() as AssistantResponse;
}
