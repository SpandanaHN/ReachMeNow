-- Migration 002: lock down the chatbot's own tables + close GDPR delete gap
--
-- Background:
--   The four tables below (conversation_messages, lead_qualifications,
--   user_qualification_settings, prospect_searches) are auto-created by
--   SQLAlchemy when the chatbot first boots. Until now they had NO RLS,
--   which meant any client holding the public anon key could read every
--   visitor's chat transcript, every operator's qualification rules,
--   and every lead pipeline straight out of PostgREST.
--
--   The chatbot backend talks to Postgres via the DATABASE_URL (postgres
--   role), so it BYPASSES RLS and keeps working. Only PostgREST callers
--   are affected by these policies, which is exactly the audience we
--   want to block from these tables.
--
-- Also adds:
--   - DELETE policies on profiles + onboarding_progress for GDPR-style
--     right-to-be-forgotten (audit finding M3).
--   - REVOKE ALL on the four chatbot tables so PostgREST can't even
--     introspect them (audit finding H4).
--
-- Safe to re-run: every statement is IF NOT EXISTS / DROP IF EXISTS.
-- Run in Supabase Studio → SQL Editor → New query.

BEGIN;

-- ── conversation_messages ────────────────────────────────────────────
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Operators read own conversations" ON conversation_messages;
CREATE POLICY "Operators read own conversations"
  ON conversation_messages FOR SELECT
  TO authenticated
  USING (user_id::text = auth.uid()::text);

-- INSERT/UPDATE/DELETE intentionally have NO policy, because writes
-- come exclusively from the chatbot backend via the postgres role,
-- which bypasses RLS. No client should ever write here directly.

REVOKE ALL ON conversation_messages FROM anon, authenticated;
GRANT SELECT ON conversation_messages TO authenticated;


-- ── lead_qualifications ──────────────────────────────────────────────
ALTER TABLE lead_qualifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Operators read own leads" ON lead_qualifications;
CREATE POLICY "Operators read own leads"
  ON lead_qualifications FOR SELECT
  TO authenticated
  USING (profile_owner_id::text = auth.uid()::text);

REVOKE ALL ON lead_qualifications FROM anon, authenticated;
GRANT SELECT ON lead_qualifications TO authenticated;


-- ── user_qualification_settings ──────────────────────────────────────
ALTER TABLE user_qualification_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Operators read own qualification settings" ON user_qualification_settings;
CREATE POLICY "Operators read own qualification settings"
  ON user_qualification_settings FOR SELECT
  TO authenticated
  USING (user_id::text = auth.uid()::text);

REVOKE ALL ON user_qualification_settings FROM anon, authenticated;
GRANT SELECT ON user_qualification_settings TO authenticated;


-- ── prospect_searches ────────────────────────────────────────────────
ALTER TABLE prospect_searches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Operators read own prospect searches" ON prospect_searches;
CREATE POLICY "Operators read own prospect searches"
  ON prospect_searches FOR SELECT
  TO authenticated
  USING (user_id::text = auth.uid()::text);

REVOKE ALL ON prospect_searches FROM anon, authenticated;
GRANT SELECT ON prospect_searches TO authenticated;


-- ── M3: GDPR delete policies on profiles + onboarding_progress ───────
DROP POLICY IF EXISTS "Users can delete own profile" ON profiles;
CREATE POLICY "Users can delete own profile"
  ON profiles FOR DELETE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can delete own onboarding progress" ON onboarding_progress;
CREATE POLICY "Users can delete own onboarding progress"
  ON onboarding_progress FOR DELETE
  USING (auth.uid() = user_id);


COMMIT;

-- ── Verification ─────────────────────────────────────────────────────
-- After running this, try the following from a terminal with ONLY the
-- public anon key (the one in frontend/.env). All four should return
-- empty arrays or 401, NOT real data:
--
--   curl -H "apikey: <ANON>" -H "Authorization: Bearer <ANON>" \
--        "<SUPABASE_URL>/rest/v1/conversation_messages?select=*&limit=1"
--   (... and the same for the other three tables)
--
-- The chatbot backend should keep working unchanged because it uses
-- DATABASE_URL (postgres role), which bypasses RLS.
