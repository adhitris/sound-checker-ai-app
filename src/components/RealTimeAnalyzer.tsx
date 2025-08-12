'use client';

import React, { useRef, useState, useEffect } from 'react';

interface RealTimeAnalyzerProps {
  onDbUpdate: (db: number) => void;
}

const RealTimeAnalyzer: React.FC<RealTimeAnalyzerProps> = ({ onDbUpdate }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [db, setDb] = useState<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const startAnalyzing = async () => {
    try {
      setIsAnalyzing(true);
      
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      // Create audio context
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      
      // Create analyser
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      analyserRef.current.smoothingTimeConstant = 0.8;
      
      source.connect(analyserRef.current);
      
      // Start measuring
      measureDb();
    } catch (error) {
      console.error('Error starting real-time analysis:', error);
      setIsAnalyzing(false);
    }
  };

  const stopAnalyzing = () => {
    setIsAnalyzing(false);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    
    setDb(null);
  };

  const measureDb = () => {
    if (!analyserRef.current) return;
    
    const bufferLength = analyserRef.current.fftSize;
    const dataArray = new Uint8Array(bufferLength);
    
    const getDb = () => {
      if (!analyserRef.current || !isAnalyzing) return;
      
      analyserRef.current.getByteTimeDomainData(dataArray);
      
      // Calculate RMS
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const sample = (dataArray[i] - 128) / 128;
        sum += sample * sample;
      }
      
      const rms = Math.sqrt(sum / bufferLength);
      
      // Convert to dB (avoid log of 0)
      const decibel = rms > 0 ? 20 * Math.log10(rms) : -Infinity;
      
      // Convert to approximate SPL (add reference level)
      const dbSPL = Math.max(0, decibel + 94);
      
      const roundedDb = Math.round(dbSPL * 10) / 10;
      setDb(roundedDb);
      onDbUpdate(roundedDb);
      
      animationFrameRef.current = requestAnimationFrame(getDb);
    };
    
    getDb();
  };

  useEffect(() => {
    return () => {
      stopAnalyzing();
    };
  }, []);

  const getDangerColor = (dbValue: number) => {
    if (dbValue < 70) return 'text-green-600';
    if (dbValue < 85) return 'text-yellow-600';
    if (dbValue < 100) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <h2 className="text-xl font-semibold mb-4 text-gray-800">📊 Real-Time Sound Analysis</h2>
      
      <div className="flex flex-col items-center space-y-4">
        <button
          onClick={isAnalyzing ? stopAnalyzing : startAnalyzing}
          className={`font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center space-x-2 ${
            isAnalyzing 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          <div className={`w-4 h-4 rounded-full ${isAnalyzing ? 'bg-white animate-pulse' : 'bg-white'}`}></div>
          <span>{isAnalyzing ? 'Stop Analysis' : 'Start Real-Time Analysis'}</span>
        </button>

        {isAnalyzing && (
          <div className="text-center">
            <div className="text-4xl font-bold mb-2">
              {db !== null ? (
                <span className={getDangerColor(db)}>
                  {db.toFixed(1)} <span className="text-lg text-gray-600">dB</span>
                </span>
              ) : (
                <span className="text-gray-400">-- dB</span>
              )}
            </div>
            <div className="text-sm text-gray-600">
              {db !== null && (
                <span>
                  {db < 70 && '✅ Safe Level'}
                  {db >= 70 && db < 85 && '⚠️ Moderate Level'}
                  {db >= 85 && db < 100 && '🚨 High Level'}
                  {db >= 100 && '🆘 Dangerous Level'}
                </span>
              )}
            </div>
          </div>
        )}

        {isAnalyzing && (
          <div className="w-full max-w-md">
            <div className="bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-100 ${
                  db === null ? 'w-0' :
                  db < 70 ? 'bg-green-500' :
                  db < 85 ? 'bg-yellow-500' :
                  db < 100 ? 'bg-orange-500' : 'bg-red-500'
                }`}
                style={{ width: db !== null ? `${Math.min(100, (db / 120) * 100)}%` : '0%' }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0 dB</span>
              <span>120 dB</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RealTimeAnalyzer;
