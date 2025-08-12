import { NextRequest, NextResponse } from 'next/server';
import { soundTrainingSystem } from '@/lib/soundTraining';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('audio') as File;
    const dbLevel = parseFloat(formData.get('dbLevel') as string) || 0;

    if (!file) {
      return NextResponse.json(
        { error: 'Audio file is required' },
        { status: 400 }
      );
    }

    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // Get enhanced prediction using training data
    const prediction = await soundTrainingSystem.predictSoundType(
      arrayBuffer,
      file.name,
      dbLevel
    );

    return NextResponse.json({
      success: true,
      prediction: prediction.prediction,
      confidence: prediction.confidence,
      reasoning: prediction.reasoning,
      similarExamples: prediction.similarExamples.map(ex => ({
        label: ex.example.label,
        category: ex.example.category,
        similarity: ex.similarity,
        notes: ex.example.user_notes
      }))
    });

  } catch (error) {
    console.error('Enhanced prediction API error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze audio with training data' },
      { status: 500 }
    );
  }
}
