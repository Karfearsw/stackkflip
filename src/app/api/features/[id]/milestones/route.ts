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

const CreateMilestoneSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  target_date: z.string().optional(), // ISO date string
  order_index: z.number().default(0)
});

const UpdateMilestoneSchema = z.object({
  milestone_id: z.string().uuid(),
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).optional(),
  target_date: z.string().optional(),
  completion_percent: z.number().min(0).max(100).optional(),
  order_index: z.number().optional()
});

// GET /api/features/[id]/milestones - Get all milestones for a feature
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const { data: milestones, error } = await supabase
      .from('feature_milestones')
      .select('*')
      .eq('feature_id', id)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Error fetching milestones:', error);
      return NextResponse.json({ error: 'Failed to fetch milestones' }, { status: 500 });
    }

    return NextResponse.json({ milestones });

  } catch (error) {
    console.error('Error in GET /api/features/[id]/milestones:', error);
    return NextResponse.json({ error: 'Failed to fetch milestones' }, { status: 500 });
  }
}

// POST /api/features/[id]/milestones - Create a new milestone
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = CreateMilestoneSchema.parse(body);

    const { data: milestone, error } = await supabase
      .from('feature_milestones')
      .insert({
        feature_id: id,
        ...validatedData
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating milestone:', error);
      return NextResponse.json({ error: 'Failed to create milestone' }, { status: 500 });
    }

    return NextResponse.json({ milestone }, { status: 201 });

  } catch (error) {
    console.error('Error in POST /api/features/[id]/milestones:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create milestone' }, { status: 500 });
  }
}

// PUT /api/features/[id]/milestones - Update a milestone
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = UpdateMilestoneSchema.parse(body);
    const { milestone_id, ...updateData } = validatedData;

    const { data: milestone, error } = await supabase
      .from('feature_milestones')
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
        completion_date: updateData.status === 'Completed' 
          ? new Date().toISOString() 
          : null
      })
      .eq('id', milestone_id)
      .eq('feature_id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating milestone:', error);
      return NextResponse.json({ error: 'Failed to update milestone' }, { status: 500 });
    }

    return NextResponse.json({ milestone });

  } catch (error) {
    console.error('Error in PUT /api/features/[id]/milestones:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update milestone' }, { status: 500 });
  }
}

// DELETE /api/features/[id]/milestones - Delete a milestone
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const milestoneId = searchParams.get('milestone_id');

    if (!milestoneId) {
      return NextResponse.json({ error: 'Milestone ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('feature_milestones')
      .delete()
      .eq('id', milestoneId)
      .eq('feature_id', id);

    if (error) {
      console.error('Error deleting milestone:', error);
      return NextResponse.json({ error: 'Failed to delete milestone' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Milestone deleted successfully' });

  } catch (error) {
    console.error('Error in DELETE /api/features/[id]/milestones:', error);
    return NextResponse.json({ error: 'Failed to delete milestone' }, { status: 500 });
  }
}