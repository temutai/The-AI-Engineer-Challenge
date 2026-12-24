/**
 * Tiny typed client for the FastAPI backend.
 *
 * Base URL resolution:
 * - On Vercel, the frontend and the FastAPI backend live in the same project,
 *   so we call the same domain with a relative `/api/...` path (no env var).
 * - Locally, set `NEXT_PUBLIC_API_URL=http://localhost:8000` so the browser
 *   reaches the uvicorn server instead of the Next.js dev server.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** Send the conversation history and get back the coach's next reply. */
export async function sendChatMessage(
  messages: ChatMessage[]
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    // FastAPI returns errors as `{ "detail": "..." }` — surface that text.
    let detail = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data && typeof data.detail === "string") {
        detail = data.detail;
      }
    } catch {
      // Ignore JSON parse failures and fall back to the generic message.
    }
    throw new Error(detail);
  }

  const data = await response.json();
  return typeof data.reply === "string" ? data.reply : "";
}

/** Check whether the backend health endpoint is reachable. */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      cache: "no-store",
    });
    if (!response.ok) return false;
    const data = await response.json();
    return data?.status === "ok";
  } catch {
    return false;
  }
}
