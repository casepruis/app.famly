/**
 * Loading Skeleton Components
 * 
 * Reusable loading placeholders that match the shape of content
 * being loaded. Provides better UX than spinners or "Loading..." text.
 */

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface ListSkeletonProps {
  count?: number;
  className?: string;
}

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

interface FormSkeletonProps {
  fields?: number;
}

interface AvatarSkeletonProps {
  size?: 'sm' | 'md' | 'lg';
}

/**
 * CardSkeleton
 * 
 * A skeleton placeholder for card-based content.
 * Matches the typical card structure with header and body content.
 * 
 * @example
 * {isLoading ? <CardSkeleton /> : <EventCard event={event} />}
 */
export function CardSkeleton() {
  return (
    <Card className="p-card">
      <CardHeader className="p-0 mb-4">
        <Skeleton className="h-6 w-1/3 mb-2" />
        <Skeleton className="h-4 w-2/3" />
      </CardHeader>
      <CardContent className="p-0 space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </CardContent>
    </Card>
  );
}

/**
 * ListSkeleton
 * 
 * A skeleton placeholder for list items.
 * Displays multiple skeleton rows to indicate loading list content.
 * 
 * @param {Object} props
 * @param {number} [props.count=3] - Number of skeleton items to display
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * {isLoading ? <ListSkeleton count={5} /> : <TaskList tasks={tasks} />}
 */
export function ListSkeleton({ count = 3, className = "" }: ListSkeletonProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center space-x-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * TableSkeleton
 * 
 * A skeleton placeholder for table rows.
 * 
 * @param {Object} props
 * @param {number} [props.rows=5] - Number of skeleton rows to display
 * @param {number} [props.columns=4] - Number of columns per row
 * 
 * @example
 * {isLoading ? <TableSkeleton rows={10} columns={5} /> : <DataTable />}
 */
export function TableSkeleton({ rows = 5, columns = 4 }: TableSkeletonProps) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex space-x-4 border-b pb-3">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex space-x-4">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * FormSkeleton
 * 
 * A skeleton placeholder for forms with multiple fields.
 * 
 * @param {Object} props
 * @param {number} [props.fields=4] - Number of form fields to display
 * 
 * @example
 * {isLoading ? <FormSkeleton fields={6} /> : <EventForm />}
 */
export function FormSkeleton({ fields = 4 }: FormSkeletonProps) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      
      {/* Submit button area */}
      <div className="flex justify-end space-x-4 pt-4">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
}

/**
 * AvatarSkeleton
 * 
 * A skeleton placeholder for avatar/profile pictures.
 * 
 * @param {Object} props
 * @param {string} [props.size='md'] - Size variant: 'sm', 'md', 'lg'
 * 
 * @example
 * {isLoading ? <AvatarSkeleton size="lg" /> : <UserAvatar user={user} />}
 */
export function AvatarSkeleton({ size = 'md' }: AvatarSkeletonProps) {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-20 w-20',
  };
  
  return (
    <Skeleton className={`${sizeClasses[size]} rounded-full`} />
  );
}

/**
 * CalendarSkeleton
 * 
 * A skeleton placeholder for calendar grids.
 * 
 * @example
 * {isLoading ? <CalendarSkeleton /> : <CalendarGrid events={events} />}
 */
export function CalendarSkeleton() {
  return (
    <Card className="p-card">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <Skeleton className="h-8 w-32" />
        <div className="flex space-x-2">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
      
      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2">
        {/* Day headers */}
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={`header-${i}`} className="h-8 w-full" />
        ))}
        
        {/* Calendar days */}
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={`day-${i}`} className="h-16 w-full" />
        ))}
      </div>
    </Card>
  );
}

/**
 * DashboardSkeleton
 * 
 * A skeleton placeholder for the entire dashboard layout.
 * 
 * @example
 * {isLoading ? <DashboardSkeleton /> : <Dashboard />}
 */
export function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      {/* Page title */}
      <Skeleton className="h-8 w-48" />
      
      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      
      {/* Main content area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-card">
          <Skeleton className="h-6 w-32 mb-4" />
          <ListSkeleton count={4} />
        </Card>
        
        <Card className="p-card">
          <Skeleton className="h-6 w-32 mb-4" />
          <ListSkeleton count={4} />
        </Card>
      </div>
    </div>
  );
}

/**
 * PageSkeleton
 * 
 * A generic page-level skeleton with title and content area.
 * 
 * @example
 * {isLoading ? <PageSkeleton /> : <PageContent />}
 */
export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      
      <Card className="p-card">
        <ListSkeleton count={6} />
      </Card>
    </div>
  );
}
