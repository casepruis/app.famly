import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, CheckSquare, Calendar, Star, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import InlineTaskReview from "../chat/InlineTaskReview";
import InlineEventReview from "../schedule/InlineEventReview";
import InlineWishlistReview from "../familymembers/InlineWishlistReview";

// Clean, professional review panel for AI suggestions
export default function ActionReviewPanel({
  tasks = [],
  events = [],
  wishlist = [],
  familyMembers = [],
  onCancel,
  onConfirm,
  confirmLabel,
  cancelLabel,
  isLoading = false,
}) {
  const { language, t } = useLanguage();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tasks: use InlineTaskReview for inline editing/assignment
  const [editableTasks, setEditableTasks] = useState(
    tasks.map(task => ({ ...task, selected: task.selected !== false }))
  );
  const handleTaskUpdate = (index, updatedTask) => {
    setEditableTasks(currentTasks =>
      currentTasks.map((task, i) => i === index ? updatedTask : task)
    );
  };

  // Events: prepare for inline editing/assignment (future)
  const [editableEvents, setEditableEvents] = useState(
    events.map(event => ({ ...event, selected: event.selected !== false }))
  );
  const handleEventUpdate = (index, updatedEvent) => {
    setEditableEvents(currentEvents =>
      currentEvents.map((event, i) => i === index ? updatedEvent : event)
    );
  };

  // Wishlist: prepare for inline editing/assignment (future)
  const [editableWishlist, setEditableWishlist] = useState(
    wishlist.map(item => ({ ...item, selected: item.selected !== false }))
  );
  const handleWishlistUpdate = (index, updatedItem) => {
    setEditableWishlist(currentItems =>
      currentItems.map((item, i) => i === index ? updatedItem : item)
    );
  };

  const totalItems = editableTasks.length + editableEvents.length + editableWishlist.length;

  if (totalItems === 0) {
    return null;
  }

  return (
    <div className="bg-white border-t border-gray-200 overflow-hidden">
      {/* Compact Header */}
      <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">
          {t('reviewSuggestions')} ({totalItems})
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-7 w-7 p-0 text-gray-400 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Compact Content */}
      <div className="p-3 space-y-3 max-h-96 overflow-y-auto">{/* Tasks Section */}
        {editableTasks.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{t('tasks')} ({editableTasks.length})</span>
            </div>
            {editableTasks.map((task, i) => (
              <div key={i} className="bg-emerald-50/50 rounded p-2 border border-emerald-100">
                <InlineTaskReview
                  task={task}
                  taskIndex={i}
                  familyMembers={familyMembers}
                  onTaskUpdate={handleTaskUpdate}
                />
              </div>
            ))}
          </div>
        )}

        {/* Events Section */}
        {editableEvents.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
              <Calendar className="h-3.5 w-3.5" />
              <span>{t('events')} ({editableEvents.length})</span>
            </div>
            {editableEvents.map((event, i) => (
              <div key={i} className="bg-blue-50/50 rounded p-2 border border-blue-100">
                <InlineEventReview
                  event={event}
                  eventIndex={i}
                  familyMembers={familyMembers}
                  onEventUpdate={handleEventUpdate}
                />
              </div>
            ))}
          </div>
        )}

        {/* Wishlist Section */}
        {editableWishlist.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-purple-700">
              <Star className="h-3.5 w-3.5" />
              <span>{t('wishlist')} ({editableWishlist.length})</span>
            </div>
            {editableWishlist.map((item, i) => (
              <div key={i} className="bg-purple-50/50 rounded p-2 border border-purple-100">
                <InlineWishlistReview
                  item={item}
                  itemIndex={i}
                  familyMembers={familyMembers}
                  onWishlistUpdate={handleWishlistUpdate}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compact Footer */}
      <div className="bg-gray-50 px-3 py-2 flex justify-end gap-2 border-t border-gray-100">
        <Button 
          variant="outline" 
          size="sm"
          onClick={onCancel} 
          disabled={isSubmitting || isLoading}
          className="h-8 px-4 text-xs"
        >
          {cancelLabel || t('cancel')}
        </Button>
        <Button
          size="sm"
          onClick={async () => {
            setIsSubmitting(true);
            try {
              await onConfirm({
                tasks: editableTasks.filter(t => t.selected).map(({ selected, ...rest }) => rest),
                events: editableEvents.filter(e => e.selected).map(({ selected, ...rest }) => rest),
                items: editableWishlist.filter(w => w.selected).map(({ selected, ...rest }) => rest),
              });
            } finally {
              setIsSubmitting(false);
            }
          }}
          disabled={isSubmitting || isLoading}
          className="h-8 px-6 text-xs bg-blue-600 hover:bg-blue-700"
        >
          {(isSubmitting || isLoading) && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {confirmLabel || t('confirmAndAdd')}
        </Button>
      </div>
    </div>
  );
}
