import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env.local file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// For server-side operations that need elevated permissions (optional)
// Only create admin client if service role key is available
export const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY 
  ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

// Database table schemas
export interface TrainingExample {
  id: string;
  filename: string;
  label: string;
  category: string;
  subcategory?: string;
  audio_features: AudioFeatures;
  user_notes?: string;
  audio_url?: string;
  created_at: string;
  verified: boolean;
  user_id?: string;
}

export interface AudioFeatures {
  duration: number;
  peak_level: number;
  rms_level: number;
  frequency_spread: number;
  spectral_centroid: number;
  zero_crossing_rate: number;
  db_level: number;
  file_size: number;
  mfcc?: number[];
}

export interface SoundPrediction {
  id: string;
  audio_features: AudioFeatures;
  predicted_label: string;
  confidence: number;
  similar_examples: string[];
  correct_label?: string;
  user_feedback?: 'correct' | 'incorrect' | 'partial';
  created_at: string;
}
