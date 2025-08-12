-- Sound Training Database Schema for Supabase

-- 1. Training examples table
CREATE TABLE training_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  audio_features JSONB NOT NULL,
  user_notes TEXT,
  audio_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified BOOLEAN DEFAULT FALSE,
  user_id UUID,
  INDEX(category),
  INDEX(label),
  INDEX(created_at)
);

-- 2. Sound predictions table (for tracking AI performance)
CREATE TABLE sound_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audio_features JSONB NOT NULL,
  predicted_label TEXT NOT NULL,
  confidence DECIMAL(5,4) NOT NULL,
  similar_examples TEXT[],
  correct_label TEXT,
  user_feedback TEXT CHECK (user_feedback IN ('correct', 'incorrect', 'partial')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  INDEX(predicted_label),
  INDEX(created_at),
  INDEX(confidence)
);

-- 3. Categories table (for organizing sound types)
CREATE TABLE sound_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_category UUID REFERENCES sound_categories(id),
  example_sounds TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. User feedback table (for improving AI)
CREATE TABLE user_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prediction_id UUID REFERENCES sound_predictions(id),
  example_id UUID REFERENCES training_examples(id),
  feedback_type TEXT NOT NULL,
  feedback_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO sound_categories (name, description, example_sounds) VALUES 
('exhaust', 'Vehicle exhaust sounds', ARRAY['car exhaust', 'motorcycle exhaust', 'truck exhaust', 'sports car exhaust']),
('engine', 'Engine sounds', ARRAY['idle engine', 'revving engine', 'diesel engine', 'electric motor']),
('mechanical', 'Mechanical sounds', ARRAY['machinery', 'tools', 'industrial equipment']),
('nature', 'Natural sounds', ARRAY['birds', 'water', 'wind', 'rain']),
('music', 'Musical sounds', ARRAY['instruments', 'vocals', 'electronic music']),
('speech', 'Human speech', ARRAY['conversation', 'announcement', 'singing']),
('traffic', 'Traffic sounds', ARRAY['cars passing', 'horns', 'brakes', 'highway noise']),
('emergency', 'Emergency sounds', ARRAY['sirens', 'alarms', 'warnings']);

-- Row Level Security (RLS) policies
ALTER TABLE training_examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE sound_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_feedback ENABLE ROW LEVEL SECURITY;

-- Allow public read access to training examples (for learning)
CREATE POLICY "Public read access" ON training_examples FOR SELECT USING (true);

-- Allow authenticated users to insert their own training examples
CREATE POLICY "Users can insert examples" ON training_examples FOR INSERT 
WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Allow public read access to predictions
CREATE POLICY "Public read predictions" ON sound_predictions FOR SELECT USING (true);

-- Allow public insert for predictions
CREATE POLICY "Public insert predictions" ON sound_predictions FOR INSERT USING (true);

-- Allow public access to categories
ALTER TABLE sound_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read categories" ON sound_categories FOR SELECT USING (true);
