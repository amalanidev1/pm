import type { BoardData } from "@/lib/kanban";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

type ErrorResponse = { detail?: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const body = (await response.json()) as T & ErrorResponse;
  if (!response.ok) {
    throw new ApiError(
      body.detail ?? `Request failed (${response.status})`,
      response.status
    );
  }
  return body;
}

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export const getCurrentUser = () =>
  request<{ username: string }>("/api/auth/me");

export const signIn = (username: string, password: string) =>
  request<{ username: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const signOut = () =>
  request<{ status: string }>("/api/auth/logout", { method: "POST" });

export const getBoard = () => request<BoardData>("/api/board");

export const saveBoard = (board: BoardData) =>
  request<BoardData>("/api/board", {
    method: "PUT",
    body: JSON.stringify(board),
  });

export const getChatHistory = () =>
  request<ChatMessage[]>("/api/chat/history");

export const sendChatMessage = (message: string) =>
  request<{ message: string; board: BoardData | null }>("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
  });
