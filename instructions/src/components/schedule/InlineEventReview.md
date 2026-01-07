# Inline Event Review Instructions

## File: `src/components/schedule/InlineEventReview.jsx`

### Overview
Specialized component for editing event suggestions within the ActionReviewPanel. Handles date/time selection, family member assignment, and event details modification.

### Key Learnings & Best Practices

#### 1. **Family Member Assignment Logic**
```jsx
// Use assigned_to field (converted from family_member_ids by parent)
const handleMemberToggle = (memberId) => {
  const currentAssignments = event.assigned_to || [];
  const newAssignments = currentAssignments.includes(memberId)
    ? currentAssignments.filter(id => id !== memberId)
    : [...currentAssignments, memberId];
    
  onUpdate({ ...event, assigned_to: newAssignments });
};

// CRITICAL: Check assigned_to for checkbox state, not family_member_ids
const isChecked = (event.assigned_to || []).includes(member.id);
```

#### 2. **Date/Time Handling Pattern**
```jsx
// Separate date and time inputs for better UX
const formatDateForInput = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
};

const formatTimeForInput = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toTimeString().slice(0, 5); // HH:MM
};

// Combine date and time back to ISO string
const handleDateTimeChange = (dateStr, timeStr) => {
  const combinedDateTime = `${dateStr}T${timeStr}:00`;
  onUpdate({ ...event, start_date: combinedDateTime });
};
```

#### 3. **Form Input Patterns**
```jsx
// Controlled inputs with proper labeling
<div className="grid grid-cols-2 gap-3">
  <div>
    <label className="block text-xs font-medium text-gray-600 mb-1">
      Date
    </label>
    <input
      type="date"
      value={formatDateForInput(event.start_date)}
      onChange={(e) => handleDateTimeChange(e.target.value, formatTimeForInput(event.start_date))}
      className="w-full px-2 py-1 border border-gray-200 rounded text-sm"
    />
  </div>
  <div>
    <label className="block text-xs font-medium text-gray-600 mb-1">
      Time
    </label>
    <input
      type="time"
      value={formatTimeForInput(event.start_date)}
      onChange={(e) => handleDateTimeChange(formatDateForInput(event.start_date), e.target.value)}
      className="w-full px-2 py-1 border border-gray-200 rounded text-sm"
    />
  </div>
</div>
```

#### 4. **Selection State Management**
```jsx
// Toggle between selected/unselected for entire event
const handleSelectionToggle = () => {
  onUpdate({ ...event, selected: !event.selected });
};

// Visual feedback for selection state
<div className={`rounded-lg border-2 p-3 ${
  event.selected 
    ? 'border-blue-300 bg-blue-50' 
    : 'border-gray-200 bg-gray-50'
}`}>
```

#### 5. **Compact Layout Design**
```jsx
// Efficient space usage with grid layouts
<div className="space-y-3">
  {/* Title and selection */}
  <div className="flex items-center justify-between">
    <input
      type="text"
      value={event.title || ''}
      onChange={(e) => onUpdate({ ...event, title: e.target.value })}
      className="flex-1 font-medium border-none bg-transparent focus:outline-none"
      placeholder="Event title"
    />
    <input
      type="checkbox"
      checked={event.selected !== false}
      onChange={handleSelectionToggle}
      className="ml-2 text-blue-600"
    />
  </div>
  
  {/* Date/Time grid */}
  {/* Family member grid */}
</div>
```

### Recent Changes (Dec 31, 2025)
1. **Field compatibility**: Now uses `assigned_to` instead of `family_member_ids`
2. **Compact design**: Optimized for embedding within chat bubbles
3. **Better UX**: Separate date/time inputs, clearer labeling
4. **Selection feedback**: Visual indication of selected state

### Architecture Principles
- **Controlled Components**: All inputs managed via props and callbacks
- **Single Source of Truth**: Parent component owns all event state
- **Immediate Updates**: Changes reflected in real-time via onUpdate callback
- **Accessibility**: Proper labels and keyboard navigation

### Integration Points
- **ActionReviewPanel**: Parent component that manages overall state
- **Family Context**: Access to family member information for assignments
- **Date/Time Handling**: ISO string conversion for backend compatibility

### Testing Guidelines
- Test date/time input with various formats and edge cases
- Verify family member assignment toggles work correctly
- Check selection state visual feedback
- Test with events missing optional fields (time, assignments)
- Validate proper data flow to parent component

### Common Pitfalls
- **Don't use family_member_ids**: Always use assigned_to for frontend state
- **Time zone handling**: Be aware of browser time zone conversion
- **Null safety**: Handle missing dates, times, and assignments gracefully
- **State mutation**: Always create new objects, don't mutate props

### Data Validation
- **Required fields**: Title is required, date is optional
- **Date format**: Must be valid ISO 8601 string for backend
- **Family member IDs**: Must exist in current family context
- **Selection state**: Defaults to true if not specified

### Performance Notes
- **Debounce text inputs**: For high-frequency updates like title typing
- **Memoize calculations**: Date/time formatting functions
- **Minimize re-renders**: Use React.memo if parent re-renders frequently