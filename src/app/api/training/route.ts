import { NextRequest, NextResponse } from 'next/server';
import { soundTrainingSystem } from '@/lib/soundTraining';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('audio') as File;
    const label = formData.get('label') as string;
    const category = formData.get('category') as string;
    const subcategory = formData.get('subcategory') as string;
    const userNotes = formData.get('userNotes') as string;
    const dbLevel = parseFloat(formData.get('dbLevel') as string) || 0;

    if (!file || !label) {
      return NextResponse.json(
        { error: 'File and label are required' },
        { status: 400 }
      );
    }

    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // Add training example
    const exampleId = await soundTrainingSystem.addTrainingExample(
      arrayBuffer,
      file.name,
      label,
      category || 'other',
      subcategory || '',
      userNotes || '',
      dbLevel
    );

    return NextResponse.json({
      success: true,
      exampleId,
      message: 'Training example added successfully'
    });

  } catch (error) {
    console.error('Training API error:', error);
    return NextResponse.json(
      { error: 'Failed to add training example' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    switch (action) {
      case 'stats':
        const stats = await soundTrainingSystem.getTrainingStats();
        return NextResponse.json(stats);

      case 'categories':
        const categories = await soundTrainingSystem.getCategories();
        return NextResponse.json(categories);

      default:
        return NextResponse.json(
          { error: 'Invalid action parameter' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Training API error:', error);
    return NextResponse.json(
      { error: 'API request failed' },
      { status: 500 }
    );
  }
}
