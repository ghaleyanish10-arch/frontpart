-- ============================================================
-- ArenaX Migration — MySQL 5.7 / MariaDB compatible
-- Run in phpMyAdmin SQL tab or MySQL CLI
-- If a statement fails, it will be ignored and continue
-- ============================================================

-- USERS
ALTER TABLE users ADD COLUMN bio TEXT DEFAULT NULL AFTER avatar;
ALTER TABLE users ADD COLUMN country VARCHAR(2) DEFAULT NULL AFTER bio;
ALTER TABLE users ADD COLUMN is_banned TINYINT(1) NOT NULL DEFAULT 0 AFTER country;
ALTER TABLE users ADD COLUMN banned_reason VARCHAR(500) DEFAULT NULL AFTER is_banned;
ALTER TABLE users ADD COLUMN banned_until DATETIME DEFAULT NULL AFTER banned_reason;
ALTER TABLE users ADD COLUMN last_login_at DATETIME DEFAULT NULL AFTER banned_until;
ALTER TABLE users ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;
ALTER TABLE users MODIFY COLUMN role ENUM('player','captain','admin') NOT NULL DEFAULT 'player';

-- GAMES
ALTER TABLE games ADD COLUMN default_roster_size INT UNSIGNED NOT NULL DEFAULT 5 AFTER is_active;
ALTER TABLE games ADD COLUMN game_type ENUM('team','1v1','ffa') NOT NULL DEFAULT 'team' AFTER default_roster_size;
ALTER TABLE games ADD COLUMN region_servers JSON DEFAULT NULL AFTER game_type;
ALTER TABLE games ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER region_servers;

-- TEAMS
ALTER TABLE teams ADD COLUMN captain_id INT UNSIGNED DEFAULT NULL AFTER game_id;
ALTER TABLE teams ADD COLUMN is_frozen TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active;
ALTER TABLE teams ADD COLUMN frozen_reason VARCHAR(500) DEFAULT NULL AFTER is_frozen;
ALTER TABLE teams ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER frozen_reason;
ALTER TABLE teams ADD KEY idx_teams_captain (captain_id);
ALTER TABLE teams ADD CONSTRAINT fk_teams_captain FOREIGN KEY (captain_id) REFERENCES users(id) ON DELETE SET NULL;

-- TOURNAMENTS
ALTER TABLE tournaments ADD COLUMN format ENUM('single_elim','double_elim','round_robin','swiss') NOT NULL DEFAULT 'single_elim' AFTER description;
ALTER TABLE tournaments ADD COLUMN min_teams INT UNSIGNED DEFAULT 4 AFTER max_teams;
ALTER TABLE tournaments ADD COLUMN registration_deadline DATETIME DEFAULT NULL AFTER end_date;
ALTER TABLE tournaments ADD COLUMN map_pool JSON DEFAULT NULL AFTER registration_open;
ALTER TABLE tournaments ADD COLUMN rules TEXT DEFAULT NULL AFTER map_pool;
ALTER TABLE tournaments ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;
ALTER TABLE tournaments MODIFY COLUMN status ENUM('upcoming','ongoing','completed','archived') NOT NULL DEFAULT 'upcoming';

-- MATCHES
ALTER TABLE matches ADD COLUMN round VARCHAR(50) DEFAULT NULL AFTER best_of;
ALTER TABLE matches ADD COLUMN bracket_position VARCHAR(50) DEFAULT NULL AFTER round;
ALTER TABLE matches ADD COLUMN winner_id INT UNSIGNED DEFAULT NULL AFTER status;
ALTER TABLE matches ADD COLUMN submitted_by INT UNSIGNED DEFAULT NULL AFTER stream_url;
ALTER TABLE matches ADD COLUMN submitted_at DATETIME DEFAULT NULL AFTER submitted_by;
ALTER TABLE matches ADD CONSTRAINT fk_matches_winner FOREIGN KEY (winner_id) REFERENCES teams(id) ON DELETE SET NULL;
ALTER TABLE matches ADD CONSTRAINT fk_matches_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL;

-- REGISTRATIONS
ALTER TABLE registrations MODIFY COLUMN status ENUM('pending','approved','rejected','waitlisted') NOT NULL DEFAULT 'pending';

-- NEW TABLES
CREATE TABLE team_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  role ENUM('member','substitute','analyst') NOT NULL DEFAULT 'member',
  game_id VARCHAR(100) DEFAULT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_user (team_id, user_id),
  KEY idx_tm_team (team_id),
  KEY idx_tm_user (user_id),
  CONSTRAINT fk_tm_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT fk_tm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE invitations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id INT UNSIGNED NOT NULL,
  inviter_id INT UNSIGNED NOT NULL,
  invitee_id INT UNSIGNED DEFAULT NULL,
  invitee_email VARCHAR(255) DEFAULT NULL,
  status ENUM('pending','accepted','declined','expired') NOT NULL DEFAULT 'pending',
  message VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME DEFAULT NULL,
  KEY idx_inv_team (team_id),
  KEY idx_inv_inviter (inviter_id),
  KEY idx_inv_invitee (invitee_id),
  CONSTRAINT fk_inv_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT fk_inv_inviter FOREIGN KEY (inviter_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_inv_invitee FOREIGN KEY (invitee_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE user_game_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  platform ENUM('steam','riot','epic','xbox','psn','discord','battlenet') NOT NULL,
  platform_id VARCHAR(200) NOT NULL,
  display_name VARCHAR(200) DEFAULT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verified_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_platform (user_id, platform),
  KEY idx_uga_user (user_id),
  CONSTRAINT fk_uga_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE disputes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id INT UNSIGNED NOT NULL,
  reporter_id INT UNSIGNED NOT NULL,
  reporter_team INT UNSIGNED DEFAULT NULL,
  reason ENUM('score_error','rule_violation','cheating','technical','other') NOT NULL DEFAULT 'other',
  description TEXT NOT NULL,
  status ENUM('open','under_review','resolved','dismissed','rematch') NOT NULL DEFAULT 'open',
  resolution TEXT DEFAULT NULL,
  resolved_by INT UNSIGNED DEFAULT NULL,
  force_winner_id INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME DEFAULT NULL,
  KEY idx_disp_match (match_id),
  KEY idx_disp_reporter (reporter_id),
  KEY idx_disp_status (status),
  CONSTRAINT fk_disp_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT fk_disp_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_disp_team FOREIGN KEY (reporter_team) REFERENCES teams(id) ON DELETE SET NULL,
  CONSTRAINT fk_disp_resolved FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_disp_force FOREIGN KEY (force_winner_id) REFERENCES teams(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE dispute_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  dispute_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  message TEXT NOT NULL,
  attachment VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_dm_dispute (dispute_id),
  CONSTRAINT fk_dm_dispute FOREIGN KEY (dispute_id) REFERENCES disputes(id) ON DELETE CASCADE,
  CONSTRAINT fk_dm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE match_screenshots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id INT UNSIGNED NOT NULL,
  uploaded_by INT UNSIGNED NOT NULL,
  team_id INT UNSIGNED DEFAULT NULL,
  file_path VARCHAR(500) NOT NULL,
  caption VARCHAR(300) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ms_match (match_id),
  CONSTRAINT fk_ms_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
  CONSTRAINT fk_ms_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ms_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE bans (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_type ENUM('user','team') NOT NULL,
  target_id INT UNSIGNED NOT NULL,
  issued_by INT UNSIGNED NOT NULL,
  reason TEXT NOT NULL,
  duration_days INT UNSIGNED DEFAULT NULL,
  permanent TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME DEFAULT NULL,
  KEY idx_bans_target (target_type, target_id),
  KEY idx_bans_active (is_active),
  CONSTRAINT fk_bans_issuer FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE game_configs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id INT UNSIGNED NOT NULL,
  config_key VARCHAR(100) NOT NULL,
  config_value JSON NOT NULL,
  description VARCHAR(500) DEFAULT NULL,
  updated_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_gc_game_key (game_id, config_key),
  CONSTRAINT fk_gc_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_gc_updater FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE newsletter_subscribers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_newsletter_email (email),
  CONSTRAINT fk_ns_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE sponsors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  logo_url VARCHAR(500) DEFAULT NULL,
  website_url VARCHAR(500) DEFAULT NULL,
  tier ENUM('title','major','minor','partner') NOT NULL DEFAULT 'partner',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE analytics_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) DEFAULT NULL,
  entity_id INT UNSIGNED DEFAULT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  metadata JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ae_type (event_type),
  KEY idx_ae_entity (entity_type, entity_id),
  KEY idx_ae_date (created_at)
) ENGINE=InnoDB;

-- Seed data
INSERT IGNORE INTO games (name, slug, default_roster_size, game_type) VALUES
  ('Valorant','valorant',5,'team'),
  ('Counter-Strike 2','cs2',5,'team'),
  ('League of Legends','lol',5,'team'),
  ('Dota 2','dota2',5,'team'),
  ('Rocket League','rocket-league',3,'team'),
  ('Super Smash Bros','smash',1,'1v1');

INSERT IGNORE INTO sponsors (name, tier, sort_order) VALUES
  ('Monster Energy','title',1),
  ('Red Bull','major',2),
  ('HyperX','minor',3);