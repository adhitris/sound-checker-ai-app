import { supabase } from './supabase';
import { TrainingExample, AudioFeatures, SoundPrediction } from './supabase';
import { v4 as uuidv4 } from 'uuid';

export class EnhancedSoundTraining {
  
  // Extract detailed audio features for training
  async extractAudioFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): Promise<AudioFeatures> {
    // Check if we're in a browser environment
    const isBrowser = typeof window !== 'undefined';
    
    if (isBrowser) {
      try {
        // Use Web Audio API for advanced analysis (browser only)
        return await this.getBrowserFeatures(audioBuffer, dbLevel, fileSize);
      } catch (error) {
        console.error('Browser-based audio analysis failed:', error);
        return this.getServerSideFeatures(audioBuffer, dbLevel, fileSize);
      }
    } else {
      // Server-side fallback - use simpler analysis
      return this.getServerSideFeatures(audioBuffer, dbLevel, fileSize);
    }
  }
  
  private async getBrowserFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): Promise<AudioFeatures> {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const arrayBuffer = audioBuffer.slice(0);
    const audioBufferData = await audioContext.decodeAudioData(arrayBuffer);
    
    const channelData = audioBufferData.getChannelData(0);
    const duration = audioBufferData.duration;
    
    // Calculate basic features
    let peakLevel = 0;
    let rmsSum = 0;
    let zeroCrossings = 0;
    
    for (let i = 0; i < channelData.length; i++) {
      const sample = channelData[i];
      peakLevel = Math.max(peakLevel, Math.abs(sample));
      rmsSum += sample * sample;
      
      // Zero crossing rate
      if (i > 0 && Math.sign(channelData[i-1]) !== Math.sign(sample)) {
        zeroCrossings++;
      }
    }
    
    const rmsLevel = Math.sqrt(rmsSum / channelData.length);
    const zeroCrossingRate = zeroCrossings / channelData.length;
    
    // Estimate spectral features
    const spectralCentroid = this.estimateSpectralCentroid(zeroCrossingRate, rmsLevel, dbLevel);
    const frequencySpread = this.estimateFrequencySpread(peakLevel, rmsLevel);
    
    await audioContext.close();
    
    return {
      duration,
      peak_level: 20 * Math.log10(peakLevel + 0.001),
      rms_level: 20 * Math.log10(rmsLevel + 0.001),
      frequency_spread: frequencySpread,
      spectral_centroid: spectralCentroid,
      zero_crossing_rate: zeroCrossingRate,
      db_level: dbLevel,
      file_size: fileSize
    };
  }
  
  private getServerSideFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): AudioFeatures {
    // Server-side audio feature extraction using basic analysis
    console.log('Using server-side feature extraction');
    
    try {
      // Try to detect if it's a WAV file and extract basic info
      const isWAV = this.detectWAVFormat(audioBuffer);
      
      if (isWAV) {
        return this.extractWAVFeatures(audioBuffer, dbLevel, fileSize);
      } else {
        return this.getEstimatedFeatures(audioBuffer, dbLevel, fileSize);
      }
    } catch (error) {
      console.error('Server-side audio analysis failed:', error);
      return this.getBasicFeatures(audioBuffer, dbLevel, fileSize);
    }
  }
  
  private detectWAVFormat(audioBuffer: ArrayBuffer): boolean {
    if (audioBuffer.byteLength < 12) return false;
    
    const view = new DataView(audioBuffer);
    const riff = String.fromCharCode(
      view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3)
    );
    const wave = String.fromCharCode(
      view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11)
    );
    
    return riff === 'RIFF' && wave === 'WAVE';
  }
  
  private extractWAVFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): AudioFeatures {
    try {
      const view = new DataView(audioBuffer);
      
      // Parse WAV header
      let offset = 12;
      let sampleRate = 44100;
      let bitsPerSample = 16;
      let dataStart = 44;
      
      // Find format chunk
      while (offset < audioBuffer.byteLength - 8) {
        const chunkId = String.fromCharCode(
          view.getUint8(offset), view.getUint8(offset + 1),
          view.getUint8(offset + 2), view.getUint8(offset + 3)
        );
        const chunkSize = view.getUint32(offset + 4, true);
        
        if (chunkId === 'fmt ') {
          sampleRate = view.getUint32(offset + 12, true);
          bitsPerSample = view.getUint16(offset + 22, true);
        } else if (chunkId === 'data') {
          dataStart = offset + 8;
          break;
        }
        
        offset += 8 + chunkSize;
      }
      
      // Extract sample data for analysis (limit to first 10 seconds)
      const bytesPerSample = bitsPerSample / 8;
      const maxSamples = Math.min(sampleRate * 10, (audioBuffer.byteLength - dataStart) / bytesPerSample);
      const duration = maxSamples / sampleRate;
      
      let peakLevel = 0;
      let rmsSum = 0;
      let zeroCrossings = 0;
      let prevSample = 0;
      
      for (let i = 0; i < maxSamples; i++) {
        const sampleOffset = dataStart + i * bytesPerSample;
        if (sampleOffset + bytesPerSample > audioBuffer.byteLength) break;
        
        let sample = 0;
        if (bitsPerSample === 16) {
          sample = view.getInt16(sampleOffset, true) / 32768;
        } else if (bitsPerSample === 8) {
          sample = (view.getUint8(sampleOffset) - 128) / 128;
        }
        
        peakLevel = Math.max(peakLevel, Math.abs(sample));
        rmsSum += sample * sample;
        
        if (i > 0 && Math.sign(prevSample) !== Math.sign(sample)) {
          zeroCrossings++;
        }
        prevSample = sample;
      }
      
      const rmsLevel = Math.sqrt(rmsSum / maxSamples);
      const zeroCrossingRate = zeroCrossings / maxSamples;
      
      const spectralCentroid = this.estimateSpectralCentroid(zeroCrossingRate, rmsLevel, dbLevel);
      const frequencySpread = this.estimateFrequencySpread(peakLevel, rmsLevel);
      
      return {
        duration,
        peak_level: 20 * Math.log10(peakLevel + 0.001),
        rms_level: 20 * Math.log10(rmsLevel + 0.001),
        frequency_spread: frequencySpread,
        spectral_centroid: spectralCentroid,
        zero_crossing_rate: zeroCrossingRate,
        db_level: dbLevel,
        file_size: fileSize
      };
      
    } catch (error) {
      console.error('WAV parsing failed:', error);
      return this.getBasicFeatures(audioBuffer, dbLevel, fileSize);
    }
  }
  
  private estimateSpectralCentroid(zeroCrossingRate: number, rmsLevel: number, dbLevel: number): number {
    const baseFreq = 500 + (zeroCrossingRate * 2000);
    const volumeAdjust = Math.min(dbLevel / 80, 1.5);
    const rmsAdjust = rmsLevel * 1000;
    
    return Math.max(200, Math.min(5000, baseFreq * volumeAdjust + rmsAdjust));
  }
  
  private estimateFrequencySpread(peakLevel: number, rmsLevel: number): number {
    const dynamicRange = peakLevel / (rmsLevel + 0.001);
    return Math.max(0.1, Math.min(1.0, dynamicRange / 10));
  }
  
  private getEstimatedFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): AudioFeatures {
    const duration = this.estimateDurationFromSize(fileSize, 'compressed');
    
    const estimatedRMS = dbLevel > 80 ? 0.3 : dbLevel > 60 ? 0.2 : 0.1;
    const estimatedPeak = estimatedRMS * (1.5 + Math.random() * 0.5);
    const estimatedZCR = dbLevel > 70 ? 0.1 + Math.random() * 0.1 : 0.05 + Math.random() * 0.05;
    
    return {
      duration,
      peak_level: 20 * Math.log10(estimatedPeak + 0.001),
      rms_level: 20 * Math.log10(estimatedRMS + 0.001),
      frequency_spread: 0.4 + Math.random() * 0.3,
      spectral_centroid: this.estimateSpectralCentroid(estimatedZCR, estimatedRMS, dbLevel),
      zero_crossing_rate: estimatedZCR,
      db_level: dbLevel,
      file_size: fileSize
    };
  }
  
  private estimateDurationFromSize(fileSize: number, format: 'wav' | 'compressed' = 'compressed'): number {
    if (format === 'wav') {
      return fileSize / (172 * 1024);
    } else {
      return fileSize / (16 * 1024);
    }
  }
  
  private getBasicFeatures(audioBuffer: ArrayBuffer, dbLevel: number, fileSize: number): AudioFeatures {
    const duration = this.estimateDurationFromSize(fileSize);
    const estimatedRMS = Math.max(0.01, Math.min(0.8, dbLevel / 100));
    const estimatedPeak = estimatedRMS * (1.2 + Math.random() * 0.8);
    const estimatedZCR = 0.05 + Math.random() * 0.1;
    
    return {
      duration,
      peak_level: 20 * Math.log10(estimatedPeak + 0.001),
      rms_level: 20 * Math.log10(estimatedRMS + 0.001),
      frequency_spread: 0.3 + Math.random() * 0.4,
      spectral_centroid: this.estimateSpectralCentroid(estimatedZCR, estimatedRMS, dbLevel),
      zero_crossing_rate: estimatedZCR,
      db_level: dbLevel,
      file_size: fileSize
    };
  }
  
  // Add training example to Supabase
  async addTrainingExample(
    audioBuffer: ArrayBuffer,
    filename: string,
    label: string,
    category: string,
    subcategory: string,
    userNotes: string,
    dbLevel: number
  ): Promise<string> {
    try {
      const features = await this.extractAudioFeatures(audioBuffer, dbLevel, audioBuffer.byteLength);
      
      const trainingExample: Omit<TrainingExample, 'created_at'> = {
        id: uuidv4(),
        filename,
        label,
        category,
        subcategory,
        audio_features: features,
        user_notes: userNotes,
        verified: false
      };
      
      const { data, error } = await supabase
        .from('training_examples')
        .insert([trainingExample])
        .select()
        .single();
      
      if (error) {
        console.error('Error saving training example:', error);
        throw error;
      }
      
      console.log('Training example saved:', data);
      return data.id;
      
    } catch (error) {
      console.error('Failed to add training example:', error);
      throw error;
    }
  }
  
  // Find similar sounds from database
  async findSimilarSounds(targetFeatures: AudioFeatures, category?: string, limit: number = 5): Promise<Array<{
    example: TrainingExample;
    similarity: number;
  }>> {
    try {
      let query = supabase
        .from('training_examples')
        .select('*');
      
      if (category) {
        query = query.eq('category', category);
      }
      
      const { data: examples, error } = await query.limit(100);
      
      if (error) {
        console.error('Error fetching training examples:', error);
        return [];
      }
      
      if (!examples || examples.length === 0) {
        return [];
      }
      
      const similarities = examples.map(example => ({
        example,
        similarity: this.calculateSimilarity(targetFeatures, example.audio_features)
      }));
      
      return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);
        
    } catch (error) {
      console.error('Error finding similar sounds:', error);
      return [];
    }
  }
  
  private calculateSimilarity(features1: AudioFeatures, features2: AudioFeatures): number {
    const weights = {
      duration: 0.05,
      peak_level: 0.15,
      rms_level: 0.15,
      frequency_spread: 0.25,
      spectral_centroid: 0.25,
      zero_crossing_rate: 0.10,
      db_level: 0.05
    };
    
    let similarity = 0;
    
    Object.keys(weights).forEach(key => {
      if (key in features1 && key in features2) {
        const f1 = features1[key as keyof AudioFeatures] as number;
        const f2 = features2[key as keyof AudioFeatures] as number;
        const weight = weights[key as keyof typeof weights];
        
        let normalizedDiff: number;
        
        switch (key) {
          case 'spectral_centroid':
            normalizedDiff = Math.abs(f1 - f2) / 5000;
            break;
          case 'db_level':
          case 'peak_level':
          case 'rms_level':
            normalizedDiff = Math.abs(f1 - f2) / 60;
            break;
          case 'duration':
            normalizedDiff = Math.abs(f1 - f2) / 10;
            break;
          default:
            normalizedDiff = Math.abs(f1 - f2);
        }
        
        const featureSimilarity = 1 - Math.min(normalizedDiff, 1);
        similarity += featureSimilarity * weight;
      }
    });
    
    return Math.max(0, Math.min(1, similarity));
  }
  
  // Enhanced AI prediction using training data
  async predictSoundType(audioBuffer: ArrayBuffer, filename: string, dbLevel: number): Promise<{
    prediction: string;
    confidence: number;
    reasoning: string;
    similarExamples: Array<{ example: TrainingExample; similarity: number }>;
  }> {
    try {
      const features = await this.extractAudioFeatures(audioBuffer, dbLevel, audioBuffer.byteLength);
      
      const allSimilar = await this.findSimilarSounds(features, undefined, 10);
      
      if (allSimilar.length === 0) {
        return {
          prediction: 'Unknown',
          confidence: 0.3,
          reasoning: 'No similar training examples found in database.',
          similarExamples: []
        };
      }
      
      const labelCounts: Record<string, { 
        count: number; 
        totalSimilarity: number; 
        examples: Array<{ example: TrainingExample; similarity: number }>;
      }> = {};
      
      allSimilar.forEach(({ example, similarity }) => {
        const label = example.label.toLowerCase();
        if (!labelCounts[label]) {
          labelCounts[label] = { count: 0, totalSimilarity: 0, examples: [] };
        }
        labelCounts[label].count++;
        labelCounts[label].totalSimilarity += similarity;
        labelCounts[label].examples.push({ example, similarity });
      });
      
      let bestLabel = '';
      let bestScore = 0;
      
      Object.entries(labelCounts).forEach(([label, data]) => {
        const avgSimilarity = data.totalSimilarity / data.count;
        const score = avgSimilarity * Math.log(data.count + 1);
        
        if (score > bestScore) {
          bestScore = score;
          bestLabel = label;
        }
      });
      
      const confidence = Math.min(0.95, bestScore);
      const bestExamples = labelCounts[bestLabel]?.examples || [];
      
      const reasoning = this.generateReasoning(bestLabel, confidence, bestExamples, features);
      
      await this.savePrediction(features, bestLabel, confidence, allSimilar.slice(0, 5));
      
      return {
        prediction: bestLabel,
        confidence,
        reasoning,
        similarExamples: bestExamples.slice(0, 3)
      };
      
    } catch (error) {
      console.error('Error in sound prediction:', error);
      return {
        prediction: 'Error',
        confidence: 0,
        reasoning: 'Failed to analyze audio due to technical error.',
        similarExamples: []
      };
    }
  }
  
  private generateReasoning(
    prediction: string, 
    confidence: number, 
    examples: Array<{ example: TrainingExample; similarity: number }>, 
    features: AudioFeatures
  ): string {
    const confidenceLevel = confidence > 0.8 ? 'high' : confidence > 0.6 ? 'medium' : 'low';
    
    let reasoning = `Based on ${confidenceLevel} confidence (${(confidence * 100).toFixed(1)}%), this sounds like "${prediction}". `;
    
    if (examples.length > 0) {
      reasoning += `Found ${examples.length} similar example(s) in training data. `;
      
      const topExample = examples[0];
      reasoning += `Most similar to "${topExample.example.label}" (${(topExample.similarity * 100).toFixed(1)}% match). `;
    }
    
    reasoning += `Audio characteristics: `;
    reasoning += `${features.duration.toFixed(1)}s duration, `;
    reasoning += `${features.db_level.toFixed(1)} dB level, `;
    reasoning += `${(features.spectral_centroid / 1000).toFixed(1)}kHz dominant frequency.`;
    
    return reasoning;
  }
  
  private async savePrediction(
    features: AudioFeatures, 
    prediction: string, 
    confidence: number, 
    similarExamples: Array<{ example: TrainingExample; similarity: number }>
  ) {
    try {
      const predictionData: Omit<SoundPrediction, 'created_at'> = {
        id: uuidv4(),
        audio_features: features,
        predicted_label: prediction,
        confidence,
        similar_examples: similarExamples.map(s => s.example.id)
      };
      
      await supabase
        .from('sound_predictions')
        .insert([predictionData]);
        
    } catch (error) {
      console.error('Error saving prediction:', error);
    }
  }
  
  async getTrainingStats() {
    try {
      const { data: examples, error } = await supabase
        .from('training_examples')
        .select('category, label, verified');
      
      if (error || !examples) {
        return { total: 0, byCategory: {}, byLabel: {}, verified: 0 };
      }
      
      const stats = {
        total: examples.length,
        byCategory: {} as Record<string, number>,
        byLabel: {} as Record<string, number>,
        verified: examples.filter(ex => ex.verified).length
      };
      
      examples.forEach(example => {
        stats.byCategory[example.category] = (stats.byCategory[example.category] || 0) + 1;
        stats.byLabel[example.label] = (stats.byLabel[example.label] || 0) + 1;
      });
      
      return stats;
    } catch (error) {
      console.error('Error getting training stats:', error);
      return { total: 0, byCategory: {}, byLabel: {}, verified: 0 };
    }
  }
  
  async getCategories() {
    try {
      const { data, error } = await supabase
        .from('sound_categories')
        .select('*')
        .order('name');
      
      if (error) {
        console.error('Error fetching categories:', error);
        return [];
      }
      
      return data || [];
    } catch (error) {
      console.error('Error getting categories:', error);
      return [];
    }
  }
}

export const soundTrainingSystem = new EnhancedSoundTraining();