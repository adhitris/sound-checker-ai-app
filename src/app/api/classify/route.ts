import { NextRequest, NextResponse } from 'next/server';
import { classifySound } from '@/lib/aiClassification';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('audio') as File;
    const dbLevel = parseFloat(formData.get('dbLevel') as string || '0');
    
    if (!file) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    // Check if OpenRouter API key is configured
    if (!process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
      return NextResponse.json({
        success: true,
        classification: {
          primaryType: 'Configuration Required',
          confidence: 0,
          description: 'OpenRouter API key not configured. Please add your API key to .env.local file.',
          suggestions: [
            'Get an API key from https://openrouter.ai/',
            'Add OPENROUTER_API_KEY to your .env.local file',
            'Restart the development server'
          ],
          characteristics: {
            frequency: 'N/A',
            intensity: dbLevel > 85 ? 'High' : dbLevel > 70 ? 'Moderate' : 'Low',
            duration: 'Unknown',
            environment: 'Configuration needed'
          }
        }
      });
    }

    // Save the uploaded file temporarily
    const bytes = await file.arrayBuffer();
    
    try {
      // Classify the audio using AI
      const classification = await classifySound(bytes, file.name, dbLevel);

      return NextResponse.json({
        success: true,
        classification
      });
    } catch (classificationError) {
      console.error('Classification error:', classificationError);
      
      // Fallback classification
      const fallbackClassification = {
        primaryType: 'Audio Analysis',
        confidence: 50,
        description: `Audio file analyzed with ${dbLevel} dB volume level. AI classification temporarily unavailable.`,
        suggestions: [
          dbLevel > 85 ? '⚠️ Loud sound - consider hearing protection' : '✅ Moderate sound level',
          'Manual classification recommended',
          'Check API configuration if AI analysis is needed'
        ],
        characteristics: {
          frequency: 'Unknown',
          intensity: dbLevel > 85 ? 'High' : dbLevel > 70 ? 'Moderate' : 'Low',
          duration: 'Unknown',
          environment: 'Unknown'
        }
      };

      return NextResponse.json({
        success: true,
        classification: fallbackClassification,
        fallback: true
      });
    }
  } catch (error) {
    console.error('Error in classification API:', error);
    return NextResponse.json(
      { 
        error: 'Failed to classify audio', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
