# Unified AI Assistant Instructions

## File: `src/components/ai/UnifiedAIAssistant.jsx`

### Overview
Main chat interface component that handles AI conversations and embeds suggestion confirmations within chat bubbles. Central orchestrator for family management AI interactions.

### Key Learnings & Best Practices

#### 1. **Family Member ID Mapping**
```jsx
// CRITICAL: Convert family_member_ids to assigned_to for frontend use
const processedSuggestions = {
  ...suggestions,
  events: suggestions.events?.map(event => ({
    ...event,
    assigned_to: event.family_member_ids || event.assigned_to || []
  })) || [],
  tasks: suggestions.tasks?.map(task => ({
    ...task,
    assigned_to: task.family_member_ids || task.assigned_to || []
  })) || []
};
```

#### 2. **Unified Chat Bubble Architecture**
```jsx
// Suggestions embedded within assistant messages, not separate
<div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
  <div className={`rounded-2xl p-4 ${
    msg.role === 'user' 
      ? 'bg-blue-600 text-white max-w-xs' 
      : 'bg-gray-100 text-gray-900 max-w-2xl' // Wider for suggestions
  }`}>
    {msg.content}
    {/* ActionReviewPanel embedded here */}
    {msg.suggestions && (
      <div className="mt-3 border-t border-gray-200 pt-3">
        <ActionReviewPanel suggestions={processedSuggestions} />
      </div>
    )}
  </div>
</div>
```

#### 3. **Message State Management**
```jsx
// Store suggestions directly in message object
const newMessage = {
  id: Date.now(),
  role: 'assistant',
  content: data.message,
  suggestions: data.suggestions, // Embedded suggestions
  timestamp: new Date().toISOString()
};
```

#### 4. **API Integration Pattern**
```jsx
// Multi-agent confirmation endpoint
const confirmResponse = await fetch('/api/agents/confirm', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    events: confirmedEvents,
    tasks: confirmedTasks,
    wishlist_items: confirmedWishlistItems
  })
});
```

#### 5. **Loading States & Error Handling**
```jsx
// Show loading indicator while processing
setIsLoading(true);
try {
  const response = await fetch('/api/agents/smart-suggestions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: inputMessage })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  
  const data = await response.json();
  // Process response...
} catch (error) {
  console.error('Error:', error);
  // Show error message to user
} finally {
  setIsLoading(false);
}
```

#### 6. **Voice Chat Integration**
```jsx
// Voice mode handling with different UI state
{isVoiceMode ? (
  <VoiceChatInterface />
) : (
  <div className="chat-interface">
    {/* Text chat interface */}
  </div>
)}
```

### Recent Changes (Dec 31, 2025)
1. **Embedded suggestions**: ActionReviewPanel now appears within chat bubbles
2. **Field mapping**: Automatic conversion from `family_member_ids` to `assigned_to`
3. **Wider chat bubbles**: Assistant messages use `max-w-2xl` for suggestion content
4. **Border separation**: Visual separator between message text and embedded suggestions

### Architecture Principles
- **Single Source of Truth**: Messages contain all conversation state
- **Embedded UI**: Suggestions integrated into chat flow, not separate modals
- **Field Normalization**: Backend and frontend field naming differences handled transparently
- **Progressive Enhancement**: Works with and without suggestions

### Integration Points
- **ActionReviewPanel**: Embedded for suggestion confirmation
- **VoiceChatInterface**: Alternative mode for voice interactions
- **Backend API**: `/api/agents/smart-suggestions` and `/api/agents/confirm`
- **FamilyDataContext**: Access to family member information

### Testing Guidelines
- Test with and without suggestions in responses
- Verify family member ID conversion works correctly
- Check visual integration of embedded ActionReviewPanel
- Test loading states and error handling
- Validate confirmation workflow end-to-end

### Performance Considerations
- Avoid re-rendering entire message list on updates
- Use React.memo for expensive child components
- Batch state updates when processing suggestions
- Implement message virtualization for long conversations

### Data Flow
1. User sends message via input
2. Backend processes with multi-agent system
3. Response includes message + suggestions
4. Family member IDs converted to assigned_to
5. ActionReviewPanel embedded in chat bubble
6. User confirms → creates actual items
7. Confirmation response updates conversation