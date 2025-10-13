# Codebase Guide - File Organization & Navigation

> Purpose: Fast path to the code that powers the two core features – news feed creation and email sharing – followed by broader navigation of the repo.

## 🚀 Core Features Quick Reference

### Feeds (Primary)
- Services: `app/services/feedService.js`, `app/services/googleNewsService.js`, `app/services/rssService.js`
- API Routes: `app/api/feeds/route.js`, `app/api/google-news/route.js`, `app/api/rss/route.js`
- Models: `app/models/Feed.js`, `app/models/Article.js`
- Utilities: `app/utils/googleQueryBuilder.js`, `app/utils/keywordsFilter.js`
- Components: `app/components/FeedForm.js`, `app/components/FeedEditForm.js`, `app/components/ArticleList.js`
- Pages: `app/feeds/*` (list, create, edit, detail)

### Email Sharing (Secondary, Core Collaboration)
- Services: `app/services/emailService.js`, `app/services/sharingService.js`
- API Routes: `app/api/email/*`
- Components: `app/components/EmailShareModal.js`, `app/components/EmailHistory.js`
- Docs: `EMAIL_SHARING_README.md`, `EMAIL_CONFIG.md`

—

## 📁 Root Directory Structure

```
unicorn_achat/
├── .cursor/              # Cursor IDE rules and configurations
├── __tests__/            # Jest unit tests
├── app/                  # Next.js App Router (main application code)
├── lib/                  # Shared utilities (legacy, prefer app/lib)
├── models/               # Mongoose models (legacy, prefer app/models)
├── public/               # Static assets
├── scripts/              # Utility scripts
├── tests/                # Additional test files
├── *.md                  # Documentation files
├── *.js                  # Configuration files
└── package.json          # Dependencies and scripts
```

## 🎯 App Directory (Main Application)

### `/app` - Next.js App Router Root

The `app/` directory follows Next.js 14 App Router conventions:

#### Core Files
- `layout.js` - Root layout wrapper for all pages
- `page.js` - Homepage
- `globals.css` - Global styles and Tailwind imports

#### `/app/api` - API Routes (Feeds and Email first)

All backend endpoints following REST conventions:

```
api/
├── feeds/               # Feed management (primary)
│   ├── route.js         # GET, POST /api/feeds
│   └── [id]/            # GET, PUT, DELETE /api/feeds/:id
├── google-news/         # Google News integration (primary)
├── rss/                 # RSS feed parsing (primary)
├── email/               # Email functionality (secondary core)
├── auth/                 # Authentication endpoints
│   ├── login/           # POST /api/auth/login
│   ├── logout/          # POST /api/auth/logout
│   ├── signup/          # POST /api/auth/signup
│   └── me/              # GET /api/auth/me
├── collections/         # Collection management (tertiary)
├── teams/               # Team management
├── user/                # User management
├── email/               # Email functionality
├── google-news/         # Google News integration
├── rss/                 # RSS feed parsing
├── dashboard/           # Dashboard data
└── stripe/              # Payment integration
```

**Pattern**: Each folder contains `route.js` with HTTP method exports (GET, POST, PUT, DELETE)

#### `/app/components` - React Components (Feeds and Email first)

Organized by feature and type:

```
components/
├── ui/                  # Reusable UI primitives (shadcn/ui)
│   ├── button.jsx
│   ├── dialog.js
│   ├── input.jsx
│   ├── card.js
│   └── ...
├── FeedForm.js          # Feed creation form (primary)
├── FeedEditForm.js      # Feed editing form (primary)
├── ArticleList.js       # Article display (primary)
├── EmailShareModal.js   # Email sharing dialog (secondary core)
├── admin/               # Admin panel components (tertiary)
│   ├── DataTable.js
│   ├── Charts.js
│   └── FormModal.js
├── dashboard/           # Dashboard widgets (tertiary)
│   ├── StatsCards.js
│   ├── ExecutiveKPICards.js
│   └── FeedsChart.js
├── mobile/              # Mobile-specific components
│   ├── Drawer.js
│   └── BottomBar.js
├── ArticleDetail.js     # Article detail view
├── CollectionsList.js   # Collections display (tertiary)
├── BookmarkList.js      # Bookmarks display (tertiary)
├── UserSettings.js      # User settings panel
├── Sidebar.js           # Main navigation sidebar
├── PremiumSidebar.js    # Premium version sidebar
└── ...
```

**Naming Convention**: PascalCase, descriptive names indicating purpose

#### `/app/contexts` - React Contexts

```
contexts/
└── ReadArticlesContext.js  # Tracks read articles state
```

**Purpose**: Global state management using React Context API

#### `/app/hooks` - Custom React Hooks (Feeds first)

```
hooks/
├── useGoogleNews.js        # Google News data fetching
├── useAdvancedGoogleNews.js # Advanced Google News features
├── useCuration.js          # Content curation logic
├── useAuth.js              # Authentication state and methods
├── useCuration.js          # Content curation logic
├── useExecutiveKPIs.js     # Executive KPI data (tertiary)
├── useRealKPIs.js          # Real-time KPI data (tertiary)
└── use-mobile.jsx          # Mobile detection
```

**Pattern**: `use[Feature].js` - Returns state and methods for specific feature

#### `/app/lib` - Utilities & Helpers

```
lib/
├── mongodb.js              # MongoDB connection singleton
├── auth.js                 # Authentication utilities
└── utils.js                # General utility functions
```

**Purpose**: Shared utilities used across the application

#### `/app/models` - Mongoose Data Models (Feeds first)

```
models/
├── Feed.js                 # Feed schema
├── Article.js              # Article schema
├── Collection.js           # Collection schema (tertiary)
├── User.js                 # User schema and methods
├── Team.js                 # Team schema
├── Session.js              # Session schema
├── APIToken.js             # API token schema
├── AuditLog.js             # Audit log schema
├── Notification.js         # Notification schema
├── Metrics.js              # Metrics schema
├── Security.js             # Security event schema
├── Compliance.js           # Compliance data schema
├── Enterprise.js           # Enterprise schema
└── FamilleAchat.js         # Procurement category schema
```

**Pattern**: PascalCase singular noun, exports both named and default

#### `/app/services` - Business Logic Layer (Feeds and Email first)

```
services/
├── feedService.js          # Feed CRUD operations (primary)
├── googleNewsService.js    # Google News API integration (primary)
├── rssService.js           # RSS feed parsing (primary)
├── authService.js          # Authentication logic
├── userService.js          # User management
├── teamService.js          # Team operations
├── collectionService.js    # Collection management
├── bookmarkService.js      # Bookmark operations
├── emailService.js         # Email sending and tracking (secondary core)
├── sharingService.js       # Content sharing logic (secondary core)
├── curationService.js      # Content curation
├── articleService.js       # Article operations
├── feedManagerService.js   # Feed management
├── familleAchatService.js  # Procurement categories (tertiary)
├── stripeService.js        # Payment processing (tertiary)
├── summarizerService.js    # Article summarization (tertiary)
├── realKPIService.js       # Real-time KPIs (tertiary)
├── procurementKPIService.js # Procurement metrics (tertiary)
├── simpleNewsService.js    # Simplified news fetching (tertiary)
└── mcpService.js           # MCP integration
```

**Pattern**: `[feature]Service.js` - Exports functions for specific domain

**Key Principle**: All business logic goes in services, not in API routes or components

#### `/app/utils` - Feature-Specific Utilities (Feeds first)

```
utils/
├── googleQueryBuilder.js   # Google query construction
├── keywordsFilter.js       # Keyword filtering logic
└── collectionHelpers.js    # Collection utility functions
```

#### Page Routes (Feeds first)

Next.js file-based routing:

```
app/
├── page.js                 # / (homepage)
├── feeds/
│   ├── page.js            # /feeds (list)
│   ├── add/page.js        # /feeds/add
│   ├── create/page.js     # /feeds/create
│   ├── [id]/page.js       # /feeds/:id (detail)
│   └── edit/[id]/page.js  # /feeds/edit/:id
├── dashboard/page.js       # /dashboard (tertiary)
├── collections/
│   ├── page.js            # /collections (list)
│   └── [id]/page.js       # /collections/:id
├── bookmarks/page.js       # /bookmarks
├── search/page.js          # /search
├── signin/page.js          # /signin
├── signup/page.js          # /signup
├── subscribe/page.js       # /subscribe
├── admin/                  # /admin/* (tertiary)
│   ├── page.js
│   ├── users/page.js
│   ├── feeds/page.js
│   ├── articles/page.js
│   ├── metrics/page.js
│   └── ...
└── familles-achat/         # /familles-achat/* (tertiary)
    ├── [slug]/page.js
    └── ...
```

## 🧪 Tests Directory (Feeds first)

```
__tests__/
└── services/
    ├── feedService.test.js
    └── curationService.test.js

tests/
├── googleQueryBuilder.test.js
├── deduplication.test.js
└── bookmarkService.test.js
```

**Pattern**: Mirror the structure of what you're testing

## 📄 Configuration Files

### Root Level Configs

- `next.config.mjs` - Next.js configuration
- `tailwind.config.js` - Tailwind CSS configuration
- `postcss.config.cjs` - PostCSS configuration
- `eslint.config.mjs` - ESLint rules
- `jest.config.cjs` - Jest testing configuration
- `jest.setup.js` - Jest setup file
- `jsconfig.json` - JavaScript project configuration (path aliases)
- `components.json` - shadcn/ui components configuration
- `package.json` - Dependencies and scripts

### Path Aliases (jsconfig.json)

```javascript
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./app/*"]
    }
  }
}
```

**Usage**: `import Component from '@/components/Component'`

## 📚 Documentation Files (Start with feeds/email docs)

### Primary Documentation
- `GOOGLE_NEWS_README.md` - Google News integration
- `EMAIL_SHARING_README.md` - Email features
- `EMAIL_CONFIG.md` - Email configuration
- `AI_CONTEXT.md` - AI agent context and patterns
- `CODEBASE_GUIDE.md` - This file
- `DOCUMENTATION_INDEX.md` - Master documentation index

### Architecture & Design
- `ARCHITECTURE_TEAMS.md` - System architecture with diagrams
- `ENTERPRISE_BEST_PRACTICES.md` - Enterprise patterns
- `SAAS_UX_BEST_PRACTICES.md` - UX/UI guidelines
- `PREMIUM_AUTH_SYSTEM.md` - Authentication system

### Feature Documentation
- Feeds & Email first (listed above under Primary)
- `CONFIGURATION_API.md` - API configuration
- `EXECUTIVE_KPIS_DOCUMENTATION.md` - KPI system (tertiary)

### Development Guides
- `CONTRIBUTING.md` - Contribution guidelines
- `Rules.txt` - Cursor IDE rules
- `.cursor/rules/nextjs-best-practices.mdc` - Next.js patterns

### Corrections & Fixes
- `CORRECTION_*.md` - Specific bug fix documentation
- `RESPONSIVE_UX_IMPROVEMENTS.md` - UX improvements
- `UX_CHECKLIST_VERIFICATION.md` - UX verification

## 🔍 Finding What You Need (Shortest path)

### "I need to..."

#### Add a new API endpoint
1. Create folder in `app/api/[endpoint]/`
2. Add `route.js` with HTTP method exports
3. Import and use services from `app/services/`
4. Connect to DB with `connectDB()` from `app/lib/mongodb.js`

#### Create a new page (e.g., new feed creation UI)
1. Create folder in `app/[route]/`
2. Add `page.js` file
3. Import components from `app/components/`
4. Fetch data from API or services

#### Add a new component (e.g., feed or email UI)
1. Create file in `app/components/[Component].js`
2. Use UI primitives from `app/components/ui/`
3. Style with Tailwind classes
4. Export as default

#### Add business logic (prefer services for feeds/email)
1. Create or update service in `app/services/[feature]Service.js`
2. Export functions for specific operations
3. Use in API routes or components

#### Add a database model
1. Create schema in `app/models/[Model].js`
2. Define schema with Mongoose
3. Add virtuals, methods, and middleware
4. Export both named and default

#### Add a custom hook (feeds first when relevant)
1. Create file in `app/hooks/use[Feature].js`
2. Use React hooks internally
3. Return state and methods
4. Export as default

## 🎯 Common File Locations (Feeds and Email first)

### Feeds (Primary)
- **API**: `app/api/feeds/`
- **Service**: `app/services/feedService.js`, `app/services/googleNewsService.js`, `app/services/rssService.js`
- **Model**: `app/models/Feed.js`
- **Components**: `app/components/FeedForm.js`, `app/components/FeedEditForm.js`
- **Pages**: `app/feeds/`

### Email (Secondary Core)
- **API**: `app/api/email/`
- **Service**: `app/services/emailService.js`, `app/services/sharingService.js`
- **Components**: `app/components/EmailShareModal.js`, `app/components/EmailHistory.js`

### Authentication
- **API**: `app/api/auth/`
- **Service**: `app/services/authService.js`
- **Hook**: `app/hooks/useAuth.js`
- **Model**: `app/models/User.js`, `app/models/Session.js`
- **Components**: `app/signin/page.js`, `app/signup/page.js`

### Articles

### Articles
- **API**: `app/api/feeds/[id]/articles/`
- **Service**: `app/services/articleService.js`, `app/services/curationService.js`
- **Model**: `app/models/Article.js`
- **Components**: `app/components/ArticleList.js`, `app/components/ArticleDetail.js`

### Collections (Tertiary)
- **API**: `app/api/collections/`
- **Service**: `app/services/collectionService.js`
- **Model**: `app/models/Collection.js`
- **Components**: `app/components/CollectionsList.js`, `app/components/CollectionSelector.js`
- **Pages**: `app/collections/`

### Teams (Tertiary)
- **API**: `app/api/teams/`
- **Service**: `app/services/teamService.js`
- **Model**: `app/models/Team.js`
- **Components**: `app/components/team-switcher.jsx`

### Payments, Metrics, Admin (Tertiary)

## 🚀 Quick Reference

### Import Patterns

```javascript
// Components
import ArticleList from '@/components/ArticleList';

// Services
import { getAllFeeds } from '@/services/feedService';

// Models
import User from '@/models/User';

// Utilities
import connectDB from '@/lib/mongodb';

// UI Components
import { Button } from '@/components/ui/button';

// Hooks
import useAuth from '@/hooks/useAuth';
```

### File Templates

See `AI_CONTEXT.md` for detailed templates for:
- API routes
- Components (client and server)
- Services
- Models
- Hooks

---

**Last Updated**: [Current Date]
**For**: Developers and AI Agents
**Related**: See `AI_CONTEXT.md` for code patterns and conventions
