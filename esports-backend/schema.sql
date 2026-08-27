-- ============================================================
-- ArenaX Esports Platform — Full Database Schema
-- ============================================================

-- -----------------------------------------------------------
-- CORE TABLES
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(30)  NOT NULL,
  email           VARCHAR(255) NOT NULL,
  password        VARCHAR(255) NOT NULL,
  role            ENUM('player','captain','admin') NOT NULL DEFAULT 'player',
  avatar          VARCHAR(500) DEFAULT NULL,
  bio             TEXT         DEFAULT NULL,
  country         VARCHAR(2)   DEFAULT NULL,
  is_banned       TINYINT(1)   NOT NULL DEFAULT 0,
  banned_reason   VARCHAR(500) DEFAULT NULL,
  banned_until    DATETIME     DEFAULT NULL,
  last_login_at   DATETIME     DEFAULT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY      uq_users_username (username),
  UNIQUE KEY      uq_users_email    (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS games (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name                VARCHAR(100) NOT NULL,
  slug                VARCHAR(100) NOT NULL,
  icon                VARCHAR(500) DEFAULT NULL,
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  default_roster_size INT UNSIGNED NOT NULL DEFAULT 5,
  game_type           ENUM('team','1v1','ffa') NOT NULL DEFAULT 'team',
  region_servers      JSON         DEFAULT NULL,
  created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY          uq_games_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teams (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  slug          VARCHAR(100) NOT NULL,
  game_id       INT UNSIGNED NOT NULL,
  captain_id    INT UNSIGNED DEFAULT NULL,
  country       VARCHAR(2)   DEFAULT NULL,
  founded_year  YEAR         DEFAULT NULL,
  description   TEXT         DEFAULT NULL,
  logo          VARCHAR(500) DEFAULT NULL,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  is_frozen     TINYINT(1)   NOT NULL DEFAULT 0,
  frozen_reason VARCHAR(500) DEFAULT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY    uq_teams_slug (slug),
  KEY           idx_teams_game    (game_id),
  KEY           idx_teams_captain (captain_id),
  CONSTRAINT    fk_teams_game    FOREIGN KEY (game_id)    REFERENCES games(id)    ON DELETE CASCADE,
  CONSTRAINT    fk_teams_captain FOREIGN KEY (captain_id) REFERENCES users(id)    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tournaments (
  id                    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title                 VARCHAR(200) NOT NULL,
  slug                  VARCHAR(200) NOT NULL,
  game_id               INT UNSIGNED NOT NULL,
  description           TEXT         DEFAULT NULL,
  format                ENUM('single_elim','double_elim','round_robin','swiss') NOT NULL DEFAULT 'single_elim',
  prize_pool            DECIMAL(12,2) DEFAULT 0.00,
  max_teams             INT UNSIGNED DEFAULT 16,
  min_teams             INT UNSIGNED DEFAULT 4,
  start_date            DATE         DEFAULT NULL,
  end_date              DATE         DEFAULT NULL,
  registration_deadline DATETIME     DEFAULT NULL,
  status                ENUM('upcoming','ongoing','completed','archived') NOT NULL DEFAULT 'upcoming',
  registration_open     TINYINT(1)   NOT NULL DEFAULT 1,
  map_pool              JSON         DEFAULT NULL,
  rules                 TEXT         DEFAULT NULL,
  created_by            INT UNSIGNED DEFAULT NULL,
  created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY            uq_tournaments_slug (slug),
  KEY                   idx_tournaments_game   (game_id),
  KEY                   idx_tournaments_status (status),
  CONSTRAINT            fk_tournaments_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS matches (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tournament_id    INT UNSIGNED DEFAULT NULL,
  game_id          INT UNSIGNED NOT NULL,
  team1_id         INT UNSIGNED DEFAULT NULL,
  team2_id         INT UNSIGNED DEFAULT NULL,
  team1_name       VARCHAR(100) DEFAULT NULL,
  team2_name       VARCHAR(100) DEFAULT NULL,
  team1_score      INT          DEFAULT 0,
  team2_score      INT          DEFAULT 0,
  best_of          INT UNSIGNED DEFAULT 3,
  round            VARCHAR(50)  DEFAULT NULL,
  bracket_position VARCHAR(50)  DEFAULT NULL,
  status           ENUM('scheduled','live','completed','disputed','cancelled') NOT NULL DEFAULT 'scheduled',
  winner_id        INT UNSIGNED DEFAULT NULL,
  stream_url       VARCHAR(500) DEFAULT NULL,
  submitted_by     INT UNSIGNED DEFAULT NULL,
  submitted_at     DATETIME     DEFAULT NULL,
  match_date       DATETIME     DEFAULT NULL,
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY              idx_matches_tournament (tournament_id),
  KEY              idx_matches_game       (game_id),
  KEY              idx_matches_status     (status),
  CONSTRAINT       fk_matches_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE SET NULL,
  CONSTRAINT       fk_matches_game       FOREIGN KEY (game_id)       REFERENCES games(id)       ON DELETE CASCADE,
  CONSTRAINT       fk_matches_team1      FOREIGN KEY (team1_id)      REFERENCES teams(id)        ON DELETE SET NULL,
  CONSTRAINT       fk_matches_team2      FOREIGN KEY (team2_id)      REFERENCES teams(id)        ON DELETE SET NULL,
  CONSTRAINT       fk_matches_winner     FOREIGN KEY (winner_id)     REFERENCES teams(id)        ON DELETE SET NULL,
  CONSTRAINT       fk_matches_submitter  FOREIGN KEY (submitted_by)  REFERENCES users(id)        ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- TEAM MEMBERSHIP & INVITATIONS
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS team_members (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id     INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  role        ENUM('member','substitute','analyst') NOT NULL DEFAULT 'member',
  game_id     VARCHAR(100) DEFAULT NULL,
  joined_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY  uq_team_user (team_id, user_id),
  KEY         idx_tm_team  (team_id),
  KEY         idx_tm_user  (user_id),
  CONSTRAINT  fk_tm_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT  fk_tm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invitations (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id       INT UNSIGNED NOT NULL,
  inviter_id    INT UNSIGNED NOT NULL,
  invitee_id    INT UNSIGNED DEFAULT NULL,
  invitee_email VARCHAR(255) DEFAULT NULL,
  status        ENUM('pending','accepted','declined','expired') NOT NULL DEFAULT 'pending',
  message       VARCHAR(500) DEFAULT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at    DATETIME     DEFAULT NULL,
  KEY           idx_inv_team    (team_id),
  KEY           idx_inv_inviter (inviter_id),
  KEY           idx_inv_invitee (invitee_id),
  CONSTRAINT    fk_inv_team    FOREIGN KEY (team_id)    REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT    fk_inv_inviter FOREIGN KEY (inviter_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT    fk_inv_invitee FOREIGN KEY (invitee_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- GAME ACCOUNT LINKING
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS user_game_accounts (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  platform      ENUM('steam','riot','epic','xbox','psn','discord','battlenet') NOT NULL,
  platform_id   VARCHAR(200) NOT NULL,
  display_name  VARCHAR(200) DEFAULT NULL,
  is_verified   TINYINT(1)   NOT NULL DEFAULT 0,
  verified_at   DATETIME     DEFAULT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY    uq_user_platform (user_id, platform),
  KEY           idx_uga_user (user_id),
  CONSTRAINT    fk_uga_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- REGISTRATIONS (existing + additions)
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS registrations (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tournament_id   INT UNSIGNED NOT NULL,
  user_id         INT UNSIGNED DEFAULT NULL,
  team_id         INT UNSIGNED DEFAULT NULL,
  player_name     VARCHAR(100) DEFAULT NULL,
  player_email    VARCHAR(255) DEFAULT NULL,
  player_discord  VARCHAR(100) DEFAULT NULL,
  status          ENUM('pending','approved','rejected','waitlisted') NOT NULL DEFAULT 'pending',
  registered_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY             idx_reg_tournament (tournament_id),
  KEY             idx_reg_user       (user_id),
  CONSTRAINT      fk_reg_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
  CONSTRAINT      fk_reg_user       FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- RANKINGS
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS rankings (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id       INT UNSIGNED NOT NULL,
  game_id       INT UNSIGNED NOT NULL,
  wins          INT UNSIGNED DEFAULT 0,
  losses        INT UNSIGNED DEFAULT 0,
  draws         INT UNSIGNED DEFAULT 0,
  points        INT UNSIGNED DEFAULT 0,
  rank_position INT UNSIGNED DEFAULT 0,
  UNIQUE KEY    uq_rankings_team_game (team_id, game_id),
  KEY           idx_rankings_game (game_id),
  CONSTRAINT    fk_rankings_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT    fk_rankings_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- DISPUTES & RESOLUTION
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS disputes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id        INT UNSIGNED NOT NULL,
  reporter_id     INT UNSIGNED NOT NULL,
  reporter_team   INT UNSIGNED DEFAULT NULL,
  reason          ENUM('score_error','rule_violation','cheating','technical','other') NOT NULL DEFAULT 'other',
  description     TEXT         NOT NULL,
  status          ENUM('open','under_review','resolved','dismissed','rematch') NOT NULL DEFAULT 'open',
  resolution      TEXT         DEFAULT NULL,
  resolved_by     INT UNSIGNED DEFAULT NULL,
  force_winner_id INT UNSIGNED DEFAULT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at     DATETIME     DEFAULT NULL,
  KEY             idx_disp_match   (match_id),
  KEY             idx_disp_reporter (reporter_id),
  KEY             idx_disp_status  (status),
  CONSTRAINT      fk_disp_match   FOREIGN KEY (match_id)        REFERENCES matches(id)   ON DELETE CASCADE,
  CONSTRAINT      fk_disp_reporter FOREIGN KEY (reporter_id)    REFERENCES users(id)     ON DELETE CASCADE,
  CONSTRAINT      fk_disp_team    FOREIGN KEY (reporter_team)   REFERENCES teams(id)     ON DELETE SET NULL,
  CONSTRAINT      fk_disp_resolved FOREIGN KEY (resolved_by)    REFERENCES users(id)     ON DELETE SET NULL,
  CONSTRAINT      fk_disp_force   FOREIGN KEY (force_winner_id) REFERENCES teams(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dispute_messages (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  dispute_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  message     TEXT         NOT NULL,
  attachment  VARCHAR(500) DEFAULT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY         idx_dm_dispute (dispute_id),
  CONSTRAINT  fk_dm_dispute FOREIGN KEY (dispute_id) REFERENCES disputes(id) ON DELETE CASCADE,
  CONSTRAINT  fk_dm_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS match_screenshots (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id    INT UNSIGNED NOT NULL,
  uploaded_by INT UNSIGNED NOT NULL,
  team_id     INT UNSIGNED DEFAULT NULL,
  file_path   VARCHAR(500) NOT NULL,
  caption     VARCHAR(300) DEFAULT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY         idx_ms_match (match_id),
  CONSTRAINT  fk_ms_match    FOREIGN KEY (match_id)    REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT  fk_ms_uploader FOREIGN KEY (uploaded_by)  REFERENCES users(id)  ON DELETE CASCADE,
  CONSTRAINT  fk_ms_team     FOREIGN KEY (team_id)     REFERENCES teams(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- BANS & MODERATION
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS bans (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_type   ENUM('user','team') NOT NULL,
  target_id     INT UNSIGNED NOT NULL,
  issued_by     INT UNSIGNED NOT NULL,
  reason        TEXT         NOT NULL,
  duration_days INT UNSIGNED DEFAULT NULL,
  permanent     TINYINT(1)   NOT NULL DEFAULT 0,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at    DATETIME     DEFAULT NULL,
  KEY           idx_bans_target (target_type, target_id),
  KEY           idx_bans_active (is_active),
  CONSTRAINT    fk_bans_issuer FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- GAME CONFIGURATION (admin-managed)
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS game_configs (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         INT UNSIGNED NOT NULL,
  config_key      VARCHAR(100) NOT NULL,
  config_value    JSON         NOT NULL,
  description     VARCHAR(500) DEFAULT NULL,
  updated_by      INT UNSIGNED DEFAULT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY      uq_gc_game_key (game_id, config_key),
  CONSTRAINT      fk_gc_game    FOREIGN KEY (game_id)   REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT      fk_gc_updater FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- NEWSLETTERS
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email       VARCHAR(255) NOT NULL,
  user_id     INT UNSIGNED DEFAULT NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY  uq_newsletter_email (email),
  CONSTRAINT  fk_ns_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- SPONSORS / BRANDS
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS sponsors (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  logo_url    VARCHAR(500) DEFAULT NULL,
  website_url VARCHAR(500) DEFAULT NULL,
  tier        ENUM('title','major','minor','partner') NOT NULL DEFAULT 'partner',
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order  INT UNSIGNED DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- ANALYTICS / METRICS
-- -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics_events (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_type  VARCHAR(50)  NOT NULL,
  entity_type VARCHAR(50)  DEFAULT NULL,
  entity_id   INT UNSIGNED DEFAULT NULL,
  user_id     INT UNSIGNED DEFAULT NULL,
  metadata    JSON         DEFAULT NULL,
  ip_address  VARCHAR(45)  DEFAULT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY         idx_ae_type   (event_type),
  KEY         idx_ae_entity (entity_type, entity_id),
  KEY         idx_ae_date   (created_at)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- SEED DATA
-- -----------------------------------------------------------

INSERT INTO games (name, slug, default_roster_size, game_type) VALUES
  ('Valorant',    'valorant',    5, 'team'),
  ('Counter-Strike 2', 'cs2',  5, 'team'),
  ('League of Legends', 'lol',  5, 'team'),
  ('Dota 2',      'dota2',       5, 'team'),
  ('Rocket League', 'rocket-league', 3, 'team'),
  ('Super Smash Bros', 'smash', 1, '1v1')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO sponsors (name, tier, sort_order) VALUES
  ('Monster Energy', 'title', 1),
  ('Red Bull', 'major', 2),
  ('HyperX', 'minor', 3)
ON DUPLICATE KEY UPDATE name = VALUES(name);
