import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import NavBar from "./components/layout/NavBar.jsx";
import Footer from "./components/layout/Footer.jsx";
import HomeView from "./components/home/HomeView.jsx";
import TournamentsView from "./components/tournaments/TournamentsView.jsx";
import LiveView from "./components/live/LiveView.jsx";
import CommunityView from "./components/community/CommunityView.jsx";
import LoginView from "./components/auth/LoginView.jsx";
import ProfileView from "./components/player/ProfileView.jsx";
import TeamManagementView from "./components/player/TeamManagementView.jsx";
import AdminDashboard from "./components/admin/AdminDashboard.jsx";
import "./styles/global.css";

export default function ApexArena() {
  const [view, setView] = useState("home");
  const [pendingTournament, setPendingTournament] = useState(null);
  const [pendingMatch, setPendingMatch] = useState(null);
  const [registered, setRegistered] = useState(new Set());
  const { user, loading, hasRole } = useAuth();

  function nav(nextView) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openTournament(tournament) {
    setPendingTournament(tournament);
    setView("tournaments");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleRegister(id) {
    setRegistered((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="app">
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
          <div className="eyebrow" style={{ fontSize: 14 }}>Loading Apex Arena...</div>
        </div>
      </div>
    );
  }

  // RBAC: Admin route guard
  if (view === "admin" && !hasRole("admin", "super_admin")) {
    return (
      <div className="app">
        <NavBar view={view} nav={nav} />
        <div className="section" style={{ textAlign: "center", paddingTop: 120 }}>
          <h1 className="h2" style={{ marginBottom: 16 }}>Access Denied</h1>
          <p className="lede muted" style={{ margin: "0 auto" }}>You don't have permission to access the admin panel.</p>
          <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={() => nav("home")}>Return Home</button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="app">
      <NavBar view={view} nav={nav} />

      {view === "home" && <HomeView nav={nav} openTournament={openTournament} />}
      {view === "tournaments" && (
        <TournamentsView
          nav={nav}
          initialTournament={pendingTournament}
          registered={registered}
          toggleRegister={toggleRegister}
        />
      )}
      {view === "live" && <LiveView nav={nav} initialMatch={pendingMatch} />}
      {view === "community" && <CommunityView nav={nav} />}
      {view === "login" && <LoginView nav={nav} />}
      {view === "profile" && <ProfileView nav={nav} />}
      {view === "teams" && <TeamManagementView nav={nav} />}
      {view === "admin" && <AdminDashboard />}

      {view !== "admin" && <Footer />}
    </div>
  );
}
