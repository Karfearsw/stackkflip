// Feature Notification System
// Handles email notifications for feature status changes, deadlines, and blockers

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface NotificationData {
  user_id: string;
  feature_id?: string;
  notification_type: string;
  subject: string;
  message: string;
  scheduled_for?: Date;
}

interface FeatureNotification {
  id: string;
  name: string;
  status: string;
  completion_percent: number;
  priority: string;
  target_completion_date?: string;
  owner?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  team_assignments?: Array<{
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
    };
  }>;
}

export class FeatureNotificationService {
  private static instance: FeatureNotificationService;

  public static getInstance(): FeatureNotificationService {
    if (!FeatureNotificationService.instance) {
      FeatureNotificationService.instance = new FeatureNotificationService();
    }
    return FeatureNotificationService.instance;
  }

  /**
   * Send notification when feature status changes
   */
  async notifyStatusChange(
    feature: FeatureNotification,
    oldStatus: string,
    newStatus: string,
    changedBy?: string
  ): Promise<void> {
    try {
      const recipients = await this.getNotificationRecipients(feature.id, 'status_change');
      
      for (const recipient of recipients) {
        const notification: NotificationData = {
          user_id: recipient.user_id,
          feature_id: feature.id,
          notification_type: 'status_change',
          subject: `Feature Status Updated: ${feature.name}`,
          message: this.generateStatusChangeMessage(feature, oldStatus, newStatus, changedBy)
        };

        await this.queueNotification(notification);
      }
    } catch (error) {
      console.error('Error sending status change notification:', error);
    }
  }

  /**
   * Send notification when deadline is approaching
   */
  async notifyDeadlineApproaching(feature: FeatureNotification, daysRemaining: number): Promise<void> {
    try {
      const recipients = await this.getNotificationRecipients(feature.id, 'deadline_approach');
      
      for (const recipient of recipients) {
        const notification: NotificationData = {
          user_id: recipient.user_id,
          feature_id: feature.id,
          notification_type: 'deadline_approach',
          subject: `Deadline Approaching: ${feature.name}`,
          message: this.generateDeadlineMessage(feature, daysRemaining)
        };

        await this.queueNotification(notification);
      }
    } catch (error) {
      console.error('Error sending deadline notification:', error);
    }
  }

  /**
   * Send notification when feature is overdue
   */
  async notifyOverdue(feature: FeatureNotification, daysOverdue: number): Promise<void> {
    try {
      const recipients = await this.getNotificationRecipients(feature.id, 'overdue');
      
      for (const recipient of recipients) {
        const notification: NotificationData = {
          user_id: recipient.user_id,
          feature_id: feature.id,
          notification_type: 'overdue',
          subject: `Feature Overdue: ${feature.name}`,
          message: this.generateOverdueMessage(feature, daysOverdue)
        };

        await this.queueNotification(notification);
      }
    } catch (error) {
      console.error('Error sending overdue notification:', error);
    }
  }

  /**
   * Send notification when blocker is added
   */
  async notifyBlockerAdded(
    feature: FeatureNotification,
    blockerTitle: string,
    blockerSeverity: string
  ): Promise<void> {
    try {
      const recipients = await this.getNotificationRecipients(feature.id, 'blocker_added');
      
      for (const recipient of recipients) {
        const notification: NotificationData = {
          user_id: recipient.user_id,
          feature_id: feature.id,
          notification_type: 'blocker_added',
          subject: `New Blocker Added: ${feature.name}`,
          message: this.generateBlockerMessage(feature, blockerTitle, blockerSeverity)
        };

        await this.queueNotification(notification);
      }
    } catch (error) {
      console.error('Error sending blocker notification:', error);
    }
  }

  /**
   * Send notification when user is assigned to feature
   */
  async notifyAssignment(feature: FeatureNotification, assignedUserId: string, role?: string): Promise<void> {
    try {
      const notification: NotificationData = {
        user_id: assignedUserId,
        feature_id: feature.id,
        notification_type: 'assignment',
        subject: `You've been assigned to: ${feature.name}`,
        message: this.generateAssignmentMessage(feature, role)
      };

      await this.queueNotification(notification);
    } catch (error) {
      console.error('Error sending assignment notification:', error);
    }
  }

  /**
   * Send daily digest of feature updates
   */
  async sendDailyDigest(userId: string): Promise<void> {
    try {
      // Get user's features and recent updates
      const { data: userFeatures } = await supabase
        .from('features')
        .select(`
          *,
          team_assignments!inner(user_id),
          status_history:feature_status_history(*)
        `)
        .eq('team_assignments.user_id', userId)
        .gte('updated_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      if (!userFeatures || userFeatures.length === 0) {
        return; // No updates to report
      }

      const notification: NotificationData = {
        user_id: userId,
        notification_type: 'daily_digest',
        subject: 'Daily Feature Status Digest',
        message: this.generateDailyDigestMessage(userFeatures)
      };

      await this.queueNotification(notification);
    } catch (error) {
      console.error('Error sending daily digest:', error);
    }
  }

  /**
   * Check for upcoming deadlines and send notifications
   */
  async checkUpcomingDeadlines(): Promise<void> {
    try {
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
      const oneWeekFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      // Get features with upcoming deadlines
      const { data: upcomingFeatures } = await supabase
        .from('features')
        .select(`
          *,
          owner:users!features_owner_id_fkey(*),
          team_assignments:feature_team_assignments(
            user:users(*)
          )
        `)
        .lte('target_completion_date', oneWeekFromNow.toISOString())
        .gte('target_completion_date', new Date().toISOString())
        .neq('status', 'Completed');

      if (upcomingFeatures) {
        for (const feature of upcomingFeatures) {
          const targetDate = new Date(feature.target_completion_date);
          const daysRemaining = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          
          if (daysRemaining <= 3) {
            await this.notifyDeadlineApproaching(feature, daysRemaining);
          }
        }
      }
    } catch (error) {
      console.error('Error checking upcoming deadlines:', error);
    }
  }

  /**
   * Check for overdue features and send notifications
   */
  async checkOverdueFeatures(): Promise<void> {
    try {
      const { data: overdueFeatures } = await supabase
        .from('features')
        .select(`
          *,
          owner:users!features_owner_id_fkey(*),
          team_assignments:feature_team_assignments(
            user:users(*)
          )
        `)
        .lt('target_completion_date', new Date().toISOString())
        .neq('status', 'Completed');

      if (overdueFeatures) {
        for (const feature of overdueFeatures) {
          const targetDate = new Date(feature.target_completion_date);
          const daysOverdue = Math.ceil((Date.now() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
          
          await this.notifyOverdue(feature, daysOverdue);
        }
      }
    } catch (error) {
      console.error('Error checking overdue features:', error);
    }
  }

  /**
   * Get notification recipients based on preferences
   */
  private async getNotificationRecipients(
    featureId: string, 
    notificationType: string
  ): Promise<Array<{ user_id: string; email: string }>> {
    try {
      // Get feature owner and team members
      const { data: feature } = await supabase
        .from('features')
        .select(`
          owner_id,
          owner:users!features_owner_id_fkey(id, email),
          team_assignments:feature_team_assignments(
            user:users(id, email)
          )
        `)
        .eq('id', featureId)
        .single();

      if (!feature) return [];

      const recipients: Array<{ user_id: string; email: string }> = [];

      // Add owner
      if (feature.owner) {
        recipients.push({
          user_id: feature.owner.id,
          email: feature.owner.email
        });
      }

      // Add team members
      if (feature.team_assignments) {
        for (const assignment of feature.team_assignments) {
          if (assignment.user && !recipients.find(r => r.user_id === assignment.user.id)) {
            recipients.push({
              user_id: assignment.user.id,
              email: assignment.user.email
            });
          }
        }
      }

      // Filter based on notification preferences
      const filteredRecipients = [];
      for (const recipient of recipients) {
        const { data: preferences } = await supabase
          .from('feature_notification_preferences')
          .select('*')
          .eq('user_id', recipient.user_id)
          .single();

        if (this.shouldNotify(preferences, notificationType)) {
          filteredRecipients.push(recipient);
        }
      }

      return filteredRecipients;
    } catch (error) {
      console.error('Error getting notification recipients:', error);
      return [];
    }
  }

  /**
   * Check if user should be notified based on preferences
   */
  private shouldNotify(preferences: any, notificationType: string): boolean {
    if (!preferences) return true; // Default to notify if no preferences set

    switch (notificationType) {
      case 'status_change':
        return preferences.notify_on_status_change;
      case 'deadline_approach':
        return preferences.notify_on_deadline_approach;
      case 'blocker_added':
        return preferences.notify_on_blocker_added;
      case 'assignment':
        return preferences.notify_on_assignment;
      case 'milestone_completion':
        return preferences.notify_on_milestone_completion;
      default:
        return true;
    }
  }

  /**
   * Queue notification for sending
   */
  private async queueNotification(notification: NotificationData): Promise<void> {
    try {
      await supabase
        .from('feature_notification_queue')
        .insert({
          ...notification,
          scheduled_for: notification.scheduled_for || new Date()
        });
    } catch (error) {
      console.error('Error queueing notification:', error);
    }
  }

  /**
   * Process notification queue and send emails
   */
  async processNotificationQueue(): Promise<void> {
    try {
      const { data: pendingNotifications } = await supabase
        .from('feature_notification_queue')
        .select('*')
        .eq('status', 'pending')
        .lte('scheduled_for', new Date().toISOString())
        .limit(50);

      if (!pendingNotifications) return;

      for (const notification of pendingNotifications) {
        try {
          await this.sendEmail(notification);
          
          // Mark as sent
          await supabase
            .from('feature_notification_queue')
            .update({
              status: 'sent',
              sent_at: new Date().toISOString()
            })
            .eq('id', notification.id);
        } catch (error) {
          console.error('Error sending notification:', error);
          
          // Mark as failed and increment retry count
          await supabase
            .from('feature_notification_queue')
            .update({
              status: 'failed',
              error_message: error instanceof Error ? error.message : 'Unknown error',
              retry_count: notification.retry_count + 1
            })
            .eq('id', notification.id);
        }
      }
    } catch (error) {
      console.error('Error processing notification queue:', error);
    }
  }

  /**
   * Send email notification
   * Note: This is a placeholder. In production, integrate with an email service like:
   * - SendGrid
   * - AWS SES
   * - Resend
   * - Nodemailer with SMTP
   */
  private async sendEmail(notification: any): Promise<void> {
    // Get user email
    const { data: user } = await supabase
      .from('users')
      .select('email, firstName, lastName')
      .eq('id', notification.user_id)
      .single();

    if (!user) throw new Error('User not found');

    // In a real implementation, you would send the email here
    console.log('Sending email notification:', {
      to: user.email,
      subject: notification.subject,
      message: notification.message
    });

    // Example with a hypothetical email service:
    /*
    await emailService.send({
      to: user.email,
      subject: notification.subject,
      html: this.generateEmailHTML(notification, user),
      text: notification.message
    });
    */
  }

  // Message generation methods
  private generateStatusChangeMessage(
    feature: FeatureNotification,
    oldStatus: string,
    newStatus: string,
    changedBy?: string
  ): string {
    return `
      The status of feature "${feature.name}" has been updated from "${oldStatus}" to "${newStatus}".
      
      Current Progress: ${feature.completion_percent}%
      Priority: ${feature.priority}
      ${feature.target_completion_date ? `Target Date: ${new Date(feature.target_completion_date).toLocaleDateString()}` : ''}
      ${changedBy ? `Changed by: ${changedBy}` : ''}
      
      View feature details: ${process.env.NEXT_PUBLIC_APP_URL}/features/${feature.id}
    `;
  }

  private generateDeadlineMessage(feature: FeatureNotification, daysRemaining: number): string {
    return `
      Feature "${feature.name}" is due in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}.
      
      Current Status: ${feature.status}
      Progress: ${feature.completion_percent}%
      Priority: ${feature.priority}
      Target Date: ${feature.target_completion_date ? new Date(feature.target_completion_date).toLocaleDateString() : 'Not set'}
      
      Please review and update the feature status if needed.
      View feature details: ${process.env.NEXT_PUBLIC_APP_URL}/features/${feature.id}
    `;
  }

  private generateOverdueMessage(feature: FeatureNotification, daysOverdue: number): string {
    return `
      Feature "${feature.name}" is ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} overdue.
      
      Current Status: ${feature.status}
      Progress: ${feature.completion_percent}%
      Priority: ${feature.priority}
      Original Target Date: ${feature.target_completion_date ? new Date(feature.target_completion_date).toLocaleDateString() : 'Not set'}
      
      Please update the feature status or adjust the target date.
      View feature details: ${process.env.NEXT_PUBLIC_APP_URL}/features/${feature.id}
    `;
  }

  private generateBlockerMessage(
    feature: FeatureNotification,
    blockerTitle: string,
    blockerSeverity: string
  ): string {
    return `
      A new ${blockerSeverity.toLowerCase()} severity blocker has been added to feature "${feature.name}".
      
      Blocker: ${blockerTitle}
      Severity: ${blockerSeverity}
      Feature Status: ${feature.status}
      Progress: ${feature.completion_percent}%
      
      Please review and address this blocker as soon as possible.
      View feature details: ${process.env.NEXT_PUBLIC_APP_URL}/features/${feature.id}
    `;
  }

  private generateAssignmentMessage(feature: FeatureNotification, role?: string): string {
    return `
      You have been assigned to feature "${feature.name}"${role ? ` as ${role}` : ''}.
      
      Status: ${feature.status}
      Progress: ${feature.completion_percent}%
      Priority: ${feature.priority}
      ${feature.target_completion_date ? `Target Date: ${new Date(feature.target_completion_date).toLocaleDateString()}` : ''}
      
      View feature details: ${process.env.NEXT_PUBLIC_APP_URL}/features/${feature.id}
    `;
  }

  private generateDailyDigestMessage(features: any[]): string {
    const updates = features.map(f => 
      `- ${f.name}: ${f.status} (${f.completion_percent}%)`
    ).join('\n');

    return `
      Here's your daily feature status digest:
      
      ${updates}
      
      View full dashboard: ${process.env.NEXT_PUBLIC_APP_URL}/reports/features
    `;
  }
}

// Export singleton instance
export const featureNotificationService = FeatureNotificationService.getInstance();