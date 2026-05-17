import { NextRequest, NextResponse } from 'next/server';
import { clipGenerator } from '@/lib/video/clip-generator';
import { ClipGenerationRequest } from '@/lib/video/types';

export async function POST(request: NextRequest) {
  try {
    const body: ClipGenerationRequest = await request.json();

    // Validate request
    if (!body.momentType || !body.moveSequence || !body.boardStates) {
      return NextResponse.json(
        { error: 'Missing required fields: momentType, moveSequence, boardStates' },
        { status: 400 }
      );
    }

    // Generate the clip
    const clip = await clipGenerator.generateClip(body);

    return NextResponse.json(clip, { status: 200 });
  } catch (error) {
    console.error('[generate-clip] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to generate clip: ${errorMessage}` },
      { status: 500 }
    );
  }
}
