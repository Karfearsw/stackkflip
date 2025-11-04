import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { featureNotificationService } from '@/lib/feature-notifications';
import { pdfExportService } from '@/lib/pdf-export';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// POST /api/features/automation - Handle automated tasks
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const authHeader = request.headers.get('authorization');

    // Verify automation token (in production, use a proper authentication mechanism)
    if (authHeader !== `Bearer ${process.env.AUTOMATION_TOKEN}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    switch (action) {
      case 'daily_reports':
        await generateDailyReports();
        return NextResponse.json({ message: 'Daily reports generated successfully' });

      case 'check_deadlines':
        await featureNotificationService.checkUpcomingDeadlines();
        return NextResponse.json({ message: 'Deadline checks completed' });

      case 'check_overdue':
        await featureNotificationService.checkOverdueFeatures();
        return NextResponse.json({ message: 'Overdue checks completed' });

      case 'process_notifications':
        await featureNotificationService.processNotificationQueue();
        return NextResponse.json({ message: 'Notifications processed' });

      case 'daily_digest':
        await sendDailyDigests();
        return NextResponse.json({ message: 'Daily digests sent' });

      case 'weekly_summary':
        await generateWeeklySummary();
        return NextResponse.json({ message: 'Weekly summary generated' });

      case 'cleanup_old_reports':
        await cleanupOldReports();
        return NextResponse.json({ message: 'Old reports cleaned up' });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Automation error:', error);
    return NextResponse.json({ 
      error: 'Automation task failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}

// GET /api/features/automation - Get automation status and schedules
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    switch (type) {
      case 'status':
        return NextResponse.json(await getAutomationStatus());
      
      case 'schedules':
        return NextResponse.json(await getAutomationSchedules());
      
      case 'recent_reports':
        return NextResponse.json(await getRecentReports());
      
      default:
        return NextResponse.json({
          status: 'active',
          last_run: new Date().toISOString(),
          available_actions: [
            'daily_reports',
            'check_deadlines', 
            'check_overdue',
            'process_notifications',
            'daily_digest',
            'weekly_summary',
            'cleanup_old_reports'
          ]
        });
    }
  } catch (error) {
    console.error('Error getting automation info:', error);
    return NextResponse.json({ error: 'Failed to get automation info' }, { status: 500 });
  }
}

async function generateDailyReports(): Promise<void> {
  try {
    console.log('Generating daily reports...');

    // Get all features for the daily report
    const { data: features, error } = await supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName, email),
        team_assignments:feature_team_assignments(
          id,
          role,
          user:users(id, username, firstName, lastName, email)
        ),
        blockers:feature_blockers(id, title, severity, status),
        milestones:feature_milestones(id, title, status, target_date, completion_percent)
      `);

    if (error) {
      throw new Error(`Failed to fetch features: ${error.message}`);
    }

    if (!features || features.length === 0) {
      console.log('No features found for daily report');
      return;
    }

    // Generate summary report
    const reportData = {
      report_type: 'daily_summary',
      generated_at: new Date().toISOString(),
      total_features: features.length,
      completed_features: features.filter(f => f.status === 'Completed').length,
      in_progress_features: features.filter(f => f.status === 'In Progress').length,
      blocked_features: features.filter(f => f.status === 'Blocked').length,
      report_data: {
        features: features.map(f => ({
          id: f.id,
          name: f.name,
          status: f.status,
          completion_percent: f.completion_percent,
          priority: f.priority,
          target_completion_date: f.target_completion_date,
          blockers_count: f.blockers?.length || 0,
          team_size: f.team_assignments?.length || 0
        })),
        metrics: calculateDailyMetrics(features)
      }
    };

    // Store the report
    const { data: reportRecord, error: reportError } = await supabase
      .from('feature_reports')
      .insert(reportData)
      .select()
      .single();

    if (reportError) {
      throw new Error(`Failed to store report: ${reportError.message}`);
    }

    console.log(`Daily report generated with ID: ${reportRecord.id}`);

    // Send email notifications to stakeholders
    await notifyStakeholders(reportRecord);

  } catch (error) {
    console.error('Error generating daily reports:', error);
    throw error;
  }
}

async function sendDailyDigests(): Promise<void> {
  try {
    console.log('Sending daily digests...');

    // Get all users who want daily digests
    const { data: users, error } = await supabase
      .from('feature_notification_preferences')
      .select(`
        user_id,
        user:users(id, email, firstName, lastName)
      `)
      .eq('email_frequency', 'daily');

    if (error) {
      throw new Error(`Failed to fetch users: ${error.message}`);
    }

    if (!users || users.length === 0) {
      console.log('No users configured for daily digests');
      return;
    }

    // Send digest to each user
    for (const userPref of users) {
      if (userPref.user) {
        await featureNotificationService.sendDailyDigest(userPref.user.id);
      }
    }

    console.log(`Daily digests sent to ${users.length} users`);
  } catch (error) {
    console.error('Error sending daily digests:', error);
    throw error;
  }
}

async function generateWeeklySummary(): Promise<void> {
  try {
    console.log('Generating weekly summary...');

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Get features updated in the last week
    const { data: recentFeatures, error } = await supabase
      .from('features')
      .select(`
        *,
        owner:users!features_owner_id_fkey(id, username, firstName, lastName),
        status_history:feature_status_history(*)
      `)
      .gte('updated_at', oneWeekAgo.toISOString());

    if (error) {
      throw new Error(`Failed to fetch recent features: ${error.message}`);
    }

    // Get completion statistics for the week
    const completedThisWeek = recentFeatures?.filter(f => 
      f.status === 'Completed' && 
      new Date(f.updated_at) >= oneWeekAgo
    ).length || 0;

    const weeklyData = {
      report_type: 'weekly_summary',
      generated_at: new Date().toISOString(),
      period_start: oneWeekAgo.toISOString(),
      period_end: new Date().toISOString(),
      total_features: recentFeatures?.length || 0,
      completed_features: completedThisWeek,
      report_data: {
        weekly_metrics: {
          features_updated: recentFeatures?.length || 0,
          features_completed: completedThisWeek,
          status_changes: recentFeatures?.reduce((acc, f) => acc + (f.status_history?.length || 0), 0) || 0
        },
        top_performers: getTopPerformers(recentFeatures || []),
        blocked_features: recentFeatures?.filter(f => f.status === 'Blocked') || []
      }
    };

    // Store weekly summary
    await supabase
      .from('feature_reports')
      .insert(weeklyData);

    console.log('Weekly summary generated successfully');
  } catch (error) {
    console.error('Error generating weekly summary:', error);
    throw error;
  }
}

async function cleanupOldReports(): Promise<void> {
  try {
    console.log('Cleaning up old reports...');

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Delete reports older than 30 days
    const { error } = await supabase
      .from('feature_reports')
      .delete()
      .lt('generated_at', thirtyDaysAgo.toISOString());

    if (error) {
      throw new Error(`Failed to cleanup reports: ${error.message}`);
    }

    // Cleanup old notifications
    const { error: notificationError } = await supabase
      .from('feature_notification_queue')
      .delete()
      .eq('status', 'sent')
      .lt('sent_at', thirtyDaysAgo.toISOString());

    if (notificationError) {
      console.warn('Failed to cleanup old notifications:', notificationError.message);
    }

    console.log('Old reports cleaned up successfully');
  } catch (error) {
    console.error('Error cleaning up old reports:', error);
    throw error;
  }
}

async function getAutomationStatus(): Promise<any> {
  try {
    // Get recent automation runs
    const { data: recentReports } = await supabase
      .from('feature_reports')
      .select('report_type, generated_at')
      .order('generated_at', { ascending: false })
      .limit(10);

    // Get pending notifications
    const { data: pendingNotifications, count: pendingCount } = await supabase
      .from('feature_notification_queue')
      .select('*', { count: 'exact' })
      .eq('status', 'pending');

    // Get failed notifications
    const { data: failedNotifications, count: failedCount } = await supabase
      .from('feature_notification_queue')
      .select('*', { count: 'exact' })
      .eq('status', 'failed');

    return {
      status: 'active',
      last_daily_report: recentReports?.find(r => r.report_type === 'daily_summary')?.generated_at,
      last_weekly_report: recentReports?.find(r => r.report_type === 'weekly_summary')?.generated_at,
      pending_notifications: pendingCount || 0,
      failed_notifications: failedCount || 0,
      recent_reports: recentReports?.slice(0, 5) || []
    };
  } catch (error) {
    console.error('Error getting automation status:', error);
    return { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function getAutomationSchedules(): Promise<any> {
  return {
    daily_reports: {
      schedule: '0 9 * * *', // 9 AM daily
      description: 'Generate daily feature status reports',
      enabled: true
    },
    check_deadlines: {
      schedule: '0 8,14,18 * * *', // 8 AM, 2 PM, 6 PM daily
      description: 'Check for upcoming deadlines',
      enabled: true
    },
    check_overdue: {
      schedule: '0 10 * * *', // 10 AM daily
      description: 'Check for overdue features',
      enabled: true
    },
    process_notifications: {
      schedule: '*/15 * * * *', // Every 15 minutes
      description: 'Process notification queue',
      enabled: true
    },
    daily_digest: {
      schedule: '0 17 * * *', // 5 PM daily
      description: 'Send daily digest emails',
      enabled: true
    },
    weekly_summary: {
      schedule: '0 9 * * 1', // 9 AM on Mondays
      description: 'Generate weekly summary reports',
      enabled: true
    },
    cleanup_old_reports: {
      schedule: '0 2 * * 0', // 2 AM on Sundays
      description: 'Clean up old reports and notifications',
      enabled: true
    }
  };
}

async function getRecentReports(): Promise<any> {
  try {
    const { data: reports } = await supabase
      .from('feature_reports')
      .select('*')
      .order('generated_at', { ascending: false })
      .limit(20);

    return { reports: reports || [] };
  } catch (error) {
    console.error('Error getting recent reports:', error);
    return { reports: [], error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

function calculateDailyMetrics(features: any[]): any {
  const total = features.length;
  const completed = features.filter(f => f.status === 'Completed').length;
  const inProgress = features.filter(f => f.status === 'In Progress').length;
  const blocked = features.filter(f => f.status === 'Blocked').length;
  const notStarted = features.filter(f => f.status === 'Not Started').length;

  const avgCompletion = total > 0 
    ? features.reduce((sum, f) => sum + f.completion_percent, 0) / total 
    : 0;

  const overdue = features.filter(f => 
    f.target_completion_date && 
    new Date(f.target_completion_date) < new Date() && 
    f.status !== 'Completed'
  ).length;

  const highPriority = features.filter(f => f.priority === 'High' || f.priority === 'Critical').length;

  return {
    total,
    completed,
    inProgress,
    blocked,
    notStarted,
    avgCompletion: Math.round(avgCompletion * 100) / 100,
    overdue,
    highPriority,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
  };
}

function getTopPerformers(features: any[]): any[] {
  // Group features by owner and calculate completion rates
  const ownerStats = features.reduce((acc, feature) => {
    if (feature.owner) {
      const ownerId = feature.owner.id;
      if (!acc[ownerId]) {
        acc[ownerId] = {
          owner: feature.owner,
          total: 0,
          completed: 0,
          avgCompletion: 0
        };
      }
      acc[ownerId].total++;
      if (feature.status === 'Completed') {
        acc[ownerId].completed++;
      }
      acc[ownerId].avgCompletion += feature.completion_percent;
    }
    return acc;
  }, {});

  // Calculate final averages and sort by performance
  return Object.values(ownerStats)
    .map((stats: any) => ({
      ...stats,
      avgCompletion: stats.total > 0 ? Math.round(stats.avgCompletion / stats.total) : 0,
      completionRate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
    }))
    .sort((a: any, b: any) => b.completionRate - a.completionRate)
    .slice(0, 5);
}

async function notifyStakeholders(report: any): Promise<void> {
  try {
    // Get users who should receive daily reports
    const { data: stakeholders } = await supabase
      .from('users')
      .select('id, email, firstName, lastName')
      .eq('role', 'ADMIN'); // Or however you identify stakeholders

    if (!stakeholders) return;

    for (const stakeholder of stakeholders) {
      await featureNotificationService.queueNotification({
        user_id: stakeholder.id,
        notification_type: 'daily_report',
        subject: 'Daily Feature Status Report',
        message: `
          Daily feature status report has been generated.
          
          Total Features: ${report.total_features}
          Completed: ${report.completed_features}
          In Progress: ${report.in_progress_features}
          Blocked: ${report.blocked_features}
          
          View full report: ${process.env.NEXT_PUBLIC_APP_URL}/reports/features
        `
      });
    }
  } catch (error) {
    console.error('Error notifying stakeholders:', error);
  }
}