-- The daily cleanup deletes AI counts older than 40 days, so the app role needs DELETE on ai_usage.
-- Without it the cleanup failed every time, and expired sessions and old rate-limit rows were never removed.
GRANT DELETE ON ai_usage TO takhti_app;

-- Indexes for the cleanup deletes and for removing a user's invites when the account is deleted.
CREATE INDEX IF NOT EXISTS rate_limits_window_idx ON rate_limits (window_start);
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON ai_usage (day);
CREATE INDEX IF NOT EXISTS invites_created_by_idx ON invites (created_by);
