import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

export function useAdminApi() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchAdmin = useCallback(
    async (endpoint, options = {}) => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(
          `http://192.168.1.103/esports-backend/api/admin/${endpoint}`,
          {
            ...options,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              ...(options.headers || {}),
            },
          }
        );
        const raw = await res.text();
        const json = raw ? JSON.parse(raw) : {};
        if (!res.ok) throw new Error(json.message || "Request failed");
        setData(json);
        return json;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  return { data, loading, error, fetchAdmin, setData };
}

export function useMetrics() {
  const { data, loading, error, fetchAdmin } = useAdminApi();

  useEffect(() => {
    fetchAdmin("metrics").catch(() => {});
  }, [fetchAdmin]);

  return { metrics: data, loading, error, refresh: () => fetchAdmin("metrics") };
}
