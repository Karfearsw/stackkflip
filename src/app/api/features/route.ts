import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schemas
const CreateFeatureSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string().min(1).max(100),
  type: z.enum(['feature', 'page', 'api', 'component']),
  status: z.enum(['Not Started', 'In Progress', 'Testing', 'Blocked', 'Completed']).default('Not Started'),
  completion_percent: z.number().min(0).max(100).default(0),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  complexity: z.enum(['Simple', 'Moderate', 'Complex']).default('Moderate'),
  effort_size: z.enum(['Small', 'Medium', 'Large', 'Extra Large']).default('Medium'),
  effort_estimate: z.string().optional(),
  business_impact: z.string().optional(),
  target_completion_date: z.string().optional(), // ISO date string
  owner_id: z.string().uuid().optional(),
  team_members: z.array(z.object({
    user_id: z.string().uuid(),
    role: z.string().optional()
  })).optional(),
  skills: z.array(z.object({
    skill_name: z.string(),
    is_required: z.boolean().default(true),
    proficiency_level: z.string().optional()
  })).optional(),
  external_dependencies: z.array(z.object({
    dependency_name: z.string(),
    dependency_type: z.string().optional(),
    description: z.string().optional()
  })).optional(),
  milestones: z.array(z.object({
    title: z.string(),
    description: z.string().optional(),
    target_date: z.string().optional(), // ISO date string
    order_index: z.number().default(0)
  })).optional()
});

const UpdateFeatureSchema = CreateFeatureSchema.partial().extend({
  id: z.string().uuid()
});

const QuerySchema = z.object({
  page: z.string().optional().transform(val => val ? parseInt(val) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val) : 50),
  status: z.string().optional(),
  priority: z.string().optional(),
  complexity: z.string().optional(),
  effort_size: z.string().optional(),
  category: z.string().optional(),
  owner_id: z.string().uuid().optional(),
  search: z.string().optional(),
  sort_by: z.string().optional().default('updated_at'),
  sort_order: z.enum(['asc', 'desc']).optional().default('desc')
});

// GET /api/features - List features with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = QuerySchema.parse(Object.fromEntries(searchParams));

    let supabaseQuery = supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName),
        team_assignments:feature_team_assignments(
          id,
          role,
          user:users(id, username, firstName, lastName)
        ),
        skills:feature_skills(*),
        external_dependencies:feature_external_dependencies(*),
        blockers:feature_blockers(id, title, description, severity, status),
        milestones:feature_milestones(*),
        approvals:feature_approvals(*)
      `);

    // Apply filters
    if (query.status) {
      supabaseQuery = supabaseQuery.eq('status', query.status);
    }
    if (query.priority) {
      supabaseQuery = supabaseQuery.eq('priority', query.priority);
    }
    if (query.complexity) {
      supabaseQuery = supabaseQuery.eq('complexity', query.complexity);
    }
    if (query.effort_size) {
      supabaseQuery = supabaseQuery.eq('effort_size', query.effort_size);
    }
    if (query.category) {
      supabaseQuery = supabaseQuery.eq('category', query.category);
    }
    if (query.owner_id) {
      supabaseQuery = supabaseQuery.eq('owner_id', query.owner_id);
    }
    if (query.search) {
      supabaseQuery = supabaseQuery.or(`name.ilike.%${query.search}%,description.ilike.%${query.search}%,business_impact.ilike.%${query.search}%`);
    }

    // Apply sorting
    supabaseQuery = supabaseQuery.order(query.sort_by, { ascending: query.sort_order === 'asc' });

    // Apply pagination
    const from = (query.page - 1) * query.limit;
    const to = from + query.limit - 1;
    supabaseQuery = supabaseQuery.range(from, to);

    const { data: features, error, count } = await supabaseQuery;

    if (error) {
      console.error('Error fetching features:', error);
      return NextResponse.json({ error: 'Failed to fetch features' }, { status: 500 });
    }

    // Get total count for pagination
    const { count: totalCount } = await supabase
      .from('features')
      .select('*', { count: 'exact', head: true });

    return NextResponse.json({
      features,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: totalCount || 0,
        pages: Math.ceil((totalCount || 0) / query.limit)
      }
    });

  } catch (error) {
    console.error('Error in GET /api/features:', error);
    return NextResponse.json({ error: 'Invalid request parameters' }, { status: 400 });
  }
}

// POST /api/features - Create a new feature
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = CreateFeatureSchema.parse(body);

    // Start a transaction
    const { data: feature, error: featureError } = await supabase
      .from('features')
      .insert({
        name: validatedData.name,
        description: validatedData.description,
        category: validatedData.category,
        type: validatedData.type,
        status: validatedData.status,
        completion_percent: validatedData.completion_percent,
        priority: validatedData.priority,
        complexity: validatedData.complexity,
        effort_size: validatedData.effort_size,
        effort_estimate: validatedData.effort_estimate,
        business_impact: validatedData.business_impact,
        target_completion_date: validatedData.target_completion_date,
        owner_id: validatedData.owner_id,
        created_by: validatedData.owner_id, // Assuming owner is creator for now
        updated_by: validatedData.owner_id
      })
      .select()
      .single();

    if (featureError) {
      console.error('Error creating feature:', featureError);
      return NextResponse.json({ error: 'Failed to create feature' }, { status: 500 });
    }

    const featureId = feature.id;

    // Add team members
    if (validatedData.team_members && validatedData.team_members.length > 0) {
      const teamAssignments = validatedData.team_members.map(member => ({
        feature_id: featureId,
        user_id: member.user_id,
        role: member.role,
        assigned_by: validatedData.owner_id
      }));

      const { error: teamError } = await supabase
        .from('feature_team_assignments')
        .insert(teamAssignments);

      if (teamError) {
        console.error('Error adding team members:', teamError);
      }
    }

    // Add skills
    if (validatedData.skills && validatedData.skills.length > 0) {
      const skills = validatedData.skills.map(skill => ({
        feature_id: featureId,
        skill_name: skill.skill_name,
        is_required: skill.is_required,
        proficiency_level: skill.proficiency_level
      }));

      const { error: skillsError } = await supabase
        .from('feature_skills')
        .insert(skills);

      if (skillsError) {
        console.error('Error adding skills:', skillsError);
      }
    }

    // Add external dependencies
    if (validatedData.external_dependencies && validatedData.external_dependencies.length > 0) {
      const dependencies = validatedData.external_dependencies.map(dep => ({
        feature_id: featureId,
        dependency_name: dep.dependency_name,
        dependency_type: dep.dependency_type,
        description: dep.description
      }));

      const { error: depsError } = await supabase
        .from('feature_external_dependencies')
        .insert(dependencies);

      if (depsError) {
        console.error('Error adding dependencies:', depsError);
      }
    }

    // Add milestones
    if (validatedData.milestones && validatedData.milestones.length > 0) {
      const milestones = validatedData.milestones.map(milestone => ({
        feature_id: featureId,
        title: milestone.title,
        description: milestone.description,
        target_date: milestone.target_date,
        order_index: milestone.order_index
      }));

      const { error: milestonesError } = await supabase
        .from('feature_milestones')
        .insert(milestones);

      if (milestonesError) {
        console.error('Error adding milestones:', milestonesError);
      }
    }

    // Fetch the complete feature with all relations
    const { data: completeFeature } = await supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName),
        team_assignments:feature_team_assignments(
          id,
          role,
          user:users(id, username, firstName, lastName)
        ),
        skills:feature_skills(*),
        external_dependencies:feature_external_dependencies(*),
        milestones:feature_milestones(*)
      `)
      .eq('id', featureId)
      .single();

    return NextResponse.json({ feature: completeFeature }, { status: 201 });

  } catch (error) {
    console.error('Error in POST /api/features:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create feature' }, { status: 500 });
  }
}

// PUT /api/features - Update a feature
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = UpdateFeatureSchema.parse(body);
    const { id, team_members, skills, external_dependencies, milestones, ...featureData } = validatedData;

    // Update the main feature record
    const { data: feature, error: featureError } = await supabase
      .from('features')
      .update({
        ...featureData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (featureError) {
      console.error('Error updating feature:', featureError);
      return NextResponse.json({ error: 'Failed to update feature' }, { status: 500 });
    }

    // Update team members if provided
    if (team_members) {
      // Remove existing assignments
      await supabase
        .from('feature_team_assignments')
        .delete()
        .eq('feature_id', id);

      // Add new assignments
      if (team_members.length > 0) {
        const teamAssignments = team_members.map(member => ({
          feature_id: id,
          user_id: member.user_id,
          role: member.role
        }));

        await supabase
          .from('feature_team_assignments')
          .insert(teamAssignments);
      }
    }

    // Update skills if provided
    if (skills) {
      await supabase
        .from('feature_skills')
        .delete()
        .eq('feature_id', id);

      if (skills.length > 0) {
        const skillsData = skills.map(skill => ({
          feature_id: id,
          skill_name: skill.skill_name,
          is_required: skill.is_required,
          proficiency_level: skill.proficiency_level
        }));

        await supabase
          .from('feature_skills')
          .insert(skillsData);
      }
    }

    // Update external dependencies if provided
    if (external_dependencies) {
      await supabase
        .from('feature_external_dependencies')
        .delete()
        .eq('feature_id', id);

      if (external_dependencies.length > 0) {
        const depsData = external_dependencies.map(dep => ({
          feature_id: id,
          dependency_name: dep.dependency_name,
          dependency_type: dep.dependency_type,
          description: dep.description
        }));

        await supabase
          .from('feature_external_dependencies')
          .insert(depsData);
      }
    }

    // Update milestones if provided
    if (milestones) {
      await supabase
        .from('feature_milestones')
        .delete()
        .eq('feature_id', id);

      if (milestones.length > 0) {
        const milestonesData = milestones.map(milestone => ({
          feature_id: id,
          title: milestone.title,
          description: milestone.description,
          target_date: milestone.target_date,
          order_index: milestone.order_index
        }));

        await supabase
          .from('feature_milestones')
          .insert(milestonesData);
      }
    }

    // Fetch the complete updated feature
    const { data: completeFeature } = await supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName),
        team_assignments:feature_team_assignments(
          id,
          role,
          user:users(id, username, firstName, lastName)
        ),
        skills:feature_skills(*),
        external_dependencies:feature_external_dependencies(*),
        blockers:feature_blockers(id, title, description, severity, status),
        milestones:feature_milestones(*),
        approvals:feature_approvals(*)
      `)
      .eq('id', id)
      .single();

    return NextResponse.json({ feature: completeFeature });

  } catch (error) {
    console.error('Error in PUT /api/features:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update feature' }, { status: 500 });
  }
}

// DELETE /api/features - Delete a feature
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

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
    console.error('Error in DELETE /api/features:', error);
    return NextResponse.json({ error: 'Failed to delete feature' }, { status: 500 });
  }
}