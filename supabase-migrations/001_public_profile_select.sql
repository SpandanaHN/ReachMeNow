-- Migration: allow anonymous read of published profiles
--
-- Up to now profiles had only owner-scoped RLS (auth.uid() = id), which
-- meant visitors hitting /:username got back nothing — the public
-- profile page was effectively broken.
--
-- This migration adds a SELECT policy scoped to:
--   - onboarding_completed = TRUE (don't leak half-built profiles)
--   - username IS NOT NULL     (can't read profiles that never picked a handle)
--
-- Safe to run multiple times — the DROP IF EXISTS guards re-application.
--
-- Run in Supabase Studio → SQL Editor → New query.

DROP POLICY IF EXISTS "Anyone can view published profiles" ON profiles;
CREATE POLICY "Anyone can view published profiles"
  ON profiles FOR SELECT
  TO anon, authenticated
  USING (onboarding_completed = TRUE AND username IS NOT NULL);
