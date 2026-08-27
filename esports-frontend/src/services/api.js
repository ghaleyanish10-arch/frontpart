// src/services/api.js
// Connects Apex Arena React → PHP Backend (REST API)

const API_BASE = "http://192.168.1.103/esports-backend/api";

async function request(endpoint, options = {}) {
    const token = localStorage.getItem("token");
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/${endpoint}`, { ...options, headers });

    const raw = await res.text();

    let data;
    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        console.error(`Non-JSON response from ${endpoint}:`, raw);
        throw new Error(
            "The server returned an invalid response. Check the PHP error log for " +
            endpoint.split("?")[0]
        );
    }

    if (!res.ok) throw new Error(data.message || "Request failed");
    return data;
}

/* --- PUBLIC DATA --- */
export const getGames = () => request("games");
export const getTeams = (region = "") => request(`teams${region ? `?region=${region}` : ""}`);
export const getTournaments = (status = "") => request(`tournaments${status ? `?status=${status}` : ""}`);
export const getFeaturedTournaments = () => request("tournaments/featured");
export const getMatches = (status = "") => request(`matches${status ? `?status=${status}` : ""}`);
export const getLiveMatches = () => request("matches/live");
export const getRankings = (gameId = "") => request(`rankings${gameId ? `?game_id=${gameId}` : ""}`);

/* --- AUTH --- */
export const login = (email, password) => request("auth/login", {
    method: "POST", body: JSON.stringify({ email, password })
});
export const registerUser = (username, email, password, region = "global") => request("auth/register", {
    method: "POST", body: JSON.stringify({ username, email, password, region })
});
export const getMe = () => request("auth/me");

/* --- PROFILE --- */
export const getProfile = () => request("profile");
export const updateProfile = (data) => request("profile", {
    method: "PUT", body: JSON.stringify(data)
});
export const getGameAccounts = () => request("profile/game-accounts");
export const addGameAccount = (account) => request("profile/game-accounts", {
    method: "POST", body: JSON.stringify(account)
});
export const removeGameAccount = (id) => request(`profile/game-accounts?id=${id}`, {
    method: "DELETE"
});

/* --- TEAMS --- */
export const createTeam = (data) => request("teams", {
    method: "POST", body: JSON.stringify(data)
});
export const getTeam = (id) => request(`teams/${id}`);
export const inviteToTeam = (teamId, username) => request(`teams/${teamId}/invite`, {
    method: "POST", body: JSON.stringify({ username })
});
export const acceptInvite = (inviteId) => request(`teams/invitations/${inviteId}/accept`, {
    method: "POST"
});

/* --- REGISTRATION --- */
export const registerForTournament = (tournamentId, playerData) => request(`tournaments/${tournamentId}/register`, {
    method: "POST",
    body: JSON.stringify({
        team_id: playerData.teamId || null
    })
});

/* --- NEWSLETTER --- */
export const subscribeNewsletter = (email) => request("newsletter/subscribe", {
    method: "POST", body: JSON.stringify({ email })
});

/* --- DISPUTES (player) --- */
export const fileDispute = (matchId, teamId, reason) => request("disputes", {
    method: "POST", body: JSON.stringify({ match_id: matchId, team_id: teamId, reason })
});
export const getMyDisputes = () => request("disputes/my");