import OpenAI from 'openai';

// Initialize OpenAI client configured for OpenRouter
const openai = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

export interface SoundClassification {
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

export async function classifySound(audioBuffer: ArrayBuffer, filename: string, dbLevel: number): Promise<SoundClassification> {
  try {
    // Since direct audio analysis isn't available yet, we'll use intelligent classification
    // based on audio characteristics and metadata
    const buffer = Buffer.from(audioBuffer);
    const audioStats = analyzeAudioCharacteristics(buffer, filename, dbLevel);
    
    const prompt = `As an expert audio analyst, classify this sound based on the following characteristics:

Audio Analysis:
- File: ${filename}
- Volume Level: ${dbLevel} dB SPL
- File Size: ${audioBuffer.byteLength} bytes
- Audio Statistics: ${JSON.stringify(audioStats)}

Please provide a detailed classification in this exact JSON format:
{
  "primaryType": "main category of sound (e.g., vehicle, machinery, environment)",
  "confidence": 0.85,
  "description": "detailed description of what this sound is",
  "suggestions": ["specific recommendations based on the sound type"],
  "characteristics": {
    "frequency": "frequency range description",
    "intensity": "intensity level description", 
    "duration": "duration characteristics",
    "environment": "likely environment where recorded"
  }
}

Focus on:
1. Vehicle sounds (cars, motorcycles, trucks, buses, exhaust systems)
2. Machinery (engines, motors, industrial equipment)
3. Environmental sounds (traffic, construction, nature)
4. Consider the dB level for context

Be specific about engine types, exhaust characteristics, or machinery if detected.`;

    const availableModels = [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-2-9b-it:free',
      'microsoft/phi-3-mini-128k-instruct:free',
      'qwen/qwen-2-7b-instruct:free'
    ];

    let lastError = null;
    
    for (const model of availableModels) {
      try {
        const completion = await openai.chat.completions.create({
          model: model,
          messages: [
            {
              role: 'system',
              content: 'You are an expert audio engineer and sound analyst. Provide accurate, technical sound classifications in valid JSON format only.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 1000,
        });

        const responseText = completion.choices[0]?.message?.content?.trim();
        
        if (responseText) {
          try {
            const classification = JSON.parse(responseText);
            
            // Validate the response structure
            if (classification.primaryType && classification.confidence && classification.description) {
              return {
                primaryType: classification.primaryType,
                confidence: Math.min(Math.max(classification.confidence, 0), 1),
                description: classification.description,
                suggestions: classification.suggestions || [],
                characteristics: classification.characteristics || {
                  frequency: 'Unknown',
                  intensity: 'Unknown',
                  duration: 'Unknown',
                  environment: 'Unknown'
                }
              };
            }
          } catch (parseError) {
            console.error(`JSON parse error with model ${model}:`, parseError);
          }
        }
      } catch (modelError) {
        console.error(`Error with model ${model}:`, modelError);
        lastError = modelError;
        continue;
      }
    }

    console.error('All models failed, using fallback');
    return generateFallbackClassification(dbLevel, filename);

  } catch (error) {
    console.error('Classification error:', error);
    return generateFallbackClassification(dbLevel, filename);
  }
}

function analyzeAudioCharacteristics(buffer: Buffer, filename: string, dbLevel: number) {
  const stats = {
    fileExtension: filename.split('.').pop()?.toLowerCase() || 'unknown',
    fileSizeKB: Math.round(buffer.length / 1024),
    dbLevel: dbLevel,
    estimatedDuration: estimateDuration(buffer, filename),
    isCompressed: isCompressedFormat(filename),
    sampleCharacteristics: getSampleCharacteristics(dbLevel)
  };

  return stats;
}

function estimateDuration(buffer: Buffer, filename: string): number {
  const ext = filename.split('.').pop()?.toLowerCase();
  const fileSizeKB = buffer.length / 1024;
  
  // Rough duration estimates based on file size and format
  switch (ext) {
    case 'wav':
      return fileSizeKB / 172; // ~172KB per second for 44.1kHz 16-bit stereo
    case 'mp3':
      return fileSizeKB / 16; // ~128kbps average
    case 'webm':
    case 'm4a':
      return fileSizeKB / 20; // ~160kbps average
    default:
      return fileSizeKB / 20;
  }
}

function isCompressedFormat(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ['mp3', 'm4a', 'aac', 'ogg', 'webm'].includes(ext || '');
}

function getSampleCharacteristics(dbLevel: number) {
  if (dbLevel < 40) return 'Very quiet ambient sound';
  if (dbLevel < 60) return 'Moderate conversation level';
  if (dbLevel < 80) return 'Loud traffic or machinery';
  if (dbLevel < 100) return 'Very loud industrial/vehicle noise';
  return 'Extremely loud, potentially damaging levels';
}

function generateFallbackClassification(dbLevel: number, filename: string): SoundClassification {
  const ext = filename.split('.').pop()?.toLowerCase();
  let description = 'Audio classification unavailable - OpenRouter API not configured';
  
  // Try to infer from filename patterns
  const lowerName = filename.toLowerCase();
  if (lowerName.includes('exhaust') || lowerName.includes('engine') || lowerName.includes('motor')) {
    description = 'Likely vehicle or engine sound based on filename';
  } else if (lowerName.includes('traffic') || lowerName.includes('road')) {
    description = 'Likely traffic or road noise based on filename';
  }

  let primaryType = 'unknown';
  let suggestions = ['Configure OpenRouter API key for AI classification'];

  // Basic classification based on dB level
  if (dbLevel > 85) {
    primaryType = 'loud machinery or vehicle';
    suggestions = [
      'High volume detected - likely heavy machinery or vehicles',
      'Use hearing protection if exposed to this sound level',
      'Consider if this is exhaust, construction, or industrial noise'
    ];
  } else if (dbLevel > 70) {
    primaryType = 'moderate machinery or traffic';
    suggestions = [
      'Moderate volume - could be normal traffic or light machinery',
      'Safe for brief exposure',
      'May be car engine, road noise, or equipment'
    ];
  } else {
    primaryType = 'ambient or quiet sound';
    suggestions = [
      'Low volume detected - likely ambient sound',
      'Safe volume level',
      'Could be background noise or distant sounds'
    ];
  }

  return {
    primaryType,
    confidence: 0.3,
    description,
    suggestions,
    characteristics: {
      frequency: dbLevel > 80 ? 'Likely broad spectrum' : 'Likely low to mid frequency',
      intensity: getSampleCharacteristics(dbLevel),
      duration: 'Unknown duration',
      environment: 'Unknown environment'
    }
  };
}
