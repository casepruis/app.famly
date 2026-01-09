/**
 * List Template Components
 * 
 * Reusable list item layouts with consistent spacing and actions.
 * Use these for displaying lists of items with proper touch targets
 * and action buttons.
 */

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/**
 * ListItem
 * 
 * A standard list item with optional avatar, actions, and metadata.
 * 
 * @param {Object} props
 * @param {string} [props.avatar] - Avatar image URL
 * @param {string} [props.avatarFallback] - Avatar fallback text
 * @param {string} props.title - Main item text
 * @param {string} [props.subtitle] - Secondary text
 * @param {React.ReactNode} [props.badge] - Optional badge element
 * @param {React.ReactNode} [props.actions] - Action buttons
 * @param {Function} [props.onClick] - Click handler for the item
 * @param {boolean} [props.hoverable=false] - Show hover effect
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <ListItem 
 *   avatar={user.avatar}
 *   avatarFallback={user.initials}
 *   title={user.name}
 *   subtitle={user.email}
 *   badge={<Badge>Admin</Badge>}
 *   actions={<Button size="icon" variant="ghost"><Edit /></Button>}
 *   hoverable
 * />
 */
export function ListItem({ 
  avatar,
  avatarFallback,
  title, 
  subtitle, 
  badge,
  actions,
  onClick,
  hoverable = false,
  className = "" 
}) {
  const baseClass = "flex items-center space-x-4 py-3 px-2 rounded-lg transition-colors";
  const hoverClass = hoverable ? "hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer" : "";
  const clickClass = onClick ? "cursor-pointer" : "";
  
  return (
    <div 
      className={`${baseClass} ${hoverClass} ${clickClass} ${className}`}
      onClick={onClick}
    >
      {/* Avatar */}
      {(avatar || avatarFallback) && (
        <Avatar>
          {avatar && <AvatarImage src={avatar} alt={title} />}
          <AvatarFallback>{avatarFallback}</AvatarFallback>
        </Avatar>
      )}
      
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2">
          <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
            {title}
          </p>
          {badge}
        </div>
        {subtitle && (
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {subtitle}
          </p>
        )}
      </div>
      
      {/* Actions */}
      {actions && (
        <div className="flex items-center space-x-2">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * TaskListItem
 * 
 * A specialized list item for tasks with checkbox and status.
 * 
 * @param {Object} props
 * @param {Object} props.task - Task object
 * @param {Function} props.onToggle - Toggle completion handler
 * @param {Function} [props.onEdit] - Edit handler
 * @param {Function} [props.onDelete] - Delete handler
 * 
 * @example
 * <TaskListItem 
 *   task={task}
 *   onToggle={(id) => toggleTask(id)}
 *   onEdit={(id) => editTask(id)}
 *   onDelete={(id) => deleteTask(id)}
 * />
 */
import { Check, Edit, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

export function TaskListItem({ task, onToggle, onEdit, onDelete }) {
  const isCompleted = task.status === 'completed';
  
  return (
    <div className="flex items-center space-x-3 py-3 px-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
      {/* Checkbox */}
      <Checkbox 
        checked={isCompleted}
        onCheckedChange={() => onToggle(task.id)}
        className="min-w-touch min-h-touch"
      />
      
      {/* Task content */}
      <div className="flex-1 min-w-0">
        <p className={`font-medium ${isCompleted ? 'line-through text-gray-500' : 'text-gray-900 dark:text-gray-100'}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {task.description}
          </p>
        )}
        {task.assigned_to && task.assigned_to.length > 0 && (
          <div className="flex items-center space-x-1 mt-1">
            {task.assigned_to.map((member, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {member.name}
              </Badge>
            ))}
          </div>
        )}
      </div>
      
      {/* Actions */}
      <div className="flex items-center space-x-1">
        {onEdit && (
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => onEdit(task.id)}
            className="min-w-touch min-h-touch"
          >
            <Edit className="h-4 w-4" />
          </Button>
        )}
        {onDelete && (
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => onDelete(task.id)}
            className="min-w-touch min-h-touch text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * EventListItem
 * 
 * A specialized list item for calendar events.
 * 
 * @param {Object} props
 * @param {Object} props.event - Event object
 * @param {Function} [props.onClick] - Click handler
 * @param {Function} [props.onEdit] - Edit handler
 * @param {Function} [props.onDelete] - Delete handler
 * 
 * @example
 * <EventListItem 
 *   event={event}
 *   onClick={(id) => viewEvent(id)}
 *   onEdit={(id) => editEvent(id)}
 * />
 */
import { Calendar, Clock } from "lucide-react";

export function EventListItem({ event, onClick, onEdit, onDelete }) {
  return (
    <div 
      className="flex items-start space-x-4 py-3 px-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
      onClick={() => onClick?.(event.id)}
    >
      {/* Time indicator */}
      <div className="flex flex-col items-center bg-primary/10 rounded-lg p-2 min-w-[60px]">
        <span className="text-xs text-primary font-medium">
          {new Date(event.start_time).toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
        </span>
        <span className="text-xl font-bold text-primary">
          {new Date(event.start_time).getDate()}
        </span>
      </div>
      
      {/* Event details */}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100">
          {event.title}
        </h4>
        
        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center space-x-1">
            <Clock className="h-3 w-3" />
            <span>
              {new Date(event.start_time).toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit' 
              })}
            </span>
          </div>
        </div>
        
        {event.family_member_ids && event.family_member_ids.length > 0 && (
          <div className="flex items-center space-x-1 mt-2">
            {event.family_members?.slice(0, 3).map((member, idx) => (
              <Badge 
                key={idx} 
                variant="secondary" 
                className="text-xs"
                style={{ backgroundColor: member.color + '20', color: member.color }}
              >
                {member.name}
              </Badge>
            ))}
            {event.family_members && event.family_members.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{event.family_members.length - 3}
              </Badge>
            )}
          </div>
        )}
      </div>
      
      {/* Actions */}
      {(onEdit || onDelete) && (
        <div className="flex items-center space-x-1">
          {onEdit && (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(event.id);
              }}
              className="min-w-touch min-h-touch"
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(event.id);
              }}
              className="min-w-touch min-h-touch text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * MemberListItem
 * 
 * A specialized list item for family members.
 * 
 * @param {Object} props
 * @param {Object} props.member - Member object
 * @param {Function} [props.onClick] - Click handler
 * @param {React.ReactNode} [props.actions] - Custom action buttons
 * 
 * @example
 * <MemberListItem 
 *   member={member}
 *   onClick={(id) => viewMember(id)}
 *   actions={<Button size="icon" variant="ghost"><Edit /></Button>}
 * />
 */
export function MemberListItem({ member, onClick, actions }) {
  const roleColors = {
    parent: 'bg-blue-100 text-blue-800',
    child: 'bg-green-100 text-green-800',
    guardian: 'bg-purple-100 text-purple-800',
    other: 'bg-gray-100 text-gray-800'
  };
  
  return (
    <div 
      className="flex items-center space-x-4 py-3 px-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
      onClick={() => onClick?.(member.id)}
    >
      {/* Avatar with member color */}
      <Avatar className="border-2" style={{ borderColor: member.color }}>
        <AvatarFallback style={{ backgroundColor: member.color + '20', color: member.color }}>
          {member.name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      
      {/* Member details */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 dark:text-gray-100">
          {member.name}
        </p>
        <Badge className={`text-xs ${roleColors[member.role] || roleColors.other}`}>
          {member.role}
        </Badge>
      </div>
      
      {/* Actions */}
      {actions && (
        <div className="flex items-center space-x-2">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * SimpleList
 * 
 * A basic list container with consistent spacing.
 * 
 * @param {Object} props
 * @param {Array} props.items - Array of items
 * @param {Function} props.renderItem - Function to render each item
 * @param {string} [props.className] - Additional CSS classes
 * 
 * @example
 * <SimpleList 
 *   items={tasks}
 *   renderItem={(task) => <TaskListItem key={task.id} task={task} />}
 * />
 */
export function SimpleList({ items, renderItem, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {items.map(renderItem)}
    </div>
  );
}
