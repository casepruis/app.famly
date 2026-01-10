# Email Connector - AI Agent Integration Plan

## Current Status ✅

The email connector has been reorganized for agentic approach:

### 1. **EmailConnectorSettings Component** (FamilyMemberPage)
- Location: `src/components/connectors/EmailConnectorSettings.jsx`
- Purpose: Gmail OAuth connection/disconnection
- UI: Compact settings card with connection status
- User Flow: User configures Gmail connection per family member

### 2. **EmailInbox Page** (Dedicated Email Page)
- Location: `src/pages/EmailInbox.jsx`
- Purpose: Scan emails and interact with extracted items
- Features:
  - Family member selector
  - Email scanning with AI extraction
  - Preview extracted events/tasks
  - Add to calendar/tasks
- Route: `/emailinbox`
- Sidebar: "Email" menu item (Mail icon)

### 3. **Translations**
- Added `email: 'Email'` to sidebar menu
- Added `emailInbox.*` translations (EN, NL)
- Includes: title, subtitle, empty states, error messages

## Next Steps: AI Assistant Integration

### Phase 1: Add Email Tools to Agent System

**Backend Changes Needed** (`app.famly.ai.backend`):

1. **Create Email Agent Tools** (`app/agents/email_tools.py`):
   ```python
   from app.services.gmail_connector import GmailConnectorService
   
   async def scan_family_emails(family_id: str, days: int = 2):
       """Scan all connected Gmail accounts in family"""
       # Get all family members with connected Gmail
       # Scan each account
       # Return aggregated items
       
   async def add_email_to_calendar(item_data: dict, family_id: str):
       """Add email-extracted item to calendar"""
       # Validate and create ScheduleEvent
       
   async def add_email_to_tasks(item_data: dict, family_id: str):
       """Add email-extracted item to tasks"""
       # Validate and create Task
   ```

2. **Register Tools with Agent** (`app/agents/planning_agent.py`):
   ```python
   from app.agents.email_tools import (
       scan_family_emails,
       add_email_to_calendar,
       add_email_to_tasks
   )
   
   # Add to agent's tool list
   tools = [
       # ... existing tools
       scan_family_emails,
       add_email_to_calendar,
       add_email_to_tasks,
   ]
   ```

3. **Add Email Context to Agent Prompts**:
   - Update system prompts to mention email scanning capability
   - Add examples: "Scan my emails for appointments", "Add that dinner from email to calendar"

### Phase 2: AI Assistant UI Integration

**Frontend Changes** (`app.famly.ai`):

1. **Update AIAssistant Page** (`src/pages/AIAssistant.jsx`):
   - Already has `UnifiedAIAssistant` component
   - No UI changes needed - agent will handle email requests naturally

2. **Add Email Context to Voice Chat** (`src/components/ai/UnifiedAIAssistant.jsx`):
   - Agent should be aware of connected Gmail accounts
   - Can suggest scanning emails proactively

3. **Toast Notifications**:
   - When AI scans emails: "Found X items from emails"
   - When AI adds items: "Added event from email: [title]"

### Phase 3: Smart Email Suggestions

**Advanced Features**:

1. **Proactive Scanning**:
   - AI checks for new important emails daily
   - Suggests adding items to calendar/tasks
   - "I noticed you have a dentist appointment on Friday - want to add it to your calendar?"

2. **Email-based Insights**:
   - Detect scheduling conflicts with email events
   - Remind about upcoming appointments from emails
   - Suggest follow-ups based on email content

3. **Smart Categorization**:
   - AI learns from user's email patterns
   - Automatically categorizes email items (school, work, social, etc.)
   - Assigns to correct family members

## User Experience Flow

### Current (Manual):
1. User goes to FamilyMemberPage
2. Connects Gmail
3. Goes to Email page
4. Clicks "Scan emails"
5. Reviews items
6. Manually adds to calendar/tasks

### Future (Agentic):
1. User asks AI: "Check my emails for appointments"
2. AI scans connected Gmail accounts
3. AI presents findings: "Found 3 appointments:"
4. User: "Add the dentist appointment to calendar"
5. AI adds it automatically

OR

1. User asks AI: "Plan my week"
2. AI automatically scans emails as part of planning
3. AI: "I found a dinner reservation on Friday - added to calendar"
4. AI: "Also found a school event on Tuesday - want to add it?"

## Technical Considerations

### Security & Privacy:
- ✅ OAuth tokens stored securely (per family member)
- ✅ Read-only Gmail access (gmail.readonly scope)
- ✅ No email content stored (only extracted metadata)
- ⚠️ Agent should only scan emails for requesting user or their family

### Performance:
- Email scanning can take 5-15 seconds (LLM processing)
- Use real-time voice agent for quick responses: "Scanning your emails..."
- Use planning agent for actual scanning and extraction

### Error Handling:
- Gmail token expired → Prompt user to reconnect
- No connected Gmail → Suggest connecting in settings
- Scanning failures → Clear error messages

## Implementation Priority

**HIGH** (Next Sprint):
- [ ] Create `email_tools.py` with basic scan/add functions
- [ ] Register tools with planning agent
- [ ] Test AI commands: "scan my emails", "add email items"

**MEDIUM** (Following Sprint):
- [ ] Proactive email scanning suggestions
- [ ] Email-based insights integration
- [ ] Multi-member email aggregation

**LOW** (Future Enhancement):
- [ ] Smart categorization learning
- [ ] Email pattern detection
- [ ] Follow-up reminders

## Testing Checklist

- [ ] User can ask AI to scan emails
- [ ] AI correctly extracts email items
- [ ] AI can add events from emails to calendar
- [ ] AI can add tasks from emails to task list
- [ ] AI respects family member boundaries (only scan own/family emails)
- [ ] Error handling works (expired tokens, no connection)
- [ ] Performance acceptable (< 20 seconds for scan + add)

---

**Created**: January 10, 2026  
**Status**: Phase 0 Complete (UI Reorganization) ✅  
**Next**: Phase 1 (Backend Agent Tools) 🔄
