# Apex Arena

A production-ready esports tournament platform with Role-Based Access Control (RBAC),
ESL-inspired dark UI, a full admin control panel, and a PHP REST API backend.

## Architecture

```
apex-arena/
├── database/
│   └── schema.sql          # Full SQL schema (users, teams, brackets, disputes…)
├── api/                    # PHP REST API backend
│   ├── config.php          # DB connection, JWT auth, middlewares (requireRole)
│   ├── router.php          # REST route → handler mapping
│   └── handlers/           # Endpoint handlers (public + admin)
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx            # React DOM entry (wrapped in AuthProvider)
    ├── App.jsx             # View routing + RBAC route guards
    ├── context/
    │   └── AuthContext.jsx # Auth state, login/register/logout, hasRole()
    ├── hooks/
    │   └── useAdmin.js     # Admin API fetch + metrics hook
    ├── services/
    │   └── api.js          # REST client for the PHP backend
    ├── utils/
    │   └── constants.js    # Formats, roles, ban types, dispute actions
    ├── styles/
    │   └── global.css      # ESL-inspired dark theme + admin dashboard styles
    ├── data/               # Static seed data (offline fallback)
    └── components/
        ├── common/         # HudCard, Tag, LiveTicker, MerchFrame
        ├── layout/         # NavBar (with user menu), Footer
        ├── home/           # Home hero, featured tournaments, merch frame
        ├── tournaments/    # List, filters, team-based registration
        ├── live/           # Broadcast viewer
        ├── community/      # Sign-up + newsletter
        ├── player/         # ProfileView, TeamManagementView
        └── admin/          # Full admin control panel (7 modules)
```

## User Roles (RBAC)

| Role | Access |
|---|---|
| **Public / Spectator** | Browse tournaments/live matches, subscribe to newsletters |
| **Player** | Link game accounts, join/create teams, register for tournaments |
| **Team Captain** | Manage roster, send invitations |
| **Administrator** | Full admin panel: tournaments, users, teams, disputes, games, metrics |

## Admin Control Panel

The React admin dashboard (`components/admin/`) contains 7 modular panels:

1. **Dashboard** — live platform metrics (users, tournaments, matches, disputes)
2. **Tournament Engine** — create/schedule/modify tournaments, map veto pools,
   prize pools, formats (Single/Double Elim, Round Robin, Swiss), automated
   bracket seed generation
3. **User Moderation** — searchable registry, role changes, seasonal bans,
   account verification
4. **Team Moderation** — freeze team names violating guidelines
5. **Dispute Resolution Desk** — admin queue with "Force Win Team A/B" and
   "Order Rematch" overrides, lobby/screenshot evidence
6. **Game Config** — register games, roster limits (1v1–5v5), regional servers,
   match-tracking API endpoints
7. **Audit Log** — full trail of admin actions

## API

See `api/router.php` for the complete route table. Highlights:

- `POST /auth/login`, `POST /auth/register`, `GET /auth/me` — JWT auth
- `GET /tournaments`, `GET /matches/live`, `POST /tournaments/{id}/register`
- `POST /teams`, `POST /teams/{id}/invite`
- Admin (requires `admin`/`super_admin` token):
  - `GET /admin/metrics`
  - `GET | PUT | POST /admin/users[...]` — list, roles, ban/unban, verify
  - `GET | POST /admin/teams[...]` — list, freeze/unfreeze
  - `GET | POST | PUT | DELETE /admin/tournaments[...]` — CRUD + bracket generation
  - `GET | PUT | POST /admin/disputes[...]` — queue, assign, resolve
  - `GET | POST | PUT | DELETE /admin/games[...]`

## Setup

### Database

1. Create a MySQL database `apex_arena`
2. Import `database/schema.sql` (note: uses PostgreSQL syntax for enums/UUIDs —
   adapt the data types for MySQL, or run against Postgres)

### Backend

1. Copy `api/` into your web root and configure `config.php` (DB creds, JWT secret, backend IP)
2. Point the frontend `API_BASE` in `src/services/api.js` to your backend

### Frontend

```bash
npm install
npm run dev
```