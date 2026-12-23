-- The Worker connects as takhti_app, a login role made with plain SQL (not the Neon console),
-- so it is not a member of neon_superuser: no CREATE, no BYPASSRLS, no access to other schemas.
-- The role itself is created once with a generated password that lives only in the secrets file
-- and the Worker's DATABASE_URL secret. This file only grants what the app needs.

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO takhti_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON users, sessions, boards, members, invites TO takhti_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON rate_limits TO takhti_app;
GRANT SELECT, INSERT, UPDATE ON ai_usage TO takhti_app;
