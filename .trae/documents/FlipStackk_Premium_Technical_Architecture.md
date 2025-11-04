# FlipStackk Premium AI Features & Credit System
## Technical Architecture Document

---

## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Next.js API Routes]
    C --> D[Credit Management Service]
    C --> E[AI Services Layer]
    C --> F[Property Matching Engine]
    C --> G[Supabase Database]
    
    E --> H[OpenAI GPT-4 API]
    E --> I[Property Analysis AI]
    E --> J[Market Prediction AI]
    E --> K[Document Generation AI]
    
    F --> L[Redis Cache]
    F --> M[Matching Algorithm]
    
    C --> N[External APIs]
    N --> O[MLS Integration]
    N --> P[Market Data APIs]
    N --> Q[Document Services]
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "API Layer"
        C
        D
        F
    end
    
    subgraph "AI Services"
        E
        H
        I
        J
        K
    end
    
    subgraph "Data Layer"
        G
        L
    end
    
    subgraph "External Services"
        N
        O
        P
        Q
    end
```

## 2. Technology Description

- **Frontend**: React@18 + Next.js@14 + TypeScript + Tailwind CSS + Framer Motion
- **Backend**: Next.js API Routes + Supabase Edge Functions
- **Database**: Supabase (PostgreSQL) + Redis for caching
- **AI Services**: OpenAI GPT-4, Custom ML models for property analysis
- **Authentication**: Supabase Auth with role-based access control
- **File Storage**: Supabase Storage for documents and images
- **Payment Processing**: Stripe for credit purchases and subscriptions
- **Real-time Features**: Supabase Realtime for live notifications
- **Deployment**: Vercel for frontend, Supabase for backend services

## 3. Route Definitions

| Route | Purpose | Authentication Required |
|-------|---------|------------------------|
| /dashboard | Main dashboard with credit balance and quick actions | Yes |
| /credits | Credit management, purchase, and usage analytics | Yes |
| /property-swipe | Tinder-style property browsing interface | Yes (Investor) |
| /ai-analyzer | AI-powered property analysis tool | Yes |
| /market-predictor | AI market trend analysis and predictions | Yes |
| /deal-scorer | Investment opportunity ranking system | Yes |
| /contract-generator | AI-powered legal document generation | Yes |
| /lead-qualifier | AI lead scoring and qualification | Yes |
| /wholesaler-portal | Property upload and investor matching | Yes (Wholesaler) |
| /analytics | Performance tracking and insights | Yes |
| /settings | User preferences and account management | Yes |
| /billing | Subscription and payment management | Yes |

## 4. API Definitions

### 4.1 Credit Management API

**Get Credit Balance**
```
GET /api/credits/balance
```

Response:
| Param Name | Param Type | Description |
|-----------|------------|-------------|
| balance | number | Current credit balance |
| monthly_allocation | number | Monthly credit allocation |
| usage_this_month | number | Credits used this month |
| next_renewal | string | Next renewal date |

**Consume Credits**
```
POST /api/credits/consume
```

Request:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| feature_type | string | true | Type of feature using credits |
| credit_cost | number | true | Number of credits to consume |
| metadata | object | false | Additional usage metadata |

### 4.2 AI Services API

**Property Analysis**
```
POST /api/ai/property-analysis
```

Request:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| property_address | string | true | Property address |
| property_details | object | true | Property specifications |
| analysis_type | string | true | Type of analysis (basic/comprehensive) |

Response:
| Param Name | Param Type | Description |
|-----------|------------|-------------|
| analysis_id | string | Unique analysis identifier |
| roi_projection | object | ROI calculations and projections |
| risk_assessment | object | Risk factors and scores |
| comparable_properties | array | Similar properties data |
| recommendations | array | Investment recommendations |
| credit_cost | number | Credits consumed for analysis |

**Market Prediction**
```
POST /api/ai/market-prediction
```

Request:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| location | string | true | Target market location |
| property_type | string | true | Type of property |
| time_horizon | string | true | Prediction timeframe |

### 4.3 Property Swipe API

**Get Properties for Swipe**
```
GET /api/swipe/properties
```

Query Parameters:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| user_id | string | true | Investor user ID |
| limit | number | false | Number of properties to return |
| filters | object | false | Property filters |

**Record Swipe Action**
```
POST /api/swipe/action
```

Request:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| property_id | string | true | Property identifier |
| action | string | true | Swipe action (like/dislike/super_like) |
| user_id | string | true | Investor user ID |

### 4.4 Wholesaler API

**Upload Property**
```
POST /api/wholesaler/properties
```

Request:
| Param Name | Param Type | isRequired | Description |
|-----------|------------|------------|-------------|
| property_details | object | true | Complete property information |
| contract_documents | array | true | Contract files |
| asking_price | number | true | Property asking price |
| wholesaler_id | string | true | Wholesaler user ID |

## 5. Server Architecture Diagram

```mermaid
graph TD
    A[Client Request] --> B[Next.js API Routes]
    B --> C[Authentication Middleware]
    C --> D[Credit Validation Layer]
    D --> E[Business Logic Layer]
    
    E --> F[AI Services Controller]
    E --> G[Property Management Controller]
    E --> H[Credit Management Controller]
    E --> I[User Management Controller]
    
    F --> J[OpenAI Integration]
    F --> K[Custom ML Models]
    
    G --> L[Property Matching Engine]
    G --> M[MLS Integration]
    
    H --> N[Stripe Integration]
    H --> O[Usage Analytics]
    
    I --> P[Supabase Auth]
    
    subgraph "API Layer"
        B
        C
        D
    end
    
    subgraph "Business Logic"
        E
        F
        G
        H
        I
    end
    
    subgraph "External Services"
        J
        K
        L
        M
        N
        O
        P
    end
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ CREDIT_TRANSACTIONS : has
    USERS ||--o{ PROPERTY_SWIPES : performs
    USERS ||--o{ AI_ANALYSES : requests
    USERS ||--o{ PROPERTIES : uploads
    
    PROPERTIES ||--o{ PROPERTY_SWIPES : receives
    PROPERTIES ||--o{ AI_ANALYSES : analyzed_by
    PROPERTIES ||--o{ PROPERTY_MATCHES : matched_in
    
    CREDIT_PACKAGES ||--o{ CREDIT_TRANSACTIONS : purchased_as
    
    USERS {
        uuid id PK
        string email
        string role
        jsonb preferences
        integer credit_balance
        integer monthly_allocation
        timestamp created_at
        timestamp updated_at
    }
    
    PROPERTIES {
        uuid id PK
        uuid wholesaler_id FK
        string address
        jsonb details
        decimal asking_price
        string status
        jsonb documents
        timestamp created_at
        timestamp updated_at
    }
    
    PROPERTY_SWIPES {
        uuid id PK
        uuid user_id FK
        uuid property_id FK
        string action
        timestamp created_at
    }
    
    AI_ANALYSES {
        uuid id PK
        uuid user_id FK
        uuid property_id FK
        string analysis_type
        jsonb results
        integer credit_cost
        timestamp created_at
    }
    
    CREDIT_TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        string transaction_type
        integer amount
        string feature_used
        jsonb metadata
        timestamp created_at
    }
    
    CREDIT_PACKAGES {
        uuid id PK
        string name
        integer credit_amount
        decimal price
        string billing_cycle
        boolean active
    }
    
    PROPERTY_MATCHES {
        uuid id PK
        uuid property_id FK
        uuid investor_id FK
        decimal match_score
        string status
        timestamp created_at
    }
```

### 6.2 Data Definition Language

**Users Table (Enhanced)**
```sql
-- Extend existing users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS credit_balance INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_allocation INTEGER DEFAULT 100;
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(20) DEFAULT 'starter';

-- Create index for credit queries
CREATE INDEX IF NOT EXISTS idx_users_credit_balance ON users(credit_balance);
CREATE INDEX IF NOT EXISTS idx_users_subscription_tier ON users(subscription_tier);
```

**Properties Table**
```sql
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wholesaler_id UUID REFERENCES users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    asking_price DECIMAL(12,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'sold', 'withdrawn')),
    documents JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_properties_wholesaler_id ON properties(wholesaler_id);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_asking_price ON properties(asking_price);
CREATE INDEX idx_properties_created_at ON properties(created_at DESC);

-- Enable RLS
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view active properties" ON properties
    FOR SELECT USING (status = 'active');

CREATE POLICY "Wholesalers can manage their properties" ON properties
    FOR ALL USING (auth.uid() = wholesaler_id);
```

**Property Swipes Table**
```sql
CREATE TABLE property_swipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL CHECK (action IN ('like', 'dislike', 'super_like')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, property_id)
);

-- Create indexes
CREATE INDEX idx_property_swipes_user_id ON property_swipes(user_id);
CREATE INDEX idx_property_swipes_property_id ON property_swipes(property_id);
CREATE INDEX idx_property_swipes_action ON property_swipes(action);

-- Enable RLS
ALTER TABLE property_swipes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own swipes" ON property_swipes
    FOR ALL USING (auth.uid() = user_id);
```

**AI Analyses Table**
```sql
CREATE TABLE ai_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
    analysis_type VARCHAR(50) NOT NULL,
    results JSONB NOT NULL DEFAULT '{}',
    credit_cost INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_ai_analyses_user_id ON ai_analyses(user_id);
CREATE INDEX idx_ai_analyses_property_id ON ai_analyses(property_id);
CREATE INDEX idx_ai_analyses_type ON ai_analyses(analysis_type);
CREATE INDEX idx_ai_analyses_created_at ON ai_analyses(created_at DESC);

-- Enable RLS
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own analyses" ON ai_analyses
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create analyses" ON ai_analyses
    FOR INSERT WITH CHECK (auth.uid() = user_id);
```

**Credit Transactions Table**
```sql
CREATE TABLE credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('purchase', 'usage', 'refund', 'allocation')),
    amount INTEGER NOT NULL,
    feature_used VARCHAR(50),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);

-- Enable RLS
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own transactions" ON credit_transactions
    FOR SELECT USING (auth.uid() = user_id);
```

**Credit Packages Table**
```sql
CREATE TABLE credit_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    credit_amount INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    billing_cycle VARCHAR(20) DEFAULT 'one_time' CHECK (billing_cycle IN ('one_time', 'monthly', 'yearly')),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert initial credit packages
INSERT INTO credit_packages (name, credit_amount, price, billing_cycle) VALUES
('Starter Pack', 100, 19.99, 'one_time'),
('Power Pack', 500, 79.99, 'one_time'),
('Enterprise Pack', 2000, 299.99, 'one_time'),
('Monthly Starter', 200, 29.99, 'monthly'),
('Monthly Pro', 1000, 99.99, 'monthly'),
('Monthly Enterprise', 5000, 399.99, 'monthly');

-- Enable RLS
ALTER TABLE credit_packages ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view active packages" ON credit_packages
    FOR SELECT USING (active = true);
```

**Property Matches Table**
```sql
CREATE TABLE property_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    investor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    match_score DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'negotiating', 'closed', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_property_matches_property_id ON property_matches(property_id);
CREATE INDEX idx_property_matches_investor_id ON property_matches(investor_id);
CREATE INDEX idx_property_matches_score ON property_matches(match_score DESC);
CREATE INDEX idx_property_matches_status ON property_matches(status);

-- Enable RLS
ALTER TABLE property_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Investors can view their matches" ON property_matches
    FOR SELECT USING (auth.uid() = investor_id);

CREATE POLICY "Wholesalers can view matches for their properties" ON property_matches
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM properties 
            WHERE properties.id = property_matches.property_id 
            AND properties.wholesaler_id = auth.uid()
        )
    );
```

## 7. Credit System Implementation

### 7.1 Credit Consumption Logic
```typescript
interface CreditCost {
  PROPERTY_ANALYSIS_BASIC: 10;
  PROPERTY_ANALYSIS_COMPREHENSIVE: 25;
  MARKET_REPORT_BASIC: 15;
  MARKET_REPORT_DETAILED: 30;
  DEAL_SCORER: 5;
  CONTRACT_GENERATION: 20;
  LEAD_QUALIFICATION: 3;
  API_CALL: 1;
}
```

### 7.2 Subscription Tiers
```typescript
interface SubscriptionTier {
  STARTER: {
    monthly_credits: 100;
    price: 97;
    features: ['basic_analysis', 'property_swipe', 'basic_reports'];
  };
  PRO: {
    monthly_credits: 500;
    price: 297;
    features: ['comprehensive_analysis', 'market_prediction', 'contract_generation'];
  };
  ENTERPRISE: {
    monthly_credits: -1; // Unlimited
    price: 597;
    features: ['all_features', 'priority_support', 'custom_integrations'];
  };
}
```

---

*This technical architecture document provides the foundation for implementing FlipStackk's premium AI-powered features with a robust credit system and innovative property matching capabilities.*