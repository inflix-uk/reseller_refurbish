/**
 * Seller portal API client. Talks to Refurbish_Backend's /seller/* routes with
 * the seller's own token (never an admin or customer token).
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || API_URL).replace(/\/+$/, "");
export const STOREFRONT_URL = (process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000").replace(/\/+$/, "");

const TOKEN_KEY = "rm_seller_token";

export type Seller = {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  phone: string;
  address: { street: string; city: string; region: string; zip: string; country: string };
  status: "pending" | "approved" | "suspended" | "rejected";
  bank: { accountName: string; sortCode: string; accountNumber: string };
  commissionRate: number;
  fixedFee: number;
  createdAt: string;
};

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Fired when the token is rejected so the session can send the seller to /login. */
export const SESSION_ENDED = "rm-seller-session-ended";

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (auth && (res.status === 401 || res.status === 403)) {
      setToken(null);
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
    throw new ApiError((data && data.message) || "Something went wrong. Please try again.", res.status);
  }
  return data as T;
}

export const media = (path?: string) => {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  return `${MEDIA_URL}/${path.replace(/^\/+/, "")}`;
};
