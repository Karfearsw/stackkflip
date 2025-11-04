-- Feature Status Tracking System Migration
-- This migration creates tables for comprehensive feature status reporting

-- Create enum types for better data integrity
CREATE TYPE feature_status AS ENUM ('Not Started', 'In Progress', 'Testing', 'Blocked', 'Completed');
CREATE TYPE feature_priority AS ENUM ('Low', 'Medium', 'High', 'Critical');
CREATE TYPE feature_complexity AS ENUM ('Simple', 'Moderate', 'Complex');
CREATE TYPE effort_size AS ENUM ('Small', 'Medium', 'Large', 'Extra Large');
CREATE TYPE milestone_status AS ENUM ('Pending', 'In Progress', 'Completed', 'Cancelled');

-- Main features table
CREATE TABLE features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('feature', 'page', 'api', 'component')),
    status feature_status NOT NULL DEFAULT 'Not Started',
    completion_percent INTEGER NOT NULL DEFAULT 0 CHECK (completion_percent >= 0 AND completion_percent <= 100),
    priority feature_priority NOT NULL DEFAULT 'Medium',
    complexity feature_complexity NOT NULL DEFAULT 'Moderate',
    effort_size effort_size NOT NULL DEFAULT 'Medium',
    effort_estimate VARCHAR(50), -- e.g., "12-20h", "2-3 weeks"
    business_impact TEXT,
    target_completion_date DATE,
    actual_completion_date DATE,
    owner_id UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id)
);

-- Team assignments for features
CREATE TABLE feature_team_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(100), -- e.g., "Lead Developer", "Designer", "QA"
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_by UUID REFERENCES users(id),
    UNIQUE(feature_id, user_id)
);

-- Skills required for features
CREATE TABLE feature_skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    skill_name VARCHAR(100) NOT NULL,
    is_required BOOLEAN DEFAULT true,
    proficiency_level VARCHAR(50) -- e.g., "Beginner", "Intermediate", "Advanced"
);

-- Dependencies between features
CREATE TABLE feature_dependencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    depends_on_feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    dependency_type VARCHAR(50) DEFAULT 'blocks', -- 'blocks', 'enhances', 'requires'
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(feature_id, depends_on_feature_id),
    CHECK (feature_id != depends_on_feature_id) -- Prevent self-dependency
);

-- External dependencies (not other features)
CREATE TABLE feature_external_dependencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    dependency_name VARCHAR(255) NOT NULL,
    dependency_type VARCHAR(100), -- e.g., "API", "Library", "Service", "Approval"
    description TEXT,
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'In Progress', 'Resolved', 'Blocked'
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Blockers and issues
CREATE TABLE feature_blockers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(50) DEFAULT 'Medium', -- 'Low', 'Medium', 'High', 'Critical'
    status VARCHAR(50) DEFAULT 'Open', -- 'Open', 'In Progress', 'Resolved', 'Closed'
    reported_by UUID REFERENCES users(id),
    assigned_to UUID REFERENCES users(id),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Milestones for features
CREATE TABLE feature_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status milestone_status NOT NULL DEFAULT 'Pending',
    target_date DATE,
    completion_date DATE,
    completion_percent INTEGER DEFAULT 0 CHECK (completion_percent >= 0 AND completion_percent <= 100),
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Status change history for audit trail
CREATE TABLE feature_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    old_status feature_status,
    new_status feature_status NOT NULL,
    old_completion_percent INTEGER,
    new_completion_percent INTEGER,
    changed_by UUID REFERENCES users(id),
    change_reason TEXT,
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comments and updates on features
CREATE TABLE feature_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    comment TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false, -- Internal comments vs public updates
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Approvals required for features
CREATE TABLE feature_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
    approval_type VARCHAR(100) NOT NULL, -- e.g., "Product", "Security", "Legal", "Technical"
    required_by VARCHAR(100), -- Role or person who requires this approval
    approved_by UUID REFERENCES users(id),
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'Approved', 'Rejected', 'Not Required'
    notes TEXT,
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    responded_at TIMESTAMP WITH TIME ZONE
);

-- Report generation tracking
CREATE TABLE feature_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(50) NOT NULL, -- 'daily', 'weekly', 'monthly', 'custom'
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    generated_by UUID REFERENCES users(id),
    filters JSONB, -- Store filter criteria used
    total_features INTEGER,
    completed_features INTEGER,
    in_progress_features INTEGER,
    blocked_features INTEGER,
    report_data JSONB, -- Store the actual report data
    file_path VARCHAR(500), -- Path to exported file if applicable
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Email notification preferences
CREATE TABLE feature_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notify_on_status_change BOOLEAN DEFAULT true,
    notify_on_deadline_approach BOOLEAN DEFAULT true,
    notify_on_blocker_added BOOLEAN DEFAULT true,
    notify_on_assignment BOOLEAN DEFAULT true,
    notify_on_milestone_completion BOOLEAN DEFAULT false,
    deadline_notification_days INTEGER DEFAULT 3, -- Days before deadline to notify
    email_frequency VARCHAR(50) DEFAULT 'immediate', -- 'immediate', 'daily', 'weekly'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Notification queue for email sending
CREATE TABLE feature_notification_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    feature_id UUID REFERENCES features(id),
    notification_type VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'failed'
    scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_features_status ON features(status);
CREATE INDEX idx_features_priority ON features(priority);
CREATE INDEX idx_features_owner ON features(owner_id);
CREATE INDEX idx_features_target_date ON features(target_completion_date);
CREATE INDEX idx_features_updated_at ON features(updated_at);
CREATE INDEX idx_feature_team_assignments_feature ON feature_team_assignments(feature_id);
CREATE INDEX idx_feature_team_assignments_user ON feature_team_assignments(user_id);
CREATE INDEX idx_feature_dependencies_feature ON feature_dependencies(feature_id);
CREATE INDEX idx_feature_dependencies_depends_on ON feature_dependencies(depends_on_feature_id);
CREATE INDEX idx_feature_blockers_feature ON feature_blockers(feature_id);
CREATE INDEX idx_feature_blockers_status ON feature_blockers(status);
CREATE INDEX idx_feature_milestones_feature ON feature_milestones(feature_id);
CREATE INDEX idx_feature_status_history_feature ON feature_status_history(feature_id);
CREATE INDEX idx_feature_comments_feature ON feature_comments(feature_id);
CREATE INDEX idx_feature_approvals_feature ON feature_approvals(feature_id);
CREATE INDEX idx_notification_queue_status ON feature_notification_queue(status);
CREATE INDEX idx_notification_queue_scheduled ON feature_notification_queue(scheduled_for);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_features_updated_at BEFORE UPDATE ON features FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_feature_blockers_updated_at BEFORE UPDATE ON feature_blockers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_feature_milestones_updated_at BEFORE UPDATE ON feature_milestones FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_feature_comments_updated_at BEFORE UPDATE ON feature_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_preferences_updated_at BEFORE UPDATE ON feature_notification_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for status change history
CREATE OR REPLACE FUNCTION log_feature_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status != NEW.status OR OLD.completion_percent != NEW.completion_percent THEN
        INSERT INTO feature_status_history (
            feature_id, 
            old_status, 
            new_status, 
            old_completion_percent, 
            new_completion_percent,
            changed_by
        ) VALUES (
            NEW.id, 
            OLD.status, 
            NEW.status, 
            OLD.completion_percent, 
            NEW.completion_percent,
            NEW.updated_by
        );
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER log_feature_status_change_trigger 
    AFTER UPDATE ON features 
    FOR EACH ROW 
    EXECUTE FUNCTION log_feature_status_change();

-- Grant permissions (adjust based on your RLS policies)
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Add RLS policies (basic examples - customize based on your needs)
ALTER TABLE features ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_team_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_external_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_notification_queue ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (customize based on your authentication system)
CREATE POLICY "Users can view all features" ON features FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert features" ON features FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Users can update features" ON features FOR UPDATE TO authenticated USING (true);

-- Add similar policies for other tables as needed
CREATE POLICY "Users can manage team assignments" ON feature_team_assignments FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage skills" ON feature_skills FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage dependencies" ON feature_dependencies FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage external dependencies" ON feature_external_dependencies FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage blockers" ON feature_blockers FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage milestones" ON feature_milestones FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can view status history" ON feature_status_history FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage comments" ON feature_comments FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can manage approvals" ON feature_approvals FOR ALL TO authenticated USING (true);
CREATE POLICY "Users can view reports" ON feature_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage their notification preferences" ON feature_notification_preferences FOR ALL TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can view their notifications" ON feature_notification_queue FOR SELECT TO authenticated USING (user_id = auth.uid());