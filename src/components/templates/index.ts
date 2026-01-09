/**
 * Template Components - Central Export
 * 
 * Import all template components from this single file:
 * import { EmptyState, CardSkeleton, StandardCard } from '@/components/templates';
 */

// Empty States
export { EmptyState, EmptyStateCard } from './EmptyState';

// Loading Skeletons
export {
  CardSkeleton,
  ListSkeleton,
  TableSkeleton,
  FormSkeleton,
  AvatarSkeleton,
  CalendarSkeleton,
  DashboardSkeleton,
  PageSkeleton
} from './LoadingSkeleton';

// Card Templates
export {
  StandardCard,
  StatCard,
  ListCard,
  ActionCard,
  CollapsibleCard
} from './CardTemplate';

// Form Templates
export {
  FormField,
  FormSection,
  FormActions,
  StandardForm,
  InlineFormField,
  FormGrid
} from './FormTemplate';

// List Templates
export {
  ListItem,
  TaskListItem,
  EventListItem,
  MemberListItem,
  SimpleList
} from './ListTemplate';
