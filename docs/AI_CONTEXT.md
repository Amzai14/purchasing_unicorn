# AI Context - AchatNews Platform

> Purpose: Give AI coding assistants the exact context needed to build and improve the platform with the right priorities.

## 🎯 Project Identity

### What is AchatNews?
- Type: SaaS platform for purchasing/procurement managers
- Core value: Create high-signal Google News/RSS feeds for procurement topics and share them by email with colleagues and stakeholders
- Users: Purchasing managers and their teams

### Core Functionality (Prioritized)
1. News feed creation (primary)
   - Google News query feeds (build queries, fetch, normalize)
   - RSS feeds (ingest, parse, normalize)
   - Keyword include/exclude filters and deduplication
2. Email sharing and collaboration (secondary but critical)
   - Share selected articles or feed digests via email
   - Optional scheduled digests (daily/weekly)
3. Tertiary capabilities (de‑emphasized)
   - Collections/bookmarks for personal organization
   - Admin, teams, metrics, enterprise features

## 🏗️ Technical Architecture

### Tech Stack
```yaml
Framework: Next.js 14 (App Router)
Language: JavaScript (not TypeScript)
UI: React 18 + TailwindCSS + Radix UI + shadcn/ui
Database: MongoDB + Mongoose ODM
Authentication: JWT + bcrypt
State Management: React Context + SWR for data fetching
Styling: TailwindCSS utility-first
Icons: Heroicons + Lucide React
Charts: Recharts
Forms: Headless UI + Radix UI primitives
```

### Architecture Patterns

#### 1. Next.js App Router Structure
- **Pages**: Located in `app/[route]/page.js`
- **API Routes**: Located in `app/api/[endpoint]/route.js`
- **Layouts**: Nested layouts with `layout.js` files
- **Server Components**: Default, use `'use client'` directive for client components

#### 2. Service Layer Pattern
All business logic resides in `app/services/` and prioritizes feeds and email:
- `feedService.js` – Feed CRUD and lifecycle
- `googleNewsService.js` – Google News query build/fetch/normalize
- `rssService.js` – RSS fetch/parse/normalize
- `emailService.js` – Email sending and digest creation
- `sharingService.js` – Sharing workflows
- `curationService.js` – Filtering, deduplication, scoring
- (Secondary) `collectionService.js`, `authService.js`, `teamService.js`, `userService.js`, etc.

#### 3. Data Models (Mongoose)
All models in `app/models/` follow this pattern:
```javascript
import mongoose from 'mongoose';

const SchemaName = new mongoose.Schema({
  // fields with validation
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtuals, methods, statics, middleware

const Model = mongoose.models.ModelName || mongoose.model('ModelName', SchemaName);
export { Model };
export default Model;
```

#### 4. Component Organization
```
app/components/
├── ui/              # Reusable UI primitives (buttons, inputs, dialogs)
├── FeedForm.js      # Create Google News/RSS feeds (primary)
├── FeedEditForm.js  # Edit feeds (primary)
├── ArticleList.js   # Render normalized articles (primary)
├── EmailShareModal.js # Share by email (secondary)
└── admin/, dashboard/, mobile/ # Tertiary areas
```

#### 5. API Route Pattern
```javascript
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Model from '@/models/Model';

export async function GET(request) {
  try {
    await connectDB();
    // Logic
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

## 🎨 Code Conventions

### Naming Conventions
- **Files**: camelCase for JS files (`feedService.js`, `UserSettings.js`)
- **Components**: PascalCase (`ArticleList`, `FeedForm`)
- **Functions**: camelCase (`getAllFeeds`, `createTeam`)
- **Constants**: UPPER_SNAKE_CASE (`FEEDS_STORAGE_KEY`)
- **CSS Classes**: Tailwind utilities (no custom CSS files except `globals.css`)

### File Naming Patterns
- **Services**: `[feature]Service.js` (e.g., `feedService.js`)
- **Models**: PascalCase singular (e.g., `User.js`, `Team.js`)
- **Components**: PascalCase (e.g., `ArticleList.js`)
- **Hooks**: `use[Feature].js` (e.g., `useAuth.js`)
- **API Routes**: `route.js` in feature folder
- **Pages**: `page.js` in route folder

### Code Style
- **Quotes**: Single quotes for strings
- **Semicolons**: Yes, always
- **Indentation**: 2 spaces
- **Line Length**: Prefer 80-100 characters
- **Comments**: JSDoc style for functions, inline for complex logic
- **Async/Await**: Preferred over promises
- **Error Handling**: Try-catch blocks with meaningful error messages

### Component Patterns

#### Client Components
```javascript
'use client';

import { useState, useEffect } from 'react';

export default function ComponentName({ prop1, prop2 }) {
  const [state, setState] = useState(initialValue);
  
  useEffect(() => {
    // Side effects
  }, [dependencies]);
  
  return (
    <div className="tailwind-classes">
      {/* JSX */}
    </div>
  );
}
```

#### Server Components (default)
```javascript
import { getData } from '@/services/dataService';

export default async function PageName() {
  const data = await getData();
  
  return (
    <div>
      {/* JSX */}
    </div>
  );
}
```

### Data Fetching Patterns

#### Client-Side with SWR
```javascript
import useSWR from 'swr';

const fetcher = (url) => fetch(url).then(r => r.json());

function Component() {
  const { data, error, isLoading } = useSWR('/api/endpoint', fetcher);
  
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage />;
  
  return <div>{/* Use data */}</div>;
}
```

#### Server-Side
```javascript
export default async function Page() {
  const data = await fetch('http://localhost:3000/api/endpoint', {
    cache: 'no-store' // or 'force-cache'
  }).then(r => r.json());
  
  return <div>{/* Use data */}</div>;
}
```

## 🗄️ Database Patterns

### MongoDB Connection
- Singleton pattern in `app/lib/mongodb.js` (aliased as `@/lib/mongodb`)
- Always call `await connectDB()` before database operations
- Connection pooling handled automatically

### Model Usage
```javascript
import User from '@/models/User';
import connectDB from '@/lib/mongodb';

export async function getUser(id) {
  await connectDB();
  const user = await User.findById(id)
    .populate('teamRoles.team')
    .select('-password');
  return user;
}
```

### Common Query Patterns
- **Find with filters**: `Model.find({ field: value })`
- **Populate references**: `.populate('refField')`
- **Select fields**: `.select('field1 field2')` or `.select('-excludeField')`
- **Pagination**: `.skip(offset).limit(limit)`
- **Sorting**: `.sort({ field: -1 })` (1 = asc, -1 = desc)

## 🔐 Authentication & Authorization

### Authentication Flow
1. User submits credentials to `/api/auth/login`
2. Server validates and creates JWT token
3. Token stored in httpOnly cookie or localStorage
4. Subsequent requests include token in Authorization header
5. Middleware validates token and attaches user to request

### Authorization Patterns
```javascript
// Check user role
if (user.role !== 'admin') {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
}

// Check team membership
const isMember = user.teamRoles.some(tr => 
  tr.team.toString() === teamId && ['owner', 'admin', 'member'].includes(tr.role)
);
```

## 🎯 Common Patterns & Best Practices

### Error Handling
```javascript
try {
  // Operation
} catch (error) {
  console.error('[ServiceName.functionName] Error:', error);
  throw new Error(`Failed to perform operation: ${error.message}`);
}
```

### Logging
- Use descriptive prefixes: `[ServiceName.functionName]`
- Log important operations and errors
- Include relevant context in logs

### Validation
- Use Mongoose schema validation for data models
- Add custom validation in API routes before processing
- Return clear error messages to clients

### Performance
- Use MongoDB indexes for frequently queried fields
- Implement pagination for large datasets
- Use `select()` to limit returned fields
- Cache frequently accessed data (localStorage for client, Redis for server)

## 🧩 Key Features Implementation (Prioritized)

### 1) News Feed Creation (Primary)
- Sources: Google News (RSS endpoints), external RSS feeds
- Query building: `utils/googleQueryBuilder.js` (Google operators, site scoping)
- Services: `googleNewsService.js`, `rssService.js`, `feedService.js`
- Normalization: consistent article shape `{ title, url, source, publishedAt, summary }`
- Filtering: include/exclude keywords, domain filters
- Deduplication: URL and title similarity (see tests: `tests/deduplication.test.js`)

### 2) Email Sharing & Digests (Secondary, Core to Collaboration)
- Services: `emailService.js`, `sharingService.js`
- Share flows: single article share, curated list share, scheduled digest
- Tracking (where supported): basic send outcomes; optional opens/clicks
- API: `app/api/email/*`

### 3) Tertiary Capabilities (De‑emphasized)
- Collections and bookmarks for personal/tactical organization
- Teams/admin/metrics for enterprise governance

## 🚨 Common Pitfalls & Solutions

### Issue: "use client" directive
- **Problem**: Server components can't use hooks or browser APIs
- **Solution**: Add `'use client'` at top of file for components using useState, useEffect, etc.

### Issue: MongoDB connection
- **Problem**: Connection not established before queries
- **Solution**: Always call `await connectDB()` in API routes

### Issue: Hydration errors
- **Problem**: Server and client render different content
- **Solution**: Use `useEffect` for client-only rendering, avoid Date.now() in SSR

### Issue: localStorage in SSR
- **Problem**: localStorage not available on server
- **Solution**: Check `typeof window !== 'undefined'` before accessing

## 📦 Dependencies Guide

### Core Dependencies
- `next`: Framework
- `react`, `react-dom`: UI library
- `mongoose`: MongoDB ODM
- `bcryptjs`: Password hashing
- `tailwindcss`: Styling
- `@radix-ui/*`: Headless UI components
- `lucide-react`, `@heroicons/react`: Icons
- `swr`: Data fetching
- `recharts`: Charts and graphs
- `fast-xml-parser`: RSS parsing
- `date-fns`: Date manipulation
- `uuid`: Unique ID generation

## 🔄 Development Workflow

### Adding a New Feature
1. Create model in `app/models/` if needed
2. Create service in `app/services/` for business logic
3. Create API routes in `app/api/[feature]/`
4. Create components in `app/components/`
5. Create page in `app/[route]/page.js`
6. Add tests in `__tests__/` or `tests/`
7. Update documentation

### Modifying Existing Features
1. Identify affected files (service, model, API, component)
2. Update service logic first
3. Update API routes if needed
4. Update components and UI
5. Test thoroughly
6. Update relevant documentation

## 📚 Related Documentation (Start Here)
- `GOOGLE_NEWS_README.md` – Google News integration and queries
- `EMAIL_SHARING_README.md` – Email share and digest flows
- `CODEBASE_GUIDE.md` – Where feed/email code lives (Quick Reference at top)
- `DOCUMENTATION_INDEX.md` – Index of all docs
- (Secondary) `ARCHITECTURE_TEAMS.md`, `ENTERPRISE_BEST_PRACTICES.md`, `SAAS_UX_BEST_PRACTICES.md`

---

**Last Updated**: [Current Date]
**Maintained By**: Development Team
**For AI Agents**: Treat feed creation and email sharing as first-class priorities when implementing features.
