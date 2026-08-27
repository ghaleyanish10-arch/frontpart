-- Only create NEW tables that don't exist yet
-- All columns were already added in previous migration attempts

CREATE TABLE IF NOT EXISTS team_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  role ENUM('member','substitute','analyst') NOT NULL DEFAULT 'member',
  game_id VARCHAR(100) DEFAULT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_user (team_id, user_id),
  KEY idx_tm_team (team_id),
  KEY idx_tm_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invitations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  team_id INT UNSIGNED NOT NULL,
  inviter_id INT UNSIGNED NOT NULL,
  invitee_id INT UNSIGNED DEFAULT NULL,
  invitee_email VARCHAR(255) DEFAULT NULL,
  status ENUM('pending','accepted','declined','expired') NOT NULL DEFAULT 'pending',
  message VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_game_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  platform ENUM('steam','riot','epic','xbox','psn','discord','battlenet') NOT NULL,
  platform_id VARCHAR(200) NOT NULL,
  display_name VARCHAR(200) DEFAULT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verified_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_platform (user_id, platform)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS disputes (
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
  resolved_at DATETIME DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dispute_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  dispute_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  message TEXT NOT NULL,
  attachment VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS match_screenshots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  match_id INT UNSIGNED NOT NULL,
  uploaded_by INT UNSIGNED NOT NULL,
  team_id INT UNSIGNED DEFAULT NULL,
  file_path VARCHAR(500) NOT NULL,
  caption VARCHAR(300) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bans (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_type ENUM('user','team') NOT NULL,
  target_id INT UNSIGNED NOT NULL,
  issued_by INT UNSIGNED NOT NULL,
  reason TEXT NOT NULL,
  duration_days INT UNSIGNED DEFAULT NULL,
  permanent TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_configs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id INT UNSIGNED NOT NULL,
  config_key VARCHAR(100) NOT NULL,
  config_value JSON NOT NULL,
  description VARCHAR(500) DEFAULT NULL,
  updated_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_gc_game_key (game_id, config_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_newsletter_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sponsors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  logo_url VARCHAR(500) DEFAULT NULL,
  website_url VARCHAR(500) DEFAULT NULL,
  tier ENUM('title','major','minor','partner') NOT NULL DEFAULT 'partner',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) DEFAULT NULL,
  entity_id INT UNSIGNED DEFAULT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  metadata JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ae_type (event_type),
  KEY idx_ae_date (created_at)
) ENGINE=InnoDB;

-- Seed data
INSERT IGNORE INTO games (name, slug) VALUES
  ('Valorant','valorant'),
  ('Counter-Strike 2','cs2'),
  ('League of Legends','lol'),
  ('Dota 2','dota2'),
  ('Rocket League','rocket-league'),
  ('Super Smash Bros','smash');
