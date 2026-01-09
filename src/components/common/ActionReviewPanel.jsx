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
    <div className="bg-white border-t-2 border-blue-100 overflow-hidden shadow-lg">
      {/* Compact Header */}
      <div className="px-4 py-3 bg-blue-50 border-b border-blue-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-blue-900">
          {t('reviewSuggestions')} · {totalItems} {totalItems === 1 ? 'item' : 'items'}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-7 w-7 p-0 text-blue-400 hover:text-blue-600 hover:bg-blue-100"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Compact Content */}
      <div className="p-4 space-y-3 max-h-96 overflow-y-auto bg-gray-50">{/* Tasks Section */}
        {editableTasks.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-white px-2 py-1.5 rounded-md border border-emerald-200">
              <CheckSquare className="h-4 w-4" />
              <span>{t('tasks')} · {editableTasks.length}</span>
            </div>
            {editableTasks.map((task, i) => (
              <div key={i} className="bg-white rounded-lg p-3 border border-emerald-200 shadow-sm hover:shadow-md transition-shadow">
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
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 bg-white px-2 py-1.5 rounded-md border border-blue-200">
              <Calendar className="h-4 w-4" />
              <span>{t('events')} · {editableEvents.length}</span>
            </div>
            {editableEvents.map((event, i) => (
              <div key={i} className="bg-white rounded-lg p-3 border border-blue-200 shadow-sm hover:shadow-md transition-shadow">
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
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-700 bg-white px-2 py-1.5 rounded-md border border-purple-200">
              <Star className="h-4 w-4" />
              <span>{t('wishlist')} · {editableWishlist.length}</span>
            </div>
            {editableWishlist.map((item, i) => (
              <div key={i} className="bg-white rounded-lg p-3 border border-purple-200 shadow-sm hover:shadow-md transition-shadow">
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
      <div className="bg-white px-4 py-3 flex justify-end gap-3 border-t border-gray-200">
        <Button 
          variant="outline" 
          size="sm"
          onClick={onCancel} 
          disabled={isSubmitting || isLoading}
          className="h-9 px-5 text-sm border-gray-300"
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
