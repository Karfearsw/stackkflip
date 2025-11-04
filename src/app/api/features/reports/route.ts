import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const ReportQuerySchema = z.object({
  report_type: z.enum(['summary', 'detailed', 'status_overview', 'team_performance', 'deadline_tracking']).default('summary'),
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  status: z.string().optional(),
  priority: z.string().optional(),
  team: z.string().optional(),
  owner_id: z.string().uuid().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  include_completed: z.string().transform(val => val === 'true').default(true),
  include_blockers: z.string().transform(val => val === 'true').default(false),
  include_milestones: z.string().transform(val => val === 'true').default(false)
});

// GET /api/features/reports - Generate feature status reports
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = ReportQuerySchema.parse(Object.fromEntries(searchParams));

    // Build the base query
    let supabaseQuery = supabase
      .from('features')
      .select(`
        id,
        name,
        category,
        type,
        status,
        completion_percent,
        priority,
        complexity,
        effort_size,
        effort_estimate,
        business_impact,
        target_completion_date,
        actual_completion_date,
        created_at,
        updated_at,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName),
        team_assignments:feature_team_assignments(
          role,
          user:users(username, firstName, lastName)
        )
        ${query.include_blockers ? ',blockers:feature_blockers(id, title, severity, status)' : ''}
        ${query.include_milestones ? ',milestones:feature_milestones(id, title, status, target_date, completion_percent)' : ''}
      `);

    // Apply filters
    if (query.status) {
      supabaseQuery = supabaseQuery.eq('status', query.status);
    }
    if (query.priority) {
      supabaseQuery = supabaseQuery.eq('priority', query.priority);
    }
    if (query.owner_id) {
      supabaseQuery = supabaseQuery.eq('owner_id', query.owner_id);
    }
    if (!query.include_completed) {
      supabaseQuery = supabaseQuery.neq('status', 'Completed');
    }
    if (query.date_from) {
      supabaseQuery = supabaseQuery.gte('created_at', query.date_from);
    }
    if (query.date_to) {
      supabaseQuery = supabaseQuery.lte('created_at', query.date_to);
    }

    const { data: features, error } = await supabaseQuery;

    if (error) {
      console.error('Error fetching features for report:', error);
      return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
    }

    // Filter by team if specified
    let filteredFeatures = features || [];
    if (query.team) {
      filteredFeatures = filteredFeatures.filter(feature => 
        feature.team_assignments?.some((assignment: any) => 
          assignment.user?.username?.includes(query.team) ||
          assignment.role?.includes(query.team)
        )
      );
    }

    // Generate report based on type
    let reportData;
    switch (query.report_type) {
      case 'summary':
        reportData = generateSummaryReport(filteredFeatures);
        break;
      case 'detailed':
        reportData = generateDetailedReport(filteredFeatures);
        break;
      case 'status_overview':
        reportData = generateStatusOverviewReport(filteredFeatures);
        break;
      case 'team_performance':
        reportData = generateTeamPerformanceReport(filteredFeatures);
        break;
      case 'deadline_tracking':
        reportData = generateDeadlineTrackingReport(filteredFeatures);
        break;
      default:
        reportData = generateSummaryReport(filteredFeatures);
    }

    // Store report in database for tracking
    const { data: reportRecord } = await supabase
      .from('feature_reports')
      .insert({
        report_type: query.report_type,
        filters: query,
        total_features: filteredFeatures.length,
        completed_features: filteredFeatures.filter(f => f.status === 'Completed').length,
        in_progress_features: filteredFeatures.filter(f => f.status === 'In Progress').length,
        blocked_features: filteredFeatures.filter(f => f.status === 'Blocked').length,
        report_data: reportData
      })
      .select()
      .single();

    // Return based on format
    if (query.format === 'csv') {
      const csv = convertToCSV(reportData);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="feature-report-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    if (query.format === 'pdf') {
      // For PDF, return a URL to generate PDF or the report data for client-side PDF generation
      return NextResponse.json({
        report: reportData,
        download_url: `/api/features/reports/pdf?report_id=${reportRecord?.id}`,
        message: 'Use the download_url to generate PDF'
      });
    }

    return NextResponse.json({
      report: reportData,
      metadata: {
        generated_at: new Date().toISOString(),
        report_type: query.report_type,
        total_features: filteredFeatures.length,
        filters_applied: query
      }
    });

  } catch (error) {
    console.error('Error in GET /api/features/reports:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid query parameters', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}

function generateSummaryReport(features: any[]) {
  const statusCounts = features.reduce((acc, feature) => {
    acc[feature.status] = (acc[feature.status] || 0) + 1;
    return acc;
  }, {});

  const priorityCounts = features.reduce((acc, feature) => {
    acc[feature.priority] = (acc[feature.priority] || 0) + 1;
    return acc;
  }, {});

  const averageCompletion = features.length > 0 
    ? features.reduce((sum, f) => sum + f.completion_percent, 0) / features.length 
    : 0;

  const upcomingDeadlines = features
    .filter(f => f.target_completion_date && new Date(f.target_completion_date) > new Date())
    .sort((a, b) => new Date(a.target_completion_date).getTime() - new Date(b.target_completion_date).getTime())
    .slice(0, 10);

  return {
    overview: {
      total_features: features.length,
      average_completion: Math.round(averageCompletion * 100) / 100,
      status_breakdown: statusCounts,
      priority_breakdown: priorityCounts
    },
    upcoming_deadlines: upcomingDeadlines.map(f => ({
      id: f.id,
      name: f.name,
      target_date: f.target_completion_date,
      status: f.status,
      completion_percent: f.completion_percent
    }))
  };
}

function generateDetailedReport(features: any[]) {
  return {
    features: features.map(feature => ({
      id: feature.id,
      name: feature.name,
      category: feature.category,
      type: feature.type,
      status: feature.status,
      completion_percent: feature.completion_percent,
      priority: feature.priority,
      complexity: feature.complexity,
      effort: {
        size: feature.effort_size,
        estimate: feature.effort_estimate
      },
      business_impact: feature.business_impact,
      dates: {
        target_completion: feature.target_completion_date,
        actual_completion: feature.actual_completion_date,
        created: feature.created_at,
        updated: feature.updated_at
      },
      owner: feature.owner,
      team: feature.team_assignments?.map((ta: any) => ({
        name: `${ta.user?.firstName} ${ta.user?.lastName}`,
        role: ta.role
      })) || [],
      blockers: feature.blockers?.map((b: any) => ({
        title: b.title,
        severity: b.severity,
        status: b.status
      })) || [],
      milestones: feature.milestones?.map((m: any) => ({
        title: m.title,
        status: m.status,
        target_date: m.target_date,
        completion_percent: m.completion_percent
      })) || []
    }))
  };
}

function generateStatusOverviewReport(features: any[]) {
  const statusGroups = features.reduce((acc, feature) => {
    if (!acc[feature.status]) {
      acc[feature.status] = [];
    }
    acc[feature.status].push({
      id: feature.id,
      name: feature.name,
      category: feature.category,
      priority: feature.priority,
      completion_percent: feature.completion_percent,
      target_date: feature.target_completion_date,
      owner: feature.owner?.username
    });
    return acc;
  }, {});

  return {
    status_groups: statusGroups,
    summary: Object.keys(statusGroups).map(status => ({
      status,
      count: statusGroups[status].length,
      average_completion: statusGroups[status].reduce((sum: number, f: any) => sum + f.completion_percent, 0) / statusGroups[status].length
    }))
  };
}

function generateTeamPerformanceReport(features: any[]) {
  const teamStats = features.reduce((acc, feature) => {
    const teamMembers = feature.team_assignments || [];
    teamMembers.forEach((member: any) => {
      const memberName = `${member.user?.firstName} ${member.user?.lastName}`;
      if (!acc[memberName]) {
        acc[memberName] = {
          total_features: 0,
          completed_features: 0,
          in_progress_features: 0,
          blocked_features: 0,
          average_completion: 0,
          features: []
        };
      }
      acc[memberName].total_features++;
      acc[memberName].features.push({
        name: feature.name,
        status: feature.status,
        completion_percent: feature.completion_percent,
        role: member.role
      });
      
      if (feature.status === 'Completed') acc[memberName].completed_features++;
      if (feature.status === 'In Progress') acc[memberName].in_progress_features++;
      if (feature.status === 'Blocked') acc[memberName].blocked_features++;
    });
    return acc;
  }, {});

  // Calculate average completion for each team member
  Object.keys(teamStats).forEach(member => {
    const stats = teamStats[member];
    stats.average_completion = stats.features.reduce((sum: number, f: any) => sum + f.completion_percent, 0) / stats.features.length;
  });

  return { team_performance: teamStats };
}

function generateDeadlineTrackingReport(features: any[]) {
  const now = new Date();
  const oneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const oneMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const featuresWithDeadlines = features.filter(f => f.target_completion_date);

  const overdue = featuresWithDeadlines.filter(f => 
    new Date(f.target_completion_date) < now && f.status !== 'Completed'
  );

  const dueThisWeek = featuresWithDeadlines.filter(f => {
    const targetDate = new Date(f.target_completion_date);
    return targetDate >= now && targetDate <= oneWeek && f.status !== 'Completed';
  });

  const dueThisMonth = featuresWithDeadlines.filter(f => {
    const targetDate = new Date(f.target_completion_date);
    return targetDate > oneWeek && targetDate <= oneMonth && f.status !== 'Completed';
  });

  return {
    deadline_tracking: {
      overdue: overdue.map(f => ({
        id: f.id,
        name: f.name,
        target_date: f.target_completion_date,
        days_overdue: Math.floor((now.getTime() - new Date(f.target_completion_date).getTime()) / (1000 * 60 * 60 * 24)),
        status: f.status,
        completion_percent: f.completion_percent,
        owner: f.owner?.username
      })),
      due_this_week: dueThisWeek.map(f => ({
        id: f.id,
        name: f.name,
        target_date: f.target_completion_date,
        days_remaining: Math.floor((new Date(f.target_completion_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        status: f.status,
        completion_percent: f.completion_percent,
        owner: f.owner?.username
      })),
      due_this_month: dueThisMonth.map(f => ({
        id: f.id,
        name: f.name,
        target_date: f.target_completion_date,
        days_remaining: Math.floor((new Date(f.target_completion_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        status: f.status,
        completion_percent: f.completion_percent,
        owner: f.owner?.username
      }))
    },
    summary: {
      total_with_deadlines: featuresWithDeadlines.length,
      overdue_count: overdue.length,
      due_this_week_count: dueThisWeek.length,
      due_this_month_count: dueThisMonth.length
    }
  };
}

function convertToCSV(data: any): string {
  if (!data.features) {
    // For summary reports, create a simple CSV
    const rows = [
      ['Metric', 'Value'],
      ['Total Features', data.overview?.total_features || 0],
      ['Average Completion', data.overview?.average_completion || 0],
      ...Object.entries(data.overview?.status_breakdown || {}).map(([status, count]) => [status, count]),
    ];
    return rows.map(row => row.join(',')).join('\n');
  }

  // For detailed reports
  const headers = [
    'ID', 'Name', 'Category', 'Type', 'Status', 'Completion %', 
    'Priority', 'Complexity', 'Effort Size', 'Business Impact', 
    'Target Date', 'Owner', 'Team Members'
  ];

  const rows = data.features.map((feature: any) => [
    feature.id,
    `"${feature.name}"`,
    feature.category,
    feature.type,
    feature.status,
    feature.completion_percent,
    feature.priority,
    feature.complexity,
    feature.effort?.size || '',
    `"${feature.business_impact || ''}"`,
    feature.dates?.target_completion || '',
    feature.owner?.username || '',
    `"${feature.team?.map((t: any) => `${t.name} (${t.role})`).join('; ') || ''}"`
  ]);

  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
}