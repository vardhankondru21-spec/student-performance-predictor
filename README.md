/*
  # User Profiles and Enhanced Predictions

  1. New Tables
    - `user_profiles`
      - `id` (uuid, primary key) - Same as auth.users id
      - `user_id` (uuid, foreign key) - References auth.users
      - `full_name` (text) - User's full name
      - `avatar_url` (text) - URL to user's profile picture
      - `bio` (text) - User bio
      - `created_at` (timestamptz) - Profile creation date
      - `updated_at` (timestamptz) - Last update timestamp

  2. Modifications to predictions table
    - Add `updated_at` column for tracking updates

  3. Security
    - Enable RLS on user_profiles table
    - Add policies for users to manage their own profiles
*/

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name text,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add updated_at column to predictions if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'predictions' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE predictions ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles table
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS user_profiles_user_id_idx ON user_profiles(user_id);
