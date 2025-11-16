# Design System Documentation

## Overview
This document outlines the unified design system for the AchatNews procurement intelligence platform. All components should follow these guidelines to ensure consistency across the application.

## Design Tokens

### Colors
The application uses a semantic color system based on shadcn/ui:

- **Primary**: `hsl(var(--primary))` - Main brand color for CTAs and highlights
- **Secondary**: `hsl(var(--secondary))` - Secondary actions and backgrounds
- **Muted**: `hsl(var(--muted))` - Subtle backgrounds and borders
- **Accent**: `hsl(var(--accent))` - Accent color for highlights
- **Destructive**: `hsl(var(--destructive))` - Error states and destructive actions
- **Success**: `hsl(var(--success))` - Success states
- **Warning**: `hsl(var(--warning))` - Warning states
- **Info**: `hsl(var(--info))` - Information states

### Typography
- **Font Family**: Inter (variable font)
- **Display**: For headings and large text
- **Body**: For regular content
- **Caption**: For small text and labels

### Spacing
Consistent spacing scale using CSS custom properties:
- `--space-1` to `--space-24` (0.25rem to 6rem)

### Border Radius
- `--radius-sm`: 0.375rem
- `--radius`: 0.5rem (default)
- `--radius-lg`: 0.75rem
- `--radius-xl`: 1rem

## Component Guidelines

### Buttons
Use the unified Button component with these variants:
- `default`: Primary actions
- `secondary`: Secondary actions
- `outline`: Subtle actions
- `ghost`: Minimal actions
- `link`: Text links
- `destructive`: Destructive actions

Sizes: `sm`, `default`, `lg`, `icon`, `icon-sm`, `icon-lg`

### Cards
Use the Card component for content containers:
- Consistent border radius and shadows
- Proper padding and spacing
- Responsive design

### Modals
Use the unified Modal component:
- Consistent sizing: `sm`, `md`, `lg`, `xl`
- Proper focus management
- Accessible by default

### Forms
Use shadcn form components:
- Input, Textarea, Select, Checkbox, Switch
- Consistent heights and focus states
- Proper validation styling

### Icons
Prefer Lucide React icons with consistent sizing:
- `size-4` for small icons
- `size-5` for medium icons
- `size-6` for large icons

## Layout Patterns

### Sidebar
- Collapsible sidebar using shadcn/ui Sidebar component
- Consistent navigation items
- Proper active states and badges

### Header
- Breadcrumb navigation
- Search functionality
- Action buttons (filter, refresh, etc.)

### Pages
- Consistent card layouts
- Proper spacing and typography
- Responsive grid systems

## States

### Loading States
Use the standardized loading state components from `app/components/ui/loading-states.jsx`:

```jsx
import { LoadingState, SkeletonList, SkeletonGrid } from '@/components/ui/loading-states';

// Simple loading state
<LoadingState message="Chargement..." />

// Skeleton for lists
<SkeletonList count={3} />

// Skeleton for grids
<SkeletonGrid count={6} />
```

### Error States
```jsx
import { ErrorState, ErrorAlert } from '@/components/ui/loading-states';

// Full-page error state
<ErrorState 
  title="Erreur de chargement"
  message="Impossible de charger les données"
  onRetry={() => window.location.reload()}
/>

// Inline error alert
<ErrorAlert 
  title="Erreur"
  message="Une erreur s'est produite"
/>
```

### Empty States
```jsx
import { EmptyState } from '@/components/ui/loading-states';

<EmptyState 
  title="Aucun élément trouvé"
  description="Commencez par ajouter votre premier élément"
  action={<Button>Ajouter</Button>}
/>
```

## Accessibility

### Focus Management
- All interactive elements have proper focus-visible styles using `focus-visible:ring-2`
- Modals and dialogs trap focus automatically (Radix UI primitives)
- Use proper `tabIndex` values (0 for focusable, -1 for programmatically focusable)

### Keyboard Navigation
- All buttons and interactive elements are keyboard accessible
- Implement keyboard shortcuts for common actions (e.g., Cmd/Ctrl+K for command palette)
- Use proper heading hierarchy (h1, h2, h3, etc.)

### Screen Reader Support
- Use `sr-only` class for screen reader only text
- Provide meaningful `aria-label` attributes for icon buttons
- Include `alt` text for images
- Use proper landmark elements (main, nav, aside, etc.)

### ARIA Attributes
- Use `aria-expanded` for collapsible elements
- Use `aria-selected` for selected items
- Use `aria-describedby` for form field descriptions
- Use `aria-invalid` for form validation states
- Use `aria-live` for dynamic content updates

### Color and Contrast
- Ensure sufficient color contrast ratios (WCAG AA minimum)
- Don't rely solely on color to convey information
- Use design tokens for consistent color application

### Responsive Design
- Use mobile-first approach with Tailwind responsive prefixes
- Test on multiple screen sizes (320px, 768px, 1024px, 1440px)
- Ensure sidebar collapses properly on mobile
- Use appropriate spacing and sizing for touch targets (minimum 44px)

## Usage Rules for AI Agents

When implementing or modifying components:

1. **Always use shadcn/ui components** - Don't create custom components unless absolutely necessary
2. **Follow the token system** - Use CSS custom properties for colors, spacing, and typography
3. **Maintain consistency** - Use the same variants and sizes across similar use cases
4. **Test accessibility** - Ensure proper focus management and ARIA labels
5. **Use semantic HTML** - Proper heading hierarchy and landmark elements
6. **Follow responsive patterns** - Mobile-first design with proper breakpoints

### Common Patterns

#### Card Layout
```jsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
  <CardFooter>
    {/* Actions */}
  </CardFooter>
</Card>
```

#### Button Groups
```jsx
<div className="flex gap-2">
  <Button variant="default">Primary</Button>
  <Button variant="outline">Secondary</Button>
</div>
```

#### Modal Usage
```jsx
<Modal 
  open={isOpen} 
  onOpenChange={setIsOpen}
  title="Modal Title"
  size="lg"
>
  {/* Content */}
</Modal>
```

## Migration Checklist

When updating existing components:

- [ ] Replace custom buttons with Button component
- [ ] Use Card component for containers
- [ ] Replace custom modals with Modal component
- [ ] Use proper form components
- [ ] Apply consistent spacing and typography
- [ ] Test accessibility and keyboard navigation
- [ ] Verify responsive behavior
- [ ] Check for console errors

## Resources

- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
- [Radix UI Documentation](https://www.radix-ui.com/)
- [WCAG Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
