import axios from "axios";

export const TOKEN_KEY = "devvault_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_WP_BASE_URL ?? "http://localhost:8000/wp-json",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Le chiamate di login/registrazione falliscono con 403/401 per credenziali errate: non devono causare redirect.
const isCredentialCall = (url = "") =>
  /\/jwt-auth\/v1\/token$/.test(url) || /\/auth\/register$/.test(url);

api.interceptors.response.use(
  (r) => r,
  (error) => {
    const status = error.response?.status;
    const code = String(error.response?.data?.code ?? "");
    const jwtError = status === 403 && code.includes("jwt_auth");
    if ((status === 401 || jwtError) && !isCredentialCall(error.config?.url)) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== "/login")
        window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, "").trim();

export const errorMessage = (
  e: unknown,
  fallback = "Si è verificato un errore",
): string => {
  if (!axios.isAxiosError(e)) return fallback;
  const code = String(e.response?.data?.code ?? "");
  if (/incorrect_password|invalid_username|invalid_email/.test(code))
    return "Credenziali non valide";
  const msg = e.response?.data?.message;
  return typeof msg === "string" && msg ? stripHtml(msg) : fallback;
};

export interface User {
  id: number;
  username: string;
  email: string;
  display_name: string;
}

export interface Snippet {
  id: number;
  title: string;
  description: string | null;
  code: string;
  language: string;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  tags: string[];
}

export interface SnippetInput {
  title: string;
  description: string;
  code: string;
  language: string;
  tags: string[];
  is_favorite: boolean;
}

export interface TagCount {
  name: string;
  count: number;
}

export interface Filters {
  q: string;
  tag: string;
  language: string;
  favorite: boolean;
}

export const filterParams = (f: Filters) => ({
  ...(f.q && { q: f.q }),
  ...(f.tag && { tag: f.tag }),
  ...(f.language && { language: f.language }),
  ...(f.favorite && { favorite: "true" }),
});

/** Supporta sia `{ data: { token } }` sia `{ token }` (dipende dalla versione/configurazione di jwt-auth). */
export async function requestToken(
  username: string,
  password: string,
): Promise<string> {
  const res = await api.post("/jwt-auth/v1/token", { username, password });
  const token = res.data?.data?.token ?? res.data?.token;
  if (!token) throw new Error("Token JWT non presente nella risposta");
  return token;
}

export async function downloadExport(
  format: "json" | "csv" | "xlsx" | "pdf",
  f: Filters,
) {
  const res = await api.get("/devvault/v1/snippets/export", {
    params: { format, ...filterParams(f) },
    responseType: "blob",
  });
  const match = /filename="?([^";]+)"?/.exec(
    res.headers["content-disposition"] ?? "",
  );
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = match?.[1] ?? `devvault-snippets.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
