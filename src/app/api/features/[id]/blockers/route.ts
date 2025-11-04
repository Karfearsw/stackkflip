import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface RouteParams {
  params: Promise<{ id: string }>;
}

const CreateBlockerSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  severity: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  reported_by: z.string().uuid().optional(),
  assigned_to: z.string().uuid().optional()
});

const UpdateBlockerSchema = z.object({
  blocker_id: z.string().uuid(),
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  severity: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  assigned_to: z.string().uuid().optional()
});

// GET /api/features/[id]/blockers - Get all blockers for a feature
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const { data: blockers, error } = await supabase
      .from('feature_blockers')
      .select(`
        *,
        reported_by_user:users!feature_blockers_reported_by_fkey(id, username, firstName, lastName),
        assigned_to_user:users!feature_blockers_assigned_to_fkey(id, username, firstName, lastName)
      `)
      .eq('feature_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching blockers:', error);
      return NextResponse.json({ error: 'Failed to fetch blockers' }, { status: 500 });
    }

    return NextResponse.json({ blockers });

  } catch (error) {
    console.error('Error in GET /api/features/[id]/blockers:', error);
    return NextResponse.json({ error: 'Failed to fetch blockers' }, { status: 500 });
  }
}

// POST /api/features/[id]/blockers - Create a new blocker
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = CreateBlockerSchema.parse(body);

    const { data: blocker, error } = await supabase
      .from('feature_blockers')
      .insert({
        feature_id: id,
        ...validatedData
      })
      .select(`
        *,
        reported_by_user:users!feature_blockers_reported_by_fkey(id, username, firstName, lastName),
        assigned_to_user:users!feature_blockers_assigned_to_fkey(id, username, firstName, lastName)
      `)
      .single();

    if (error) {
      console.error('Error creating blocker:', error);
      return NextResponse.json({ error: 'Failed to create blocker' }, { status: 500 });
    }

    return NextResponse.json({ blocker }, { status: 201 });

  } catch (error) {
    console.error('Error in POST /api/features/[id]/blockers:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create blocker' }, { status: 500 });
  }
}

// PUT /api/features/[id]/blockers - Update a blocker
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = UpdateBlockerSchema.parse(body);
    const { blocker_id, ...updateData } = validatedData;

    const { data: blocker, error } = await supabase
      .from('feature_blockers')
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
        resolved_at: updateData.status === 'Resolved' || updateData.status === 'Closed' 
          ? new Date().toISOString() 
          : null
      })
      .eq('id', blocker_id)
      .eq('feature_id', id)
      .select(`
        *,
        reported_by_user:users!feature_blockers_reported_by_fkey(id, username, firstName, lastName),
        assigned_to_user:users!feature_blockers_assigned_to_fkey(id, username, firstName, lastName)
      `)
      .single();

    if (error) {
      console.error('Error updating blocker:', error);
      return NextResponse.json({ error: 'Failed to update blocker' }, { status: 500 });
    }

    return NextResponse.json({ blocker });

  } catch (error) {
    console.error('Error in PUT /api/features/[id]/blockers:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update blocker' }, { status: 500 });
  }
}

// DELETE /api/features/[id]/blockers - Delete a blocker
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const blockerId = searchParams.get('blocker_id');

    if (!blockerId) {
      return NextResponse.json({ error: 'Blocker ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('feature_blockers')
      .delete()
      .eq('id', blockerId)
      .eq('feature_id', id);

    if (error) {
      console.error('Error deleting blocker:', error);
      return NextResponse.json({ error: 'Failed to delete blocker' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Blocker deleted successfully' });

  } catch (error) {
    console.error('Error in DELETE /api/features/[id]/blockers:', error);
    return NextResponse.json({ error: 'Failed to delete blocker' }, { status: 500 });
  }
}