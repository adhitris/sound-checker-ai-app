-- Create custom types
CREATE TYPE sound_category AS ENUM (
  'vehicle',
  'machinery', 
  'environment',
  'other'
);

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Training examples table
CREATE TABLE training_examples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  filename TEXT NOT NULL,
  label TEXT NOT NULL,
  category sound_category NOT NULL DEFAULT 'other',
  subcategory TEXT,
  audio_features JSONB NOT NULL,
  user_notes TEXT,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sound predictions table  
CREATE TABLE sound_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  audio_features JSONB NOT NULL,
  predicted_label TEXT NOT NULL,
  confidence DECIMAL(3,2) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  similar_examples UUID[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sound categories table
CREATE TABLE sound_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User feedback table for improving predictions
CREATE TABLE user_feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prediction_id UUID REFERENCES sound_predictions(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL,
  correct_label TEXT,
  user_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX idx_training_examples_label ON training_examples(label);
CREATE INDEX idx_training_examples_category ON training_examples(category);
CREATE INDEX idx_training_examples_created_at ON training_examples(created_at);
CREATE INDEX idx_sound_predictions_predicted_label ON sound_predictions(predicted_label);
CREATE INDEX idx_sound_predictions_created_at ON sound_predictions(created_at);
CREATE INDEX idx_user_feedback_prediction_id ON user_feedback(prediction_id);

-- Insert default categories
INSERT INTO sound_categories (name, description) VALUES
('vehicle', 'Cars, motorcycles, trucks, and other vehicles'),
('car', 'Car engines, exhausts, and sounds'),
('motorcycle', 'Motorcycle engines and exhaust sounds'),
('truck', 'Heavy vehicle sounds'),
('bus', 'Public transportation vehicle sounds'),
('exhaust', 'Vehicle exhaust system sounds'),
('machinery', 'Industrial equipment and machines'),
('engine', 'Various engine types'),
('motor', 'Electric and small motors'),
('generator', 'Power generation equipment'),
('compressor', 'Air compressors and similar equipment'),
('environment', 'Environmental and ambient sounds'),
('traffic', 'General traffic noise'),
('construction', 'Construction site sounds'),
('nature', 'Natural environmental sounds'),
('weather', 'Weather-related sounds'),
('other', 'Miscellaneous sounds'),
('music', 'Musical instruments and songs'),
('voice', 'Human voice and speech'),
('noise', 'General noise and unidentified sounds'),
('unknown', 'Unclassified sounds');

-- Row Level Security (RLS) policies
ALTER TABLE training_examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE sound_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sound_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_feedback ENABLE ROW LEVEL SECURITY;

-- Allow all operations for now (in production, you'd want user-specific policies)
CREATE POLICY "Allow all operations on training_examples" ON training_examples FOR ALL USING (true);
CREATE POLICY "Allow all operations on sound_predictions" ON sound_predictions FOR ALL USING (true);
CREATE POLICY "Allow all operations on sound_categories" ON sound_categories FOR ALL USING (true);
CREATE POLICY "Allow all operations on user_feedback" ON user_feedback FOR ALL USING (true);
