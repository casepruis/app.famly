import { Button } from "@/components/ui/button";

/**
 * EmptyState Component
 * 
 * A reusable component to display when there's no data to show.
 * Provides a clear, friendly message with an optional call-to-action.
 * 
 * @param {Object} props
 * @param {React.ComponentType} props.icon - Lucide icon component to display
 * @param {string} props.title - Main heading text
 * @param {string} props.description - Explanatory text
 * @param {Function} [props.action] - Optional callback when action button is clicked
 * @param {string} [props.actionLabel] - Label for the action button
 * @param {React.ReactNode} [props.children] - Optional custom content instead of action button
 * 
 * @example
 * <EmptyState
 *   icon={Calendar}
 *   title={t('noEventsTitle')}
 *   description={t('noEventsDescription')}
 *   action={() => setShowDialog(true)}
 *   actionLabel={t('createFirstEvent')}
 * />
 */
export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action, 
  actionLabel,
  children 
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {/* Icon */}
      {Icon && (
        <div className="mb-4 rounded-full bg-gray-100 dark:bg-gray-800 p-4">
          <Icon className="h-12 w-12 text-gray-400 dark:text-gray-600" />
        </div>
      )}
      
      {/* Title */}
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
        {title}
      </h3>
      
      {/* Description */}
      <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-6 max-w-sm">
        {description}
      </p>
      
      {/* Action Button or Custom Content */}
      {children || (action && actionLabel && (
        <Button onClick={action} variant="default">
          {actionLabel}
        </Button>
      ))}
    </div>
  );
}

/**
 * EmptyStateCard Component
 * 
 * EmptyState wrapped in a Card for use within card layouts.
 */
import { Card } from "@/components/ui/card";

export function EmptyStateCard(props) {
  return (
    <Card className="p-card">
      <EmptyState {...props} />
    </Card>
  );
}
