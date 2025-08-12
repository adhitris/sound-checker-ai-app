'use client';

import React, { useState } from 'react';
import Recorder from '@/components/Recorder';
import RealTimeAnalyzer from '@/components/RealTimeAnalyzer';
import axios from 'axios';

interface AnalysisResult {
  db: number;
  rms: number;
  peak: number;
  duration: number;
  dangerLevel: 'Safe' | 'Moderate' | 'High' | 'Dangerous';
  dangerMessage: string;
  note?: string;
  fallback?: boolean;
}

interface SoundClassification {
  primaryType: string;
  confidence: number;
  description: string;
  suggestions: string[];
  characteristics: {
    frequency: string;
    intensity: string;
    duration: string;
    environment: string;
  };
}

const SoundChecker: React.FC = () => {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [classification, setClassification] = useState<SoundClassification | null>(null);
  const [loading, setLoading] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const handleRealtimeDbUpdate = (db: number) => {
    // Real-time dB level update - can be used for live monitoring display
    console.log('Real-time dB:', db);
  };

  const handleRecordingComplete = async (audioBlob: Blob) => {
    await analyzeAudio(audioBlob, 'recorded-audio.webm');
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      analyzeAudio(file, file.name);
    }
  };

  const analyzeAudio = async (audioData: Blob | File, filename: string) => {
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setClassification(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioData, filename);

      // First, analyze the audio for dB levels
      const response = await axios.post('/api/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        const analysisResult = response.data;
        setAnalysis(analysisResult);

        // Then, classify the sound using AI
        setClassifying(true);
        try {
          // Get AI classification
          const classificationResponse = await axios.post('/api/classify', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          if (classificationResponse.data.success) {
            setClassification(classificationResponse.data.classification);
          }
        } catch (classifyError) {
          console.error('Classification error:', classifyError);
          // Classification failure doesn't prevent showing analysis results
        } finally {
          setClassifying(false);
        }
      } else {
        setError(response.data.error || 'Analysis failed');
      }
    } catch (err) {
      console.error('Error analyzing audio:', err);
      setError('Failed to analyze audio. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getDangerColor = (level: string) => {
    switch (level) {
      case 'Safe': return 'text-green-600 bg-green-100';
      case 'Moderate': return 'text-yellow-600 bg-yellow-100';
      case 'High': return 'text-orange-600 bg-orange-100';
      case 'Dangerous': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" style={{color: '#111827'}}>🔊 Sound Checker AI</h1>
          <p className="text-xl text-gray-700" style={{color: '#374151'}}>Analisis tingkat kebisingan suara dalam satuan Desibel (dB)</p>
        </div>

        {/* Real-Time Analysis Section */}
        <RealTimeAnalyzer onDbUpdate={handleRealtimeDbUpdate} />

        {/* Recording Section */}
        <Recorder onRecordingComplete={handleRecordingComplete} />

        {/* File Upload Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900" style={{color: '#111827'}}>📁 Upload File Audio</h2>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
              id="audio-upload"
            />
            <label
              htmlFor="audio-upload"
              className="cursor-pointer flex flex-col items-center space-y-2"
            >
              <div className="text-4xl">🎵</div>
              <div className="text-lg font-medium text-gray-800" style={{color: '#1f2937'}}>
                Klik untuk upload file audio
              </div>
              <div className="text-sm text-gray-600" style={{color: '#4b5563'}}>
                Mendukung: MP3, WAV, M4A, WebM, dan format audio lainnya
              </div>
            </label>
            {uploadedFile && (
              <div className="mt-4 text-sm text-gray-700" style={{color: '#374151'}}>
                File: <span className="font-medium">{uploadedFile.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="text-blue-800 font-medium" style={{color: '#1e40af'}}>Menganalisis audio...</span>
            </div>
          </div>
        )}

        {/* AI Classification Loading */}
        {classifying && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mb-6">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
              <span className="text-purple-800 font-medium" style={{color: '#6b21a8'}}>🤖 AI sedang mengklasifikasi suara...</span>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
            <div className="text-red-800" style={{color: '#991b1b'}}>
              <strong>Error:</strong> {error}
            </div>
          </div>
        )}

        {/* Results */}
        {analysis && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">📊 Hasil Analisis</h2>
            
            {/* Note/Warning */}
            {analysis.note && (
              <div className={`mb-6 p-4 rounded-lg ${analysis.fallback ? 'bg-yellow-50 border border-yellow-200' : 'bg-blue-50 border border-blue-200'}`}>
                <div className={`text-sm ${analysis.fallback ? 'text-yellow-800' : 'text-blue-800'}`}>
                  <strong>Note:</strong> {analysis.note}
                </div>
              </div>
            )}
            
            {/* Main DB Display */}
            <div className="text-center mb-8">
              <div className="text-6xl font-bold text-gray-900 mb-2" style={{color: '#111827'}}>
                {analysis.db} <span className="text-3xl text-gray-600" style={{color: '#4b5563'}}>dB</span>
              </div>
              <div className={`inline-block px-4 py-2 rounded-full font-semibold ${getDangerColor(analysis.dangerLevel)}`}>
                {analysis.dangerMessage}
              </div>
            </div>

            {/* Detailed Info */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900" style={{color: '#111827'}}>Detail Teknis</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-700" style={{color: '#374151'}}>Tingkat Suara:</span>
                    <span className="font-medium text-gray-900" style={{color: '#111827'}}>{analysis.db} dB SPL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700" style={{color: '#374151'}}>RMS:</span>
                    <span className="font-medium text-gray-900" style={{color: '#111827'}}>{analysis.rms}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700" style={{color: '#374151'}}>Peak:</span>
                    <span className="font-medium text-gray-900" style={{color: '#111827'}}>{analysis.peak}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700" style={{color: '#374151'}}>Durasi:</span>
                    <span className="font-medium text-gray-900" style={{color: '#111827'}}>{analysis.duration} detik</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700" style={{color: '#374151'}}>Level Bahaya:</span>
                    <span className={`font-medium ${getDangerColor(analysis.dangerLevel).split(' ')[0]}`}>
                      {analysis.dangerLevel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900" style={{color: '#111827'}}>Panduan Keselamatan</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-gray-800" style={{color: '#1f2937'}}>{'< 70 dB: Aman untuk paparan berkepanjangan'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="text-gray-800" style={{color: '#1f2937'}}>70-85 dB: Sedang, batasi waktu paparan</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                    <span className="text-gray-800" style={{color: '#1f2937'}}>85-100 dB: Tinggi, gunakan pelindung telinga</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-gray-800" style={{color: '#1f2937'}}>{'>100 dB: Berbahaya, hindari paparan'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Classification Results */}
            {classification && (
              <div className="mt-8 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6 border border-purple-200">
                <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center" style={{color: '#111827'}}>
                  🤖 Klasifikasi AI
                  <span className="ml-2 text-sm font-normal text-gray-700" style={{color: '#374151'}}>
                    (Confidence: {classification.confidence}%)
                  </span>
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-purple-800 text-lg">{classification.primaryType}</h4>
                    <p className="text-gray-800 mt-2" style={{color: '#1f2937'}}>{classification.description}</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-gray-900 mb-2" style={{color: '#111827'}}>Karakteristik:</h5>
                      <div className="space-y-1 text-sm">
                        <div className="text-gray-800" style={{color: '#1f2937'}}><strong>Frekuensi:</strong> {classification.characteristics?.frequency || 'Unknown'}</div>
                        <div className="text-gray-800" style={{color: '#1f2937'}}><strong>Intensitas:</strong> {classification.characteristics?.intensity || 'Unknown'}</div>
                        <div className="text-gray-800" style={{color: '#1f2937'}}><strong>Durasi:</strong> {classification.characteristics?.duration || 'Unknown'}</div>
                        <div className="text-gray-800" style={{color: '#1f2937'}}><strong>Lingkungan:</strong> {classification.characteristics?.environment || 'Unknown'}</div>
                      </div>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-900 mb-2" style={{color: '#111827'}}>Rekomendasi AI:</h5>
                      <ul className="text-sm space-y-1">
                        {classification.suggestions.map((suggestion, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-purple-600">•</span>
                            <span className="text-gray-800" style={{color: '#1f2937'}}>{suggestion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Show message if AI classification is still loading or failed */}
            {analysis && !classification && !classifying && (
              <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="text-yellow-800 text-sm">
                  <strong>Info:</strong> Klasifikasi AI tidak tersedia. Pastikan API key OpenRouter sudah dikonfigurasi di .env.local
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SoundChecker;
