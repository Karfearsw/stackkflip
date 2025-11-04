-- FlipStackk Premium Features Database Schema (Simplified)
-- This migration creates all tables and relationships for the premium AI features and credit system

-- =============================================
-- 1. ENHANCE USER TABLE WITH CREDIT SYSTEM
-- =============================================

-- Add credit system fields to existing User table
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS credit_balance INTEGER DEFAULT 100;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS monthly_allocation INTEGER DEFAULT 100;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(20) DEFAULT 'starter';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS last_credit_renewal TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create indexes for credit queries
CREATE INDEX IF NOT EXISTS idx_users_credit_balance ON "User"(credit_balance);
CREATE INDEX IF NOT EXISTS idx_users_subscription_tier ON "User"(subscription_tier);
CREATE INDEX IF NOT EXISTS idx_users_last_renewal ON "User"(last_credit_renewal);

-- =============================================
-- 2. PROPERTIES TABLE FOR WHOLESALER UPLOADS
-- =============================================

CREATE TABLE IF NOT EXISTS premium_properties (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    wholesaler_id TEXT,
    address TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    asking_price DECIMAL(12,2) NOT NULL,
    estimated_value DECIMAL(12,2),
    property_type VARCHAR(50) DEFAULT 'single_family',
    bedrooms INTEGER,
    bathrooms DECIMAL(3,1),
    square_feet INTEGER,
    lot_size DECIMAL(10,2),
    year_built INTEGER,
    condition_rating INTEGER CHECK (condition_rating >= 1 AND condition_rating <= 10),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'sold', 'withdrawn')),
    documents JSONB DEFAULT '[]',
    images JSONB DEFAULT '[]',
    location_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for properties
CREATE INDEX idx_premium_properties_wholesaler_id ON premium_properties(wholesaler_id);
CREATE INDEX idx_premium_properties_status ON premium_properties(status);
CREATE INDEX idx_premium_properties_asking_price ON premium_properties(asking_price);
CREATE INDEX idx_premium_properties_property_type ON premium_properties(property_type);
CREATE INDEX idx_premium_properties_created_at ON premium_properties(created_at DESC);
CREATE INDEX idx_premium_properties_location ON premium_properties USING GIN (location_data);

-- Enable RLS for properties
ALTER TABLE premium_properties ENABLE ROW LEVEL SECURITY;

-- RLS Policies for properties
CREATE POLICY "Users can view active properties" ON premium_properties
    FOR SELECT USING (status = 'active');

CREATE POLICY "Wholesalers can manage their properties" ON premium_properties
    FOR ALL USING (auth.uid()::text = wholesaler_id);

-- =============================================
-- 3. PROPERTY SWIPES TABLE FOR TINDER FEATURE
-- =============================================

CREATE TABLE IF NOT EXISTS property_swipes (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    property_id TEXT,
    action VARCHAR(20) NOT NULL CHECK (action IN ('like', 'dislike', 'super_like')),
    swipe_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, property_id)
);

-- Create indexes for property swipes
CREATE INDEX idx_property_swipes_user_id ON property_swipes(user_id);
CREATE INDEX idx_property_swipes_property_id ON property_swipes(property_id);
CREATE INDEX idx_property_swipes_action ON property_swipes(action);
CREATE INDEX idx_property_swipes_created_at ON property_swipes(created_at DESC);

-- Enable RLS for property swipes
ALTER TABLE property_swipes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for property swipes
CREATE POLICY "Users can manage their own swipes" ON property_swipes
    FOR ALL USING (auth.uid()::text = user_id);

-- =============================================
-- 4. AI ANALYSES TABLE FOR AI FEATURES
-- =============================================

CREATE TABLE IF NOT EXISTS ai_analyses (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    property_id TEXT,
    analysis_type VARCHAR(50) NOT NULL CHECK (analysis_type IN (
        'property_analysis_basic', 
        'property_analysis_comprehensive',
        'market_prediction',
        'deal_scorer',
        'contract_generation',
        'lead_qualification'
    )),
    input_data JSONB NOT NULL DEFAULT '{}',
    results JSONB NOT NULL DEFAULT '{}',
    credit_cost INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for AI analyses
CREATE INDEX idx_ai_analyses_user_id ON ai_analyses(user_id);
CREATE INDEX idx_ai_analyses_property_id ON ai_analyses(property_id);
CREATE INDEX idx_ai_analyses_type ON ai_analyses(analysis_type);
CREATE INDEX idx_ai_analyses_status ON ai_analyses(status);
CREATE INDEX idx_ai_analyses_created_at ON ai_analyses(created_at DESC);

-- Enable RLS for AI analyses
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for AI analyses
CREATE POLICY "Users can view their own analyses" ON ai_analyses
    FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Users can create analyses" ON ai_analyses
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

-- =============================================
-- 5. CREDIT TRANSACTIONS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS credit_transactions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('purchase', 'usage', 'refund', 'allocation', 'bonus')),
    amount INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    feature_used VARCHAR(50),
    reference_id TEXT, -- Can reference ai_analyses.id or other entities
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for credit transactions
CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
CREATE INDEX idx_credit_transactions_reference ON credit_transactions(reference_id);

-- Enable RLS for credit transactions
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit transactions
CREATE POLICY "Users can view their own transactions" ON credit_transactions
    FOR SELECT USING (auth.uid()::text = user_id);

-- =============================================
-- 6. CREDIT PACKAGES TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS credit_packages (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    credit_amount INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    billing_cycle VARCHAR(20) DEFAULT 'one_time' CHECK (billing_cycle IN ('one_time', 'monthly', 'yearly')),
    features JSONB DEFAULT '[]',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for credit packages
CREATE INDEX idx_credit_packages_active ON credit_packages(active);
CREATE INDEX idx_credit_packages_billing_cycle ON credit_packages(billing_cycle);
CREATE INDEX idx_credit_packages_sort_order ON credit_packages(sort_order);

-- Insert initial credit packages
INSERT INTO credit_packages (name, description, credit_amount, price, billing_cycle, features, sort_order) VALUES
('Starter Pack', 'Perfect for trying out AI features', 100, 19.99, 'one_time', '["basic_analysis", "property_swipe"]', 1),
('Power Pack', 'Great for active investors', 500, 79.99, 'one_time', '["comprehensive_analysis", "market_prediction"]', 2),
('Enterprise Pack', 'For serious real estate professionals', 2000, 299.99, 'one_time', '["all_features", "priority_support"]', 3),
('Monthly Starter', 'Monthly subscription with basic features', 200, 29.99, 'monthly', '["basic_analysis", "property_swipe", "basic_reports"]', 4),
('Monthly Pro', 'Monthly subscription with advanced features', 1000, 99.99, 'monthly', '["comprehensive_analysis", "market_prediction", "contract_generation"]', 5),
('Monthly Enterprise', 'Monthly subscription with all features', 5000, 399.99, 'monthly', '["all_features", "priority_support", "custom_integrations"]', 6)
ON CONFLICT DO NOTHING;

-- Enable RLS for credit packages
ALTER TABLE credit_packages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit packages
CREATE POLICY "Anyone can view active packages" ON credit_packages
    FOR SELECT USING (active = true);

-- =============================================
-- 7. PROPERTY MATCHES TABLE FOR MATCHING ALGORITHM
-- =============================================

CREATE TABLE IF NOT EXISTS property_matches (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    property_id TEXT,
    investor_id TEXT,
    match_score DECIMAL(5,2) NOT NULL DEFAULT 0.0 CHECK (match_score >= 0 AND match_score <= 100),
    match_factors JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'negotiating', 'closed', 'rejected')),
    contact_initiated_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(property_id, investor_id)
);

-- Create indexes for property matches
CREATE INDEX idx_property_matches_property_id ON property_matches(property_id);
CREATE INDEX idx_property_matches_investor_id ON property_matches(investor_id);
CREATE INDEX idx_property_matches_score ON property_matches(match_score DESC);
CREATE INDEX idx_property_matches_status ON property_matches(status);
CREATE INDEX idx_property_matches_created_at ON property_matches(created_at DESC);

-- Enable RLS for property matches
ALTER TABLE property_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for property matches
CREATE POLICY "Investors can view their matches" ON property_matches
    FOR SELECT USING (auth.uid()::text = investor_id);

CREATE POLICY "Wholesalers can view matches for their properties" ON property_matches
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM premium_properties 
            WHERE premium_properties.id = property_matches.property_id 
            AND premium_properties.wholesaler_id = auth.uid()::text
        )
    );

CREATE POLICY "System can create matches" ON property_matches
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update their match status" ON property_matches
    FOR UPDATE USING (
        auth.uid()::text = investor_id OR 
        EXISTS (
            SELECT 1 FROM premium_properties 
            WHERE premium_properties.id = property_matches.property_id 
            AND premium_properties.wholesaler_id = auth.uid()::text
        )
    );

-- =============================================
-- 8. USER PREFERENCES TABLE FOR MATCHING ALGORITHM
-- =============================================

CREATE TABLE IF NOT EXISTS user_preferences (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT UNIQUE,
    investment_strategy JSONB DEFAULT '{}',
    location_preferences JSONB DEFAULT '{}',
    property_criteria JSONB DEFAULT '{}',
    budget_range JSONB DEFAULT '{}',
    notification_settings JSONB DEFAULT '{}',
    ai_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for user preferences
CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX idx_user_preferences_investment_strategy ON user_preferences USING GIN (investment_strategy);
CREATE INDEX idx_user_preferences_location ON user_preferences USING GIN (location_preferences);

-- Enable RLS for user preferences
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user preferences
CREATE POLICY "Users can manage their own preferences" ON user_preferences
    FOR ALL USING (auth.uid()::text = user_id);

-- =============================================
-- 9. GRANT PERMISSIONS TO ROLES
-- =============================================

-- Grant permissions to anon role (for public access)
GRANT SELECT ON credit_packages TO anon;

-- Grant permissions to authenticated role
GRANT ALL PRIVILEGES ON "User" TO authenticated;
GRANT ALL PRIVILEGES ON premium_properties TO authenticated;
GRANT ALL PRIVILEGES ON property_swipes TO authenticated;
GRANT ALL PRIVILEGES ON ai_analyses TO authenticated;
GRANT ALL PRIVILEGES ON credit_transactions TO authenticated;
GRANT ALL PRIVILEGES ON property_matches TO authenticated;
GRANT ALL PRIVILEGES ON user_preferences TO authenticated;
GRANT SELECT ON credit_packages TO authenticated;

-- =============================================
-- 10. CREATE FUNCTIONS FOR CREDIT MANAGEMENT
-- =============================================

-- Function to consume credits
CREATE OR REPLACE FUNCTION consume_credits(
    p_user_id TEXT,
    p_amount INTEGER,
    p_feature_used VARCHAR(50),
    p_reference_id TEXT DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_balance INTEGER;
    new_balance INTEGER;
BEGIN
    -- Get current balance
    SELECT credit_balance INTO current_balance
    FROM "User"
    WHERE id = p_user_id;
    
    -- Check if user has enough credits
    IF current_balance < p_amount THEN
        RETURN FALSE;
    END IF;
    
    -- Calculate new balance
    new_balance := current_balance - p_amount;
    
    -- Update user balance
    UPDATE "User"
    SET credit_balance = new_balance
    WHERE id = p_user_id;
    
    -- Record transaction
    INSERT INTO credit_transactions (
        user_id,
        transaction_type,
        amount,
        balance_after,
        feature_used,
        reference_id,
        metadata
    ) VALUES (
        p_user_id,
        'usage',
        -p_amount,
        new_balance,
        p_feature_used,
        p_reference_id,
        p_metadata
    );
    
    RETURN TRUE;
END;
$$;

-- Function to add credits
CREATE OR REPLACE FUNCTION add_credits(
    p_user_id TEXT,
    p_amount INTEGER,
    p_transaction_type VARCHAR(20) DEFAULT 'purchase',
    p_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_balance INTEGER;
    new_balance INTEGER;
BEGIN
    -- Get current balance
    SELECT credit_balance INTO current_balance
    FROM "User"
    WHERE id = p_user_id;
    
    -- Calculate new balance
    new_balance := current_balance + p_amount;
    
    -- Update user balance
    UPDATE "User"
    SET credit_balance = new_balance
    WHERE id = p_user_id;
    
    -- Record transaction
    INSERT INTO credit_transactions (
        user_id,
        transaction_type,
        amount,
        balance_after,
        metadata
    ) VALUES (
        p_user_id,
        p_transaction_type,
        p_amount,
        new_balance,
        p_metadata
    );
    
    RETURN TRUE;
END;
$$;

-- Function to calculate property match score
CREATE OR REPLACE FUNCTION calculate_match_score(
    p_property_id TEXT,
    p_investor_id TEXT
)
RETURNS DECIMAL(5,2)
LANGUAGE plpgsql
AS $$
DECLARE
    match_score DECIMAL(5,2) := 0.0;
    property_data RECORD;
    user_prefs RECORD;
BEGIN
    -- Get property data
    SELECT * INTO property_data
    FROM premium_properties
    WHERE id = p_property_id;
    
    -- Get user preferences
    SELECT * INTO user_prefs
    FROM user_preferences
    WHERE user_id = p_investor_id;
    
    -- Basic scoring algorithm (can be enhanced with ML)
    -- Price range matching (30% weight)
    IF user_prefs.budget_range IS NOT NULL AND 
       user_prefs.budget_range->>'min_price' IS NOT NULL AND
       user_prefs.budget_range->>'max_price' IS NOT NULL THEN
        
        IF property_data.asking_price >= (user_prefs.budget_range->>'min_price')::DECIMAL AND
           property_data.asking_price <= (user_prefs.budget_range->>'max_price')::DECIMAL THEN
            match_score := match_score + 30.0;
        END IF;
    END IF;
    
    -- Property type matching (25% weight)
    IF user_prefs.property_criteria IS NOT NULL AND
       user_prefs.property_criteria->>'preferred_types' IS NOT NULL THEN
        
        IF user_prefs.property_criteria->>'preferred_types' LIKE '%' || property_data.property_type || '%' THEN
            match_score := match_score + 25.0;
        END IF;
    END IF;
    
    -- Location matching (25% weight)
    IF user_prefs.location_preferences IS NOT NULL THEN
        -- Simplified location matching - can be enhanced with geospatial queries
        match_score := match_score + 25.0;
    END IF;
    
    -- Condition and other factors (20% weight)
    IF property_data.condition_rating >= 7 THEN
        match_score := match_score + 20.0;
    ELSIF property_data.condition_rating >= 5 THEN
        match_score := match_score + 10.0;
    END IF;
    
    RETURN LEAST(match_score, 100.0);
END;
$$;

-- =============================================
-- 11. CREATE TRIGGERS FOR AUTOMATIC UPDATES
-- =============================================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables with updated_at column
CREATE TRIGGER update_premium_properties_updated_at BEFORE UPDATE ON premium_properties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_property_matches_updated_at BEFORE UPDATE ON property_matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- 12. CREATE VIEWS FOR ANALYTICS
-- =============================================

-- View for user credit analytics
CREATE OR REPLACE VIEW user_credit_analytics AS
SELECT 
    u.id as user_id,
    u.email,
    u.role,
    u.credit_balance,
    u.monthly_allocation,
    u.subscription_tier,
    COUNT(ct.id) as total_transactions,
    COALESCE(SUM(CASE WHEN ct.transaction_type = 'usage' THEN ABS(ct.amount) ELSE 0 END), 0) as total_credits_used,
    COALESCE(SUM(CASE WHEN ct.transaction_type = 'purchase' THEN ct.amount ELSE 0 END), 0) as total_credits_purchased,
    COUNT(aa.id) as total_ai_analyses
FROM "User" u
LEFT JOIN credit_transactions ct ON u.id = ct.user_id
LEFT JOIN ai_analyses aa ON u.id = aa.user_id
GROUP BY u.id, u.email, u.role, u.credit_balance, u.monthly_allocation, u.subscription_tier;

-- View for property analytics
CREATE OR REPLACE VIEW property_analytics AS
SELECT 
    p.id as property_id,
    p.address,
    p.asking_price,
    p.property_type,
    p.status,
    p.wholesaler_id,
    COUNT(ps.id) as total_swipes,
    COUNT(CASE WHEN ps.action = 'like' THEN 1 END) as likes,
    COUNT(CASE WHEN ps.action = 'super_like' THEN 1 END) as super_likes,
    COUNT(CASE WHEN ps.action = 'dislike' THEN 1 END) as dislikes,
    COUNT(pm.id) as total_matches,
    AVG(pm.match_score) as avg_match_score
FROM premium_properties p
LEFT JOIN property_swipes ps ON p.id = ps.property_id
LEFT JOIN property_matches pm ON p.id = pm.property_id
GROUP BY p.id, p.address, p.asking_price, p.property_type, p.status, p.wholesaler_id;

-- Grant permissions on views
GRANT SELECT ON user_credit_analytics TO authenticated;
GRANT SELECT ON property_analytics TO authenticated;

-- =============================================
-- MIGRATION COMPLETE
-- =============================================

-- Add comment to track migration
COMMENT ON SCHEMA public IS 'FlipStackk Premium Features Schema - Migration 009 completed';