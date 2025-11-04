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

// GET /api/features/[id] - Get a specific feature
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: 'Feature ID is required' }, { status: 400 });
    }

    const { data: feature, error } = await supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName, email),
        team_assignments:feature_team_assignments(
          id,
          role,
          assigned_at,
          user:users(id, username, firstName, lastName, email)
        ),
        skills:feature_skills(*),
        dependencies:feature_dependencies(
          id,
          dependency_type,
          description,
          depends_on:features!feature_dependencies_depends_on_feature_id_fkey(id, name, status)
        ),
        external_dependencies:feature_external_dependencies(*),
        blockers:feature_blockers(
          id,
          title,
          description,
          severity,
          status,
          reported_by,
          assigned_to,
          created_at,
          updated_at
        ),
        milestones:feature_milestones(
          id,
          title,
          description,
          status,
          target_date,
          completion_date,
          completion_percent,
          order_index,
          created_at,
          updated_at
        ),
        status_history:feature_status_history(
          id,
          old_status,
          new_status,
          old_completion_percent,
          new_completion_percent,
          change_reason,
          changed_at,
          changed_by_user:users!feature_status_history_changed_by_fkey(username, firstName, lastName)
        ),
        comments:feature_comments(
          id,
          comment,
          is_internal,
          created_at,
          updated_at,
          user:users(id, username, firstName, lastName)
        ),
        approvals:feature_approvals(
          id,
          approval_type,
          required_by,
          status,
          notes,
          requested_at,
          responded_at,
          approved_by_user:users!feature_approvals_approved_by_fkey(username, firstName, lastName)
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Feature not found' }, { status: 404 });
      }
      console.error('Error fetching feature:', error);
      return NextResponse.json({ error: 'Failed to fetch feature' }, { status: 500 });
    }

    return NextResponse.json({ feature });

  } catch (error) {
    console.error('Error in GET /api/features/[id]:', error);
    return NextResponse.json({ error: 'Failed to fetch feature' }, { status: 500 });
  }
}

// PATCH /api/features/[id] - Update specific fields of a feature
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Feature ID is required' }, { status: 400 });
    }

    // Validate the update data
    const UpdateSchema = z.object({
      name: z.string().min(1).max(255).optional(),
      description: z.string().optional(),
      status: z.enum(['Not Started', 'In Progress', 'Testing', 'Blocked', 'Completed']).optional(),
      completion_percent: z.number().min(0).max(100).optional(),
      priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
      complexity: z.enum(['Simple', 'Moderate', 'Complex']).optional(),
      effort_size: z.enum(['Small', 'Medium', 'Large', 'Extra Large']).optional(),
      effort_estimate: z.string().optional(),
      business_impact: z.string().optional(),
      target_completion_date: z.string().optional(),
      owner_id: z.string().uuid().optional(),
      updated_by: z.string().uuid().optional(),
      change_reason: z.string().optional()
    });

    const validatedData = UpdateSchema.parse(body);
    const { change_reason, ...updateData } = validatedData;

    // Get current feature data for status change tracking
    const { data: currentFeature } = await supabase
      .from('features')
      .select('status, completion_percent')
      .eq('id', id)
      .single();

    // Update the feature
    const { data: feature, error } = await supabase
      .from('features')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating feature:', error);
      return NextResponse.json({ error: 'Failed to update feature' }, { status: 500 });
    }

    // If status or completion changed, log it manually (trigger should handle this, but just in case)
    if (currentFeature && 
        (currentFeature.status !== validatedData.status || 
         currentFeature.completion_percent !== validatedData.completion_percent)) {
      
      await supabase
        .from('feature_status_history')
        .insert({
          feature_id: id,
          old_status: currentFeature.status,
          new_status: validatedData.status || currentFeature.status,
          old_completion_percent: currentFeature.completion_percent,
          new_completion_percent: validatedData.completion_percent || currentFeature.completion_percent,
          changed_by: validatedData.updated_by,
          change_reason: change_reason
        });
    }

    return NextResponse.json({ feature });

  } catch (error) {
    console.error('Error in PATCH /api/features/[id]:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update feature' }, { status: 500 });
  }
}

// DELETE /api/features/[id] - Delete a specific feature
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: 'Feature ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('features')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting feature:', error);
      return NextResponse.json({ error: 'Failed to delete feature' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Feature deleted successfully' });

  } catch (error) {
    console.error('Error in DELETE /api/features/[id]:', error);
    return NextResponse.json({ error: 'Failed to delete feature' }, { status: 500 });
  }
}