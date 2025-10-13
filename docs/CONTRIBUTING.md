# Contributing to AchatNews

> **Welcome!** Thank you for considering contributing to AchatNews. This guide will help you understand our development workflow and standards.

## 📋 Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Standards](#code-standards)
- [Testing Guidelines](#testing-guidelines)
- [Commit Conventions](#commit-conventions)
- [Pull Request Process](#pull-request-process)
- [Documentation](#documentation)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Git
- Code editor (VS Code recommended with Cursor)

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/achatnews.git
   cd achatnews
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Read the documentation**
   - `README.md` - Project overview
   - `AI_CONTEXT.md` - Technical patterns
   - `CODEBASE_GUIDE.md` - File organization

## 🔄 Development Workflow

### Branch Strategy

We use a simplified Git Flow:

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `fix/*` - Bug fixes
- `hotfix/*` - Urgent production fixes

### Creating a New Feature

1. **Create a branch from develop**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/your-feature-name
   ```

2. **Develop your feature**
   - Follow code standards (see below)
   - Write tests
   - Update documentation

3. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

4. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   # Create PR on GitHub/GitLab
   ```

### Bug Fixes

1. **Create a branch from develop**
   ```bash
   git checkout develop
   git checkout -b fix/bug-description
   ```

2. **Fix the bug**
   - Add test to reproduce bug
   - Fix the issue
   - Verify test passes

3. **Commit and push**
   ```bash
   git commit -m "fix: description of bug fix"
   git push origin fix/bug-description
   ```

## 📝 Code Standards

### JavaScript Style Guide

#### General Rules
- Use **single quotes** for strings**
- Use **semicolons** always
- **2 spaces** for indentation
- **camelCase** for variables and functions
- **PascalCase** for components and classes
- **UPPER_SNAKE_CASE** for constants

#### File Naming
- Components: `PascalCase.js` (e.g., `ArticleList.js`)
- Services: `camelCase.js` (e.g., `feedService.js`)
- Models: `PascalCase.js` (e.g., `User.js`)
- Hooks: `useCamelCase.js` (e.g., `useAuth.js`)
- Utils: `camelCase.js` (e.g., `keywordsFilter.js`)

#### Code Organization

**Service Pattern**
```javascript
// app/services/exampleService.js

/**
 * Get all items
 * @returns {Promise<Array>} Array of items
 */
export async function getAllItems() {
  try {
    // Implementation
  } catch (error) {
    console.error('[exampleService.getAllItems] Error:', error);
    throw new Error(`Failed to get items: ${error.message}`);
  }
}

/**
 * Create new item
 * @param {Object} data - Item data
 * @returns {Promise<Object>} Created item
 */
export async function createItem(data) {
  // Implementation
}
```

**Component Pattern**
```javascript
// app/components/ExampleComponent.js
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

/**
 * ExampleComponent - Brief description
 * @param {Object} props - Component props
 * @param {string} props.title - Title to display
 */
export default function ExampleComponent({ title }) {
  const [state, setState] = useState(null);

  useEffect(() => {
    // Side effects
  }, []);

  const handleAction = () => {
    // Handler logic
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <Button onClick={handleAction}>Action</Button>
    </div>
  );
}
```

**API Route Pattern**
```javascript
// app/api/example/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Model from '@/models/Model';
import { getItems } from '@/services/exampleService';

export async function GET(request) {
  try {
    await connectDB();
    const items = await getItems();
    return NextResponse.json({ data: items });
  } catch (error) {
    console.error('[API /api/example GET] Error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    // Validation
    const item = await createItem(body);
    return NextResponse.json({ data: item }, { status: 201 });
  } catch (error) {
    console.error('[API /api/example POST] Error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

### React Best Practices

1. **Use functional components** with hooks
2. **Destructure props** in function parameters
3. **Use meaningful variable names**
4. **Keep components small** (< 200 lines)
5. **Extract reusable logic** into custom hooks
6. **Use proper key props** in lists
7. **Handle loading and error states**
8. **Add 'use client'** directive when using hooks

### Styling Guidelines

1. **Use Tailwind CSS** utility classes
2. **No inline styles** (except dynamic values)
3. **Use shadcn/ui components** for UI primitives
4. **Follow responsive design** patterns
5. **Use semantic HTML** elements

## 🧪 Testing Guidelines

### Test Structure

```javascript
// __tests__/services/exampleService.test.js
import { getAllItems, createItem } from '@/services/exampleService';

describe('exampleService', () => {
  describe('getAllItems', () => {
    it('should return all items', async () => {
      const items = await getAllItems();
      expect(Array.isArray(items)).toBe(true);
    });

    it('should handle errors gracefully', async () => {
      // Test error handling
    });
  });

  describe('createItem', () => {
    it('should create a new item', async () => {
      const data = { name: 'Test' };
      const item = await createItem(data);
      expect(item).toHaveProperty('id');
      expect(item.name).toBe('Test');
    });
  });
});
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- exampleService.test.js
```

### Test Coverage Requirements

- **Services**: 80%+ coverage
- **Utilities**: 90%+ coverage
- **Components**: 70%+ coverage
- **API Routes**: 70%+ coverage

## 📝 Commit Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, no logic change)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `ci`: CI/CD changes

### Examples

```bash
# Feature
git commit -m "feat(feeds): add Google News integration"

# Bug fix
git commit -m "fix(auth): resolve session expiration issue"

# Documentation
git commit -m "docs(readme): update installation instructions"

# Refactoring
git commit -m "refactor(services): extract common logic to utility"
```

## 🔍 Pull Request Process

### Before Creating PR

- [ ] Code follows style guidelines
- [ ] Tests are written and passing
- [ ] Documentation is updated
- [ ] No console.log statements (use proper logging)
- [ ] No commented-out code
- [ ] Branch is up-to-date with develop

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
Describe testing performed

## Checklist
- [ ] Code follows style guidelines
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] No breaking changes (or documented)

## Screenshots (if applicable)
```

### Review Process

1. **Automated checks** must pass (tests, linting)
2. **At least one approval** required
3. **Address review comments**
4. **Squash and merge** to develop

## 📚 Documentation

### When to Update Documentation

| Change | Update |
|--------|--------|
| New feature | README.md, AI_CONTEXT.md, feature doc |
| New file/directory | CODEBASE_GUIDE.md |
| Architecture change | ARCHITECTURE_TEAMS.md |
| API change | CONFIGURATION_API.md |
| UI/UX change | SAAS_UX_BEST_PRACTICES.md |

### Documentation Standards

1. **Clear and concise** writing
2. **Code examples** for complex features
3. **Cross-references** to related docs
4. **Keep up-to-date** with code changes
5. **Use proper markdown** formatting

## 🐛 Reporting Bugs

### Bug Report Template

```markdown
## Bug Description
Clear description of the bug

## Steps to Reproduce
1. Step 1
2. Step 2
3. ...

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Environment
- OS: [e.g., Windows 10]
- Browser: [e.g., Chrome 120]
- Node version: [e.g., 18.17.0]

## Screenshots
If applicable

## Additional Context
Any other relevant information
```

## 💡 Feature Requests

### Feature Request Template

```markdown
## Feature Description
Clear description of the feature

## Problem it Solves
What problem does this solve?

## Proposed Solution
How should it work?

## Alternatives Considered
Other approaches considered

## Additional Context
Any other relevant information
```

## 🤝 Code Review Guidelines

### As a Reviewer

- Be **constructive** and **respectful**
- Focus on **code quality** and **maintainability**
- Check for **security issues**
- Verify **tests** are adequate
- Ensure **documentation** is updated

### As an Author

- **Respond promptly** to feedback
- Be **open to suggestions**
- **Explain your decisions** when needed
- **Update PR** based on feedback

## 📞 Getting Help

- **Documentation**: Check `DOCUMENTATION_INDEX.md`
- **Code Questions**: Ask in team chat
- **Bugs**: Create an issue
- **Features**: Discuss with team first

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to AchatNews!** 🎉
