/*
  # Student Performance Prediction System Schema

  1. New Tables
    - `students`
      - `id` (uuid, primary key) - Unique identifier for each student
      - `user_id` (uuid, foreign key) - References auth.users
      - `name` (text) - Student name
      - `register_number` (text, unique) - Student registration number
      - `attendance` (numeric) - Attendance percentage (0-100)
      - `internal_marks` (numeric) - Internal exam marks
      - `external_marks` (numeric) - External exam marks
      - `total_marks` (numeric) - Total marks (internal + external)
      - `semester` (integer) - Current semester
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

    - `predictions`
      - `id` (uuid, primary key) - Unique identifier for each prediction
      - `user_id` (uuid, foreign key) - References auth.users
      - `student_name` (text) - Name of student for prediction
      - `register_number` (text) - Student registration number
      - `attendance` (numeric) - Attendance percentage used for prediction
      - `internal_marks` (numeric) - Internal marks used for prediction
      - `external_marks` (numeric) - External marks used for prediction
      - `total_marks` (numeric) - Total marks used for prediction
      - `semester` (integer) - Semester for prediction
      - `prediction_result` (text) - Result: 'Pass' or 'Fail'
      - `confidence_score` (numeric) - Confidence of prediction (0-1)
      - `created_at` (timestamptz) - Prediction timestamp

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

-- Create students table
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  register_number text UNIQUE NOT NULL,
  attendance numeric NOT NULL CHECK (attendance >= 0 AND attendance <= 100),
  internal_marks numeric NOT NULL CHECK (internal_marks >= 0),
  external_marks numeric NOT NULL CHECK (external_marks >= 0),
  total_marks numeric GENERATED ALWAYS AS (internal_marks + external_marks) STORED,
  semester integer NOT NULL CHECK (semester > 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create predictions table
CREATE TABLE IF NOT EXISTS predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  student_name text NOT NULL,
  register_number text,
  attendance numeric NOT NULL CHECK (attendance >= 0 AND attendance <= 100),
  internal_marks numeric NOT NULL CHECK (internal_marks >= 0),
  external_marks numeric NOT NULL CHECK (external_marks >= 0),
  total_marks numeric NOT NULL,
  semester integer NOT NULL CHECK (semester > 0),
  prediction_result text NOT NULL CHECK (prediction_result IN ('Pass', 'Fail')),
  confidence_score numeric CHECK (confidence_score >= 0 AND confidence_score <= 1),
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for students table
CREATE POLICY "Users can view their own students"
  ON students FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own students"
  ON students FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own students"
  ON students FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own students"
  ON students FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for predictions table
CREATE POLICY "Users can view their own predictions"
  ON predictions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own predictions"
  ON predictions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS students_user_id_idx ON students(user_id);
CREATE INDEX IF NOT EXISTS students_register_number_idx ON students(register_number);
CREATE INDEX IF NOT EXISTS predictions_user_id_idx ON predictions(user_id);
CREATE INDEX IF NOT EXISTS predictions_created_at_idx ON predictions(created_at DESC);