# Action Review Panel Instructions

## File: `src/components/common/ActionReviewPanel.jsx`

### Overview
Professional confirmation interface for AI suggestions, embedded within chat bubbles. Handles events, tasks, and wishlist items with inline editing and family member assignment.

### Key Learnings & Best Practices

#### 1. **Family Member Assignment Fields**
- **Backend sends**: `family_member_ids: ["id1", "id2"]` 
- **Frontend expects**: `assigned_to: ["id1", "id2"]` for checkbox state
- **Conversion**: Handled automatically in UnifiedAIAssistant.jsx

#### 2. **Checkbox Pre-selection Logic**
```jsx
// CRITICAL: Check assigned_to field for checkbox state
const isChecked = (event.assigned_to || []).includes(member.id);

// NOT family_member_ids - that's the backend field
// assigned_to is the frontend field after conversion
```

#### 3. **Component Architecture**
- **ActionReviewPanel**: Container component with unified design
- **InlineEventReview**: Handles event-specific editing (date, time, assignments)
- **InlineTaskReview**: Handles task-specific editing (due date, priority, assignments) 
- **InlineWishlistReview**: Handles wishlist items

#### 4. **Embedding Pattern**
```jsx
// Embedded within chat messages, not separate modal
<div className="bg-white rounded-2xl shadow-lg border border-gray-100">
  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-2">
    {/* Compact header */}
  </div>
  <div className="p-4 space-y-4">
    {/* Content sections */}
  </div>
</div>
```

#### 5. **State Management Pattern**
```jsx
// Each suggestion type has its own editable state
const [editableTasks, setEditableTasks] = useState(
  tasks.map(task => ({ ...task, selected: task.selected !== false }))
);

// Update handlers for each type
const handleTaskUpdate = (index, updatedTask) => {
  setEditableTasks(currentTasks =>
    currentTasks.map((task, i) => i === index ? updatedTask : task)
  );
};
```

#### 6. **Visual Design Guidelines**
- **Colors**: Blue theme for consistency with chat design
- **Typography**: Small, professional font sizes
- **Spacing**: Compact but readable layout
- **Icons**: Lucide React icons for consistency

### Recent Changes (Dec 31, 2025)
1. **Unified embedding**: Panel now appears within chat bubbles, not separate
2. **Checkbox validation**: Proper handling of assigned_to vs family_member_ids
3. **Visual hierarchy**: Improved spacing and color scheme
4. **Error resilience**: Better handling of missing family member data

### Integration Points
- **UnifiedAIAssistant**: Embeds this component in chat messages
- **InlineReview Components**: Delegates specific editing to specialized components
- **Backend API**: Receives confirmation data for actual creation

### Testing Guidelines
- Verify checkboxes are pre-checked when family members are auto-assigned
- Test editing capabilities (dates, assignments, descriptions)
- Ensure proper visual integration within chat bubbles
- Check responsive design on different screen sizes

### Data Flow
1. Backend sends suggestions with `family_member_ids`
2. UnifiedAIAssistant converts to `assigned_to`
3. ActionReviewPanel renders with pre-checked boxes
4. User can modify selections
5. Confirmation sends final data to backend