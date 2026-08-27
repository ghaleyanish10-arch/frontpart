const BASE = import.meta.env.VITE_API_BASE || "/api";

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${endpoint}`, { ...options, headers });

  const text = await res.text();

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw {
      status: res.status,
      error: `Server returned non-JSON (${res.status}): ${text.substring(0, 200)}`,
    };
  }

  if (!res.ok) throw { status: res.status, ...json };
  return json;
}

export const api = {
  get: (ep) => request(ep),
  post: (ep, body) => request(ep, { method: "POST", body: JSON.stringify(body) }),
  put: (ep, body) => request(ep, { method: "PUT", body: JSON.stringify(body) }),
  delete: (ep) => request(ep, { method: "DELETE" }),
};

export const tournamentsApi = {
  list: (params = "") => api.get(`/tournaments.php${params ? "?" + params : ""}`),
  get: (id) => api.get(`/tournaments.php?id=${id}`),
};

export const matchesApi = {
  list: (params = "") => api.get(`/matches.php${params ? "?" + params : ""}`),
};

export const gamesApi = {
  list: () => api.get("/games.php"),
};

export const rankingsApi = {
  list: (gameId) => api.get(`/rankings.php${gameId ? "?game_id=" + gameId : ""}`),
};

export const teamsApi = {
  list: (gameId) => api.get(`/teams.php${gameId ? "?game_id=" + gameId : ""}`),
};

export const authApi = {
  login: (email, password) => api.post("/auth.php?action=login", { email, password }),
  register: (username, email, password) =>
    api.post("/auth.php?action=register", { username, email, password }),
  me: () => api.get("/auth.php?action=me"),
};

export const registrationApi = {
  list: (tournamentId) => api.get(`/register.php?tournament=${tournamentId}`),
  create: (data) => api.post("/register.php", data),
  updateStatus: (id, status) => api.put(`/register.php?id=${id}`, { status }),
};

export const profileApi = {
  get: () => api.get("/profile.php"),
  update: (data) => api.put("/profile.php", data),
};

export const adminAnalyticsApi = {
  get: () => api.get("/admin/analytics.php"),
};

export const adminUsersApi = {
  list: (params) => api.get("/admin/users.php?" + params),
  update: (data) => api.put("/admin/users.php", data),
};

export const adminDisputesApi = {
  list: (params) => api.get("/admin/disputes.php?" + params),
  resolve: (data) => api.put("/admin/disputes.php", data),
};

export const adminGameConfigApi = {
  list: (params) => api.get("/admin/game-config.php?" + params),
  save: (data) => api.post("/admin/game-config.php", data),
  remove: (id) => api.delete("/admin/game-config.php?id=" + id),
};

export const adminTournamentsApi = {
  list: (params) => api.get("/admin/tournaments-admin.php?" + params),
  create: (data) => api.post("/admin/tournaments-admin.php", data),
  update: (data) => api.put("/admin/tournaments-admin.php", data),
  remove: (id) => api.delete("/admin/tournaments-admin.php?id=" + id),
};

export const adminBansApi = {
  list: (params) => api.get("/admin/bans.php?" + params),
  create: (data) => api.post("/admin/bans.php", data),
  remove: (id) => api.delete("/admin/bans.php?id=" + id),
};

export const disputesApi = {
  list: () => api.get("/disputes.php"),
  submit: (data) => api.post("/disputes.php", data),
};

export const gameAccountsApi = {
  list: () => api.get("/user-game-accounts.php"),
  add: (data) => api.post("/user-game-accounts.php", data),
  remove: (id) => api.delete("/user-game-accounts.php?id=" + id),
};

export const newsletterApi = {
  subscribe: (data) => api.post("/newsletters.php", data),
  list: () => api.get("/newsletters.php"),
};
