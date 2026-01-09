/**
 * Card Template Components
 * 
 * Reusable card layouts with consistent structure and spacing.
 * All cards use standard padding (p-card = 24px) and follow
 * a predictable layout pattern.
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, LucideIcon } from "lucide-react";
import { useState } from "react";

interface StandardCardProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  className?: string;
}

interface ListCardProps<T> {
  title?: string;
  items: T[];
  renderItem: (item: T) => React.ReactNode;
  action?: React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
}

interface ActionCardProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  onClick: () => void;
  className?: string;
}

interface CollapsibleCardProps {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * StandardCard
 * 
 * A card with consistent padding and layout structure.
 * Use this as the base for all card-based content.
 * 
 * @param {Object} props
 * @param {string} [props.title] - Card title
 * @param {string} [props.description] - Optional subtitle/description
 * @param {React.ReactNode} [props.action] - Optional action button/element in header
 * @param {React.ReactNode} props.children - Card content
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <StandardCard 
 *   title="Upcoming Events" 
 *   description="Your schedule for this week"
 *   action={<Button size="icon" variant="ghost"><Plus /></Button>}
 * >
 *   <EventList events={events} />
 * </StandardCard>
 */
export function StandardCard({ 
  title, 
  description, 
  action, 
  children, 
  className = "" 
}: StandardCardProps) {
  return (
    <Card className={`p-card ${className}`}>
      {(title || description || action) && (
        <CardHeader className="p-0 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              {title && (
                <CardTitle className="text-lg font-semibold">
                  {title}
                </CardTitle>
              )}
              {description && (
                <CardDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {description}
                </CardDescription>
              )}
            </div>
            {action && (
              <div className="ml-4">
                {action}
              </div>
            )}
          </div>
        </CardHeader>
      )}
      
      <CardContent className="p-0">
        {children}
      </CardContent>
    </Card>
  );
}

/**
 * StatCard
 * 
 * A card for displaying statistics or key metrics.
 * 
 * @param {Object} props
 * @param {string} props.label - Stat label/title
 * @param {string|number} props.value - The stat value to display
 * @param {React.ComponentType} [props.icon] - Optional icon component
 * @param {string} [props.trend] - Optional trend indicator (e.g., "+5%")
 * @param {string} [props.trendDirection] - Trend direction: 'up', 'down', 'neutral'
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <StatCard 
 *   label="Events This Week" 
 *   value={12} 
 *   icon={Calendar}
 *   trend="+3"
 *   trendDirection="up"
 * />
 */
export function StatCard({ 
  label, 
  value, 
  icon: Icon, 
  trend, 
  trendDirection = 'neutral',
  className = "" 
}: StatCardProps) {
  const trendColors = {
    up: 'text-green-600',
    down: 'text-red-600',
    neutral: 'text-gray-600'
  };
  
  return (
    <Card className={`p-card ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
            {label}
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {value}
          </p>
          {trend && (
            <p className={`text-sm mt-1 ${trendColors[trendDirection]}`}>
              {trend}
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <Icon className="h-6 w-6 text-gray-600 dark:text-gray-400" />
          </div>
        )}
      </div>
    </Card>
  );
}

/**
 * ListCard
 * 
 * A card containing a list of items with consistent spacing.
 * 
 * @param {Object} props
 * @param {string} [props.title] - Card title
 * @param {Array} props.items - Array of items to display
 * @param {Function} props.renderItem - Function to render each item
 * @param {React.ReactNode} [props.action] - Optional header action
 * @param {React.ReactNode} [props.emptyState] - Content to show when items is empty
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <ListCard 
 *   title="Tasks" 
 *   items={tasks}
 *   renderItem={(task) => <TaskItem key={task.id} task={task} />}
 *   action={<Button size="icon" variant="ghost"><Plus /></Button>}
 *   emptyState={<EmptyState icon={CheckSquare} title="No tasks" />}
 * />
 */
export function ListCard<T>({ 
  title, 
  items, 
  renderItem, 
  action, 
  emptyState,
  className = "" 
}: ListCardProps<T>) {
  return (
    <StandardCard title={title} action={action} className={className}>
      {items.length === 0 ? (
        emptyState || <p className="text-sm text-gray-600 text-center py-4">No items</p>
      ) : (
        <div className="space-y-4">
          {items.map(renderItem)}
        </div>
      )}
    </StandardCard>
  );
}

/**
 * ActionCard
 * 
 * A clickable card that acts as a button/link.
 * Useful for navigation or triggering actions.
 * 
 * @param {Object} props
 * @param {React.ComponentType} props.icon - Icon component
 * @param {string} props.title - Card title
 * @param {string} [props.description] - Optional description
 * @param {Function} props.onClick - Click handler
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <ActionCard 
 *   icon={Calendar} 
 *   title="Create Event" 
 *   description="Schedule a new family event"
 *   onClick={() => setShowDialog(true)}
 * />
 */
export function ActionCard({ 
  icon: Icon, 
  title, 
  description, 
  onClick,
  className = "" 
}: ActionCardProps) {
  return (
    <Card 
      className={`p-card cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] active:scale-95 ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-primary/10 rounded-lg">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h3>
          {description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {description}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

/**
 * CollapsibleCard
 * 
 * A card with collapsible content.
 */
export function CollapsibleCard({ 
  title, 
  description, 
  defaultOpen = true,
  children,
  className = "" 
}: CollapsibleCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  return (
    <Card className={`p-card ${className}`}>
      <CardHeader 
        className="p-0 mb-4 cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {description}
              </CardDescription>
            )}
          </div>
          <Button variant="ghost" size="icon">
            <ChevronDown 
              className={`h-5 w-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
            />
          </Button>
        </div>
      </CardHeader>
      
      {isOpen && (
        <CardContent className="p-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
}
