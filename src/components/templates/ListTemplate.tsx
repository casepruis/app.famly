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
import { Checkbox } from "@/components/ui/checkbox";
import { Check, Edit, Trash2, Calendar, Clock } from "lucide-react";

interface ListItemProps {
  avatar?: string;
  avatarFallback?: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  onClick?: () => void;
  hoverable?: boolean;
  className?: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  assigned_to?: Array<{ name: string }>;
}

interface TaskListItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

interface ScheduleEvent {
  id: string;
  title: string;
  start_time: string;
  end_time?: string;
  family_member_ids?: string[];
  family_members?: Array<{ name: string; color: string }>;
}

interface EventListItemProps {
  event: ScheduleEvent;
  onClick?: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

interface Member {
  id: string;
  name: string;
  role: 'parent' | 'child' | 'guardian' | 'other';
  color: string;
}

interface MemberListItemProps {
  member: Member;
  onClick?: (id: string) => void;
  actions?: React.ReactNode;
}

interface SimpleListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
  className?: string;
}

/**
 * ListItem - A standard list item with optional avatar, actions, and metadata.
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
}: ListItemProps) {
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
 * TaskListItem - A specialized list item for tasks with checkbox and status.
 */
export function TaskListItem({ task, onToggle, onEdit, onDelete }: TaskListItemProps) {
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
 * EventListItem - A specialized list item for calendar events.
 */
export function EventListItem({ event, onClick, onEdit, onDelete }: EventListItemProps) {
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
 * MemberListItem - A specialized list item for family members.
 */
export function MemberListItem({ member, onClick, actions }: MemberListItemProps) {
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
 * SimpleList - A basic list container with consistent spacing.
 */
export function SimpleList<T>({ items, renderItem, className = "" }: SimpleListProps<T>) {
  return (
    <div className={`space-y-2 ${className}`}>
      {items.map(renderItem)}
    </div>
  );
}
