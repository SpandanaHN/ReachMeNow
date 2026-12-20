-- Migration: add ideal_lead_description and operator_qa columns to
-- user_qualification_settings.
--
-- These were originally pushed via a lightweight startup hook in
-- database.py that ran ALTER TABLE on every boot. Startup-time DDL is a
-- foot-gun (race conditions on multi-worker boots, broken if the DB
-- user lacks ALTER permissions), so it's been removed. Run this once
-- against the chatbot's Postgres (Supabase pooler) instead.
--
-- Safe to re-run: every statement uses IF NOT EXISTS.

ALTER TABLE user_qualification_settings
  ADD COLUMN IF NOT EXISTS ideal_lead_description TEXT;

ALTER TABLE user_qualification_settings
  ADD COLUMN IF NOT EXISTS operator_qa TEXT;
