-- Takhti: accounts, boards and who belongs to them.
-- Board content (notes, photos, slides, token, TVs) lives in each board's Durable Object.
-- Additive only: never edit an applied migration, add a new file instead.

CREATE TABLE IF NOT EXISTS users (
  id            text PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  name          text NOT NULL,
  pass_hash     text NOT NULL,
  recovery_hash text NOT NULL,
  lang          text NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'hi', 'gu')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  seen_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS boards (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('home', 'shop')),
  lang       text NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'hi', 'gu')),
  tz         text NOT NULL DEFAULT 'Asia/Kolkata',
  upi_id     text,
  upi_name   text,
  owner_id   text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS boards_owner_idx ON boards (owner_id);

CREATE TABLE IF NOT EXISTS members (
  board_id  text NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  user_id   text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      text NOT NULL CHECK (role IN ('owner', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board_id, user_id)
);
CREATE INDEX IF NOT EXISTS members_user_idx ON members (user_id, joined_at, board_id);

CREATE TABLE IF NOT EXISTS invites (
  id         text PRIMARY KEY,
  code_hash  text NOT NULL UNIQUE,
  board_id   text NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  created_by text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  uses       integer NOT NULL DEFAULT 0,
  max_uses   integer NOT NULL DEFAULT 10,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS invites_board_idx ON invites (board_id, created_at);

-- Fixed-window counters for sign-in, pairing, demo and AI limits. Buckets hold hashed IPs, never raw ones.
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket       text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  hits         integer NOT NULL
);

-- AI questions per board per day (India time), for the daily cap.
CREATE TABLE IF NOT EXISTS ai_usage (
  board_id text NOT NULL,
  day      date NOT NULL,
  asks     integer NOT NULL DEFAULT 0,
  PRIMARY KEY (board_id, day)
);
