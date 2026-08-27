import { useState, useEffect } from "react";
import { AuthProvider } from "./context/AuthContext.jsx";
import ErrorBoundary from "./components/common/ErrorBoundary.jsx";
import NavBar from "./components/layout/NavBar.jsx";
import Footer from "./components/layout/Footer.jsx";
import HomeView from "./components/home/HomeView.jsx";
import TournamentsView from "./components/tournaments/TournamentsView.jsx";
import LiveView from "./components/live/LiveView.jsx";
import CommunityView from "./components/community/CommunityView.jsx";
import ProfileView from "./components/profile/ProfileView.jsx";
import AdminLayout from "./components/admin/AdminLayout.jsx";
import AdminDashboard from "./components/admin/AdminDashboard.jsx";
import TournamentEngine from "./components/admin/TournamentEngine.jsx";
import UserModeration from "./components/admin/UserModeration.jsx";
import DisputeDesk from "./components/admin/DisputeDesk.jsx";
import GameConfig from "./components/admin/GameConfig.jsx";
import BansPanel from "./components/admin/BansPanel.jsx";
import NewsletterPanel from "./components/admin/NewsletterPanel.jsx";
import "./styles/global.css";

const VALID_VIEWS = ["home", "tournaments", "live", "community", "profile", "admin"];

const ADMIN_PANELS = {
  dashboard: AdminDashboard,
  tournaments: TournamentEngine,
  users: UserModeration,
  disputes: DisputeDesk,
  games: GameConfig,
  bans: BansPanel,
  newsletters: NewsletterPanel,
};

function getInitialView() {
  const hash = window.location.hash.replace("#", "").split("/")[0];
  return VALID_VIEWS.includes(hash) ? hash : "home";
}

function getInitialAdminPanel() {
  const hash = window.location.hash.replace("#", "").split("/")[1];
  const valid = ["dashboard", "tournaments", "users", "disputes", "games", "bans", "newsletters"];
  return valid.includes(hash) ? hash : "dashboard";
}

function loadRegistered() {
  try {
    const raw = localStorage.getItem("arenax_registered");
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const [view, setView] = useState(getInitialView);
  const [adminPanel, setAdminPanel] = useState(getInitialAdminPanel);
  const [pendingTournament, setPendingTournament] = useState(null);
  const [pendingMatch, setPendingMatch] = useState(null);
  const [registered, setRegistered] = useState(loadRegistered);

  useEffect(() => {
    localStorage.setItem("arenax_registered", JSON.stringify([...registered]));
  }, [registered]);

  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash.replace("#", "").split("/")[0];
      const sub = window.location.hash.replace("#", "").split("/")[1];
      if (hash !== view) {
        setView(VALID_VIEWS.includes(hash) ? hash : "home");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (hash === "admin" && sub) {
        const valid = ["dashboard", "tournaments", "users", "disputes", "games", "bans", "newsletters"];
        if (valid.includes(sub)) setAdminPanel(sub);
      }
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [view]);

  function nav(nextView) {
    window.location.hash = nextView;
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navAdmin(panel) {
    setAdminPanel(panel);
    window.location.hash = `admin/${panel}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openTournament(tournament) {
    setPendingTournament(tournament);
    window.location.hash = "tournaments";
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

  const AdminPanelComponent = ADMIN_PANELS[adminPanel] || AdminDashboard;

  return (
    <ErrorBoundary>
      <AuthProvider>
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
          {view === "profile" && <ProfileView nav={nav} />}
          {view === "admin" && (
            <AdminLayout activePanel={adminPanel} setPanel={navAdmin}>
              <AdminPanelComponent />
            </AdminLayout>
          )}
          {!VALID_VIEWS.includes(view) && (
            <section className="section page-head-section">
              <h1 className="display-lg">404 — PAGE NOT FOUND</h1>
              <p className="lede muted">The page you're looking for doesn't exist.</p>
              <button className="btn btn-primary" onClick={() => nav("home")}>
                BACK TO HOME
              </button>
            </section>
          )}

          <Footer />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
