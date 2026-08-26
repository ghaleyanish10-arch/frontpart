// src/services/api.js
// Connects Apex Arena React → PHP Backend

const API_BASE = "http://192.168.1.103/esports-backend/api";
// ^ Replace with your BACKEND laptop's IP

async function request(endpoint, options = {}) {
    const token = localStorage.getItem("token");
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/${endpoint}`, { ...options, headers });

    // Read as raw text first — a PHP notice/warning printed before the
    // JSON payload (the "<br /><b>...</b>" you saw) will break res.json(),
    // so we parse manually and surface a clean error instead of crashing.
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
export const getGames = () => request("games.php");
export const getTeams = (gid = "") => request(`teams.php${gid ? `?game_id=${gid}` : ""}`);
export const getTournaments = (status = "") => request(`tournaments.php${status ? `?status=${status}` : ""}`);
export const getMatches = (status = "") => request(`matches.php${status ? `?status=${status}` : ""}`);
export const getRankings = (gid = "") => request(`rankings.php${gid ? `?game_id=${gid}` : ""}`);

/* --- AUTH --- */
export const login = (email, password) => request("auth.php?action=login", {
    method: "POST", body: JSON.stringify({ email, password })
});
export const registerUser = (username, email, password) => request("auth.php?action=register", {
    method: "POST", body: JSON.stringify({ username, email, password })
});
export const getMe = () => request("auth.php?action=me");

/* --- PROFILE --- */
export const getProfile = () => request("profile.php");
export const updateProfile = (username, email) => request("profile.php", {
    method: "PUT", body: JSON.stringify({ username, email })
});

/* --- REGISTRATION --- */
export const registerForTournament = (tournamentId, playerData) => request("register.php", {
    method: "POST",
    body: JSON.stringify({
        tournament_id: tournamentId,
        player_name: playerData.name,
        player_email: playerData.email,
        player_discord: playerData.discord || "",
        team_id: playerData.teamId || null
    })
});