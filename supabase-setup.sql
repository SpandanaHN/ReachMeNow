-- Supabase Setup for ReachMeNow Onboarding
-- Run this in your Supabase SQL Editor

-- 1. Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  display_name TEXT,
  pronouns TEXT,
  one_liner TEXT,
  role TEXT,
  title TEXT,
  bio TEXT,
  avatar_url TEXT,
  social_links JSONB DEFAULT '{}',
  custom_links JSONB DEFAULT '[]',
  template TEXT DEFAULT 'minimal-classic',
  calendar_connected BOOLEAN DEFAULT FALSE,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

-- Profiles policies
CREATE POLICY "Users can view own profile" 
  ON profiles FOR SELECT 
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE 
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Public read: anyone (anon role) can SELECT a profile by username, but
-- ONLY once onboarding is complete. This is what makes /:username
-- publicly viewable for visitors to chat with the operator's AI.
-- Half-built profiles stay private until the operator publishes.
DROP POLICY IF EXISTS "Anyone can view published profiles" ON profiles;
CREATE POLICY "Anyone can view published profiles"
  ON profiles FOR SELECT
  TO anon, authenticated
  USING (onboarding_completed = TRUE AND username IS NOT NULL);

-- 2. Onboarding Progress table
CREATE TABLE IF NOT EXISTS onboarding_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  current_step INTEGER DEFAULT 1,
  completed BOOLEAN DEFAULT FALSE,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on onboarding_progress
ALTER TABLE onboarding_progress ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own onboarding progress" ON onboarding_progress;
DROP POLICY IF EXISTS "Users can update own onboarding progress" ON onboarding_progress;
DROP POLICY IF EXISTS "Users can insert own onboarding progress" ON onboarding_progress;

-- Onboarding progress policies
CREATE POLICY "Users can view own onboarding progress" 
  ON onboarding_progress FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own onboarding progress" 
  ON onboarding_progress FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own onboarding progress" 
  ON onboarding_progress FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- 3. Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  
  -- Create onboarding progress
  INSERT INTO public.onboarding_progress (user_id, current_step, completed, data)
  VALUES (NEW.id, 1, false, '{}')
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Indexes for performance
DROP INDEX IF EXISTS idx_profiles_username;
DROP INDEX IF EXISTS idx_onboarding_progress_user_id;
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_onboarding_progress_user_id ON onboarding_progress(user_id);

-- 5. Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_onboarding_progress_updated_at ON onboarding_progress;

-- Create triggers
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_onboarding_progress_updated_at
  BEFORE UPDATE ON onboarding_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. Storage bucket for avatars (run in Supabase Dashboard SQL Editor)
-- Note: Bucket policies need to be set in Supabase Dashboard Storage section
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
