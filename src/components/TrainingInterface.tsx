'use client';

import React, { useState, useEffect } from 'react';
import { soundTrainingSystem } from '@/lib/soundTraining';

interface TrainingInterfaceProps {
  audioBuffer?: ArrayBuffer;
  filename?: string;
  dbLevel?: number;
  onTrainingComplete?: () => void;
}

export default function TrainingInterface({ 
  audioBuffer, 
  filename, 
  dbLevel = 0,
  onTrainingComplete 
}: TrainingInterfaceProps) {
  const [isTraining, setIsTraining] = useState(false);
  const [categories, setCategories] = useState<Array<{ name: string; description?: string }>>([]);
  const [stats, setStats] = useState<{
    total: number;
    byCategory: Record<string, number>;
    byLabel: Record<string, number>;
    verified: number;
  }>({ total: 0, byCategory: {}, byLabel: {}, verified: 0 });
  const [message, setMessage] = useState('');
  
  // Form state
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('vehicle');
  const [subcategory, setSubcategory] = useState('');
  const [userNotes, setUserNotes] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  
  // Prediction state
  const [prediction, setPrediction] = useState<{
    prediction: string;
    confidence: number;
    reasoning: string;
    similarExamples: Array<{
      example: { label: string; category: string; user_notes?: string };
      similarity: number;
    }>;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (audioBuffer && filename) {
      analyzeSoundForPrediction();
    }
  }, [audioBuffer, filename, dbLevel]);

  const loadData = async () => {
    try {
      const [categoriesData, statsData] = await Promise.all([
        soundTrainingSystem.getCategories(),
        soundTrainingSystem.getTrainingStats()
      ]);
      
      setCategories(categoriesData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading training data:', error);
      setMessage('Failed to load training data');
    }
  };

  const analyzeSoundForPrediction = async () => {
    if (!audioBuffer || !filename) return;
    
    setIsAnalyzing(true);
    try {
      const result = await soundTrainingSystem.predictSoundType(audioBuffer, filename, dbLevel);
      setPrediction(result);
      
      // Auto-fill form with prediction
      if (result.prediction && result.prediction !== 'Unknown' && result.prediction !== 'Error') {
        setLabel(result.prediction);
      }
    } catch (error) {
      console.error('Error analyzing sound:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmitTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!audioBuffer || !filename || !label.trim()) {
      setMessage('Please provide audio file and label');
      return;
    }

    setIsTraining(true);
    setMessage('');

    try {
      const finalCategory = customCategory.trim() || category;
      
      await soundTrainingSystem.addTrainingExample(
        audioBuffer,
        filename,
        label.trim(),
        finalCategory,
        subcategory.trim(),
        userNotes.trim(),
        dbLevel
      );

      setMessage('✅ Training example added successfully!');
      
      // Reset form
      setLabel('');
      setSubcategory('');
      setUserNotes('');
      setCustomCategory('');
      
      // Reload stats
      await loadData();
      
      if (onTrainingComplete) {
        onTrainingComplete();
      }
      
    } catch (error) {
      console.error('Error adding training example:', error);
      setMessage('❌ Failed to add training example');
    } finally {
      setIsTraining(false);
    }
  };

  const predefinedCategories = [
    { value: 'vehicle', label: 'Vehicle', subcategories: ['car', 'motorcycle', 'truck', 'bus', 'exhaust'] },
    { value: 'machinery', label: 'Machinery', subcategories: ['engine', 'motor', 'generator', 'compressor'] },
    { value: 'environment', label: 'Environment', subcategories: ['traffic', 'construction', 'nature', 'weather'] },
    { value: 'other', label: 'Other', subcategories: ['music', 'voice', 'noise', 'unknown'] }
  ];

  const selectedCategoryData = predefinedCategories.find(cat => cat.value === category);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
        🧠 AI Training System
        <span className="ml-3 text-sm font-normal bg-blue-100 text-blue-800 px-2 py-1 rounded">
          {stats.total} examples trained
        </span>
      </h2>

      {/* Current Analysis */}
      {audioBuffer && filename && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-900 mb-3">Current Audio: {filename}</h3>
          
          {isAnalyzing ? (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-gray-600">Analyzing audio...</span>
            </div>
          ) : prediction ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">AI Prediction:</span>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                  {prediction.prediction} ({(prediction.confidence * 100).toFixed(1)}% confidence)
                </span>
              </div>
              
              <div className="text-sm text-gray-700">
                <strong>Reasoning:</strong> {prediction.reasoning}
              </div>
              
              {prediction.similarExamples.length > 0 && (
                <div className="text-sm">
                  <strong>Similar examples:</strong>
                  <ul className="mt-1 space-y-1">
                    {prediction.similarExamples.map((example: {
                      example: { label: string; category: string; user_notes?: string };
                      similarity: number;
                    }, idx: number) => (
                      <li key={idx} className="text-gray-600">
                        • {example.example.label} ({(example.similarity * 100).toFixed(1)}% similar)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Training Form */}
      <form onSubmit={handleSubmitTraining} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sound Label */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sound Label *
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., 'car engine', 'motorcycle exhaust', 'diesel truck'"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <p className="mt-1 text-sm text-gray-500">What type of sound is this?</p>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {predefinedCategories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          {/* Custom Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Custom Category (optional)
            </label>
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Enter custom category"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Subcategory */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subcategory
            </label>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select subcategory</option>
              {selectedCategoryData?.subcategories.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>
        </div>

        {/* User Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Additional Notes
          </label>
          <textarea
            value={userNotes}
            onChange={(e) => setUserNotes(e.target.value)}
            placeholder="Any additional details about this sound (RPM, conditions, etc.)"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between">
          <button
            type="submit"
            disabled={isTraining || !audioBuffer || !label.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 px-6 rounded-md transition-colors"
          >
            {isTraining ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Adding Training Example...
              </span>
            ) : (
              'Add Training Example'
            )}
          </button>

          {message && (
            <div className={`text-sm ${message.includes('✅') ? 'text-green-600' : 'text-red-600'}`}>
              {message}
            </div>
          )}
        </div>
      </form>

      {/* Training Statistics */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Training Statistics</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Examples</div>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{stats.verified}</div>
            <div className="text-sm text-gray-600">Verified Examples</div>
          </div>
          
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {Object.keys(stats.byCategory).length}
            </div>
            <div className="text-sm text-gray-600">Categories</div>
          </div>
        </div>

        {/* Category Breakdown */}
        {Object.keys(stats.byCategory).length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-gray-900 mb-2">Examples by Category:</h4>
            <div className="space-y-1">
              {Object.entries(stats.byCategory).map(([cat, count]) => (
                <div key={cat} className="flex justify-between text-sm">
                  <span className="capitalize">{cat}</span>
                  <span className="font-medium">{count as number}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Popular Labels */}
        {Object.keys(stats.byLabel).length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-gray-900 mb-2">Popular Labels:</h4>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.byLabel)
                .sort(([,a], [,b]) => (b as number) - (a as number))
                .slice(0, 10)
                .map(([label, count]) => (
                  <span 
                    key={label} 
                    className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-sm"
                  >
                    {label} ({count as number})
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
