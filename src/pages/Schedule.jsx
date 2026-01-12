console.log("📦 Schedule module evaluated");

// Helper to trigger a push notification via the service worker
async function triggerPushNotification({ title, body, url }) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/badge-72.png',
          data: { url: url || '/' },
        });
      } else {
        new Notification(title, { body, icon: '/icons/icon-192.png' });
      }
    } catch (e) {
      // fallback: ignore
    }
  }
}
// src/pages/Schedule.jsx
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
// --- WebSocket for real-time event updates ---
const useEventWebSocket = (reload) => {
  const wsRef = useRef(null);
  useEffect(() => {
    if (!reload) return;
    let ws;
    try {
      const token = localStorage.getItem("famlyai_token");
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host = window.location.host;
      const WS_BASE = (import.meta)?.env?.VITE_WS_BASE || `${protocol}//${host}`;
      ws = new window.WebSocket(`${WS_BASE}/ws?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;
      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data && (
            data.type === 'schedule_event_created' ||
            data.type === 'schedule_event_updated' ||
            data.type === 'schedule_event_deleted')) {
            // Data updates handled by FamilyDataContext WebSocket - no manual reload needed
            console.log('🔍 [OPTIMIZATION] Schedule WebSocket update - no manual reload needed');
          }
        } catch {}
      };
    } catch {}
    return () => { try { ws && ws.close(); } catch {} };
  }, []);
};
import { ScheduleEvent, FamilyMember, User, Task } from "@/api/entities";
import {
  addDays, addWeeks, addMonths, addYears, subWeeks, getHours,
  parseISO, startOfDay, endOfDay, startOfWeek, format
} from "date-fns";
import { nl, es, fr, de, it, pt } from 'date-fns/locale';
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useFamilyData } from "@/hooks/FamilyDataContext";
import { createPageUrl } from "@/utils";
import { useLanguage } from "@/components/common/LanguageProvider";
import { useHeaderActions } from "@/pages/Layout";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Check, Users, LayoutGrid, CalendarDays, Maximize, Minimize, Star, ChevronLeft, ChevronRight, Calendar, Settings, AlertTriangle, Trash2 } from "lucide-react";
import Joyride from "../components/common/Joyride";
import { useToast } from "@/components/ui/use-toast";

import WeeklyCalendar from "../components/schedule/WeeklyCalendar";
import PaperWeeklyCalendar from "../components/schedule/PaperWeeklyCalendar";
import ResourceCalendar from "../components/schedule/ResourceCalendar";
import ScheduleSidebar from "../components/schedule/ScheduleSidebar";
import EventDialog from "../components/schedule/EventDialog";
import AIReviewDialog from "../components/schedule/AIReviewDialog";
import { InvokeLLMNormalized } from "@/api/integrations"; // make sure you still have this client
import { AIAgent } from "@/api/aiAgent";
import { createEventService } from "@/services/eventCreationService";

const scheduleTourSteps = [
  { target: '#calendar-view-toggle', title: 'Calendar Views', content: 'Switch between a traditional weekly calendar and a "By Member" view to see schedules from different perspectives.'},
  { target: '#weekly-calendar', title: 'The Family Calendar', content: 'This is your weekly view. Click on any time slot to quickly add a new event for that time.' },
  { target: '#schedule-filters', title: 'Filter Your View', content: 'Focus on specific family members by selecting or deselecting them here. This helps simplify busy schedules!' },
  { target: '#schedule-sidebar', title: 'Add Events & See Today', content: "Use this area to add a new event anytime or see what's happening today at a glance." },
  { target: '#sidebar-dashboard', title: 'Navigate Anywhere', content: 'Use the main sidebar to easily jump to other parts of the app, like your tasks or family settings.' },
];

import { MemberFilterPills } from "../components/common/MemberFilterPills";

const generateRecurringEvents = (baseEvent) => {
  if (!baseEvent.is_recurring) return [{ ...baseEvent, recurrence_id: null }];

  const events = [];
  const recurrenceId = crypto.randomUUID();
  const startDate = parseISO(baseEvent.start_time);
  const endDate = parseISO(baseEvent.end_time);
  const duration = endDate.getTime() - startDate.getTime();

  let limit = 1;
  switch (baseEvent.recurrence_pattern) {
    case "daily": limit = 90; break;
    case "weekly": limit = 52; break;
    case "monthly": limit = 12; break;
    case "yearly": limit = 5; break;
    default: limit = 1; break;
  }

  for (let i = 0; i < limit; i++) {
    let nextStartDate = startDate;
    switch (baseEvent.recurrence_pattern) {
      case "daily": nextStartDate = addDays(startDate, i); break;
      case "weekly": nextStartDate = addWeeks(startDate, i); break;
      case "monthly": nextStartDate = addMonths(startDate, i); break;
      case "yearly": nextStartDate = addYears(startDate, i); break;
      default: nextStartDate = startDate; break;
    }
    const nextEndDate = new Date(nextStartDate.getTime() + duration);
    events.push({
      ...baseEvent,
      start_time: nextStartDate.toISOString(),
      end_time: nextEndDate.toISOString(),
      recurrence_id: recurrenceId,
    });
  }
  return events;
};

export default function Schedule() {
  // Verify proper mount/unmount
  useEffect(() => {
    console.log("✅ Schedule MOUNTED");
    return () => console.log("❌ Schedule UNMOUNTED");
  }, []);

  // Request tracking for debugging
  const requestTracker = useRef({
    requests: [],
    log(operation, details) {
      const timestamp = new Date().toISOString();
      this.requests.push({ timestamp, operation, details });
      console.log(`🔍 [SCHEDULE-REQUEST] ${operation}`, details);
      
      // Warn about potential duplicates in last 2 seconds
      const recent = this.requests.filter(r => 
        Date.now() - new Date(r.timestamp).getTime() < 2000 && 
        r.operation === operation
      );
      if (recent.length > 1) {
        console.warn(`⚠️ [DUPLICATE] ${operation} called ${recent.length} times in 2s`);
      }
    }
  });
  const { user, family, members: familyMembers, events, isLoading, error } = useFamilyData();
  const { setHeaderActions } = useHeaderActions();
  // WebSocket updates handled by FamilyDataContext
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [currentViewDate, setCurrentViewDate] = useState(new Date());
  const [currentWeek, setCurrentWeek] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [runTour, setRunTour] = useState(false);
  const [reviewData, setReviewData] = useState(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [calendarView, setCalendarView] = useState("paper");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dashboardFavorite, setDashboardFavorite] = useState(null);
  const [isMembersSidebarOpen, setIsMembersSidebarOpen] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingDelete, setIsLoadingDelete] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const familyId = user?.family_id;
  
  const navigate = useNavigate();
  const location = useLocation();
  const { t, currentLanguage } = useLanguage();
  const locale = useMemo(() => ({ nl, es, fr, de, it, pt, en: undefined })[currentLanguage] || undefined, [currentLanguage]);
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Wrap functions in useCallback to prevent infinite re-renders in useMemo dependencies
  const toggleFullscreen = useCallback(() => setIsFullscreen((s) => !s), []);

  const navigateWeek = useCallback((direction) => {
    const newWeek = direction === 'next' ? addWeeks(currentWeek, 1) : subWeeks(currentWeek, 1);
    setCurrentWeek(newWeek);
    setCurrentViewDate(newWeek);
  }, [currentWeek]);

  const goToToday = useCallback(() => {
    const today = new Date();
    setCurrentWeek(startOfWeek(today, { weekStartsOn: 1 }));
    setCurrentViewDate(today);
  }, []);

  const handleDateSelect = useCallback((date) => {
    const newWeek = startOfWeek(date, { weekStartsOn: 1 });
    setCurrentWeek(newWeek);
    setCurrentViewDate(newWeek);
    setIsPickerOpen(false);
  }, []);

  const handleViewChange = useCallback(async (newView) => {
    setCalendarView(newView);
    // Map UI values to DB values: "paper" UI -> "weekly" DB
    const dbValue = newView === 'paper' ? 'weekly' : newView;
    try {
      await User.updateMyUserData({ preferred_calendar_view: dbValue });
    } catch (error) {
      console.error("Failed to save view preference:", error);
    }
  }, []);

  const handleDashboardFavoriteToggle = useCallback(async () => {
    // Simply set current view as favorite (no toggle off - switch to other view to change)
    setDashboardFavorite(calendarView);
    // Map UI values to DB values: "paper" UI -> "weekly" DB, "resource" stays "resource"
    const dbValue = calendarView === 'paper' ? 'weekly' : calendarView;
    console.log('🔍 [Schedule] Setting dashboard favorite:', calendarView, '(saving to DB as:', dbValue, ')');
    try {
      await User.updateMyUserData({ dashboard_favorite_view: dbValue });
      toast({
        title: t("dashboardFavoriteSet") || "Dashboard favorite set",
        description: `${calendarView === "paper" ? t("weekly") : t("byMember")} view will be used on dashboard`,
        duration: 5000
      });
    } catch (error) {
      console.error("Failed to save dashboard favorite:", error);
    }
  }, [calendarView, t, toast]);

  // Force fullscreen off when navigating away to prevent overlay trap
  useEffect(() => {
    setIsFullscreen(false);
  }, [location.pathname]);

  const didInitRef = useRef(false);

  useEffect(() => {
    // ❌ Never redirect from inside Schedule
    if (user && !user.family_id) {
      return;
    }

    // ✅ Run this logic only once on initial mount
    if (didInitRef.current) return;
    didInitRef.current = true;

    // Load user preferences
    (async () => {
      try {
        const response = await fetch('/api/users/me', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('famlyai_token')}`,
            'Content-Type': 'application/json'
          }
        });
        if (response.ok) {
          const userData = await response.json();
          console.log("🔍 [Schedule] Loaded user preferences:", userData);
          if (userData.preferred_calendar_view) {
            // Map DB values to UI values: "weekly" DB -> "paper" UI
            const uiView = userData.preferred_calendar_view === 'weekly' ? 'paper' : userData.preferred_calendar_view;
            setCalendarView(uiView);
            console.log("🔍 [Schedule] Set calendarView to:", uiView, "(from DB value:", userData.preferred_calendar_view, ")");
          }
          if (userData.dashboard_favorite_view) {
            // Map DB values to UI values: "weekly" DB -> "paper" UI
            const uiFavorite = userData.dashboard_favorite_view === 'weekly' ? 'paper' : userData.dashboard_favorite_view;
            setDashboardFavorite(uiFavorite);
            console.log("🔍 [Schedule] Set dashboardFavorite to:", uiFavorite, "(from DB value:", userData.dashboard_favorite_view, ")");
          }
        }
      } catch (error) {
        console.warn("[Schedule] Could not load user preferences:", error);
      }
    })();

    const handleAction = (event) => {
      const action = event.detail.action;
      if (action === "new") {
        setSelectedEvent(null);
        setSelectedTimeSlot(null);
        setIsEventDialogOpen(true);
      } else if (action === "tour") {
        setRunTour(true);
      }
    };

    window.addEventListener("actionTriggered", handleAction);

    // const action = searchParams.get("action");
    // if (action === "new") {
    //   setSelectedEvent(null);
    //   setSelectedTimeSlot(null);
    //   setIsEventDialogOpen(true);
    //   setSearchParams({});
    // } else if (action === "tour") {
    //   setRunTour(true);
    //   setSearchParams({});
    // }

    const action = searchParams.get("action");
    if (action === "new") {
      setSelectedEvent(null);
      setSelectedTimeSlot(null);
      setIsEventDialogOpen(true);
    } else if (action === "tour") {
      setRunTour(true);
    }

    if (action) {
      navigate(location.pathname, { replace: true });
    }

    return () => {
      window.removeEventListener("actionTriggered", handleAction);
    };
  }, []);

  // Memoize header actions JSX to prevent infinite loop
  const headerActionsJSX = useMemo(() => (
      <>
        <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="text-sm font-medium">
              {format(currentWeek, 'MMMM yyyy', { locale })}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <CalendarPicker
              mode="single"
              selected={currentWeek}
              onSelect={handleDateSelect}
              locale={locale}
            />
          </PopoverContent>
        </Popover>

        <Button onClick={goToToday} variant="outline" size="sm">
          {t('today') || 'Today'}
        </Button>
        <Button onClick={() => navigateWeek('prev')} variant="ghost" size="icon" className="h-8 w-8">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button onClick={() => navigateWeek('next')} variant="ghost" size="icon" className="h-8 w-8">
          <ChevronRight className="w-4 h-4" />
        </Button>
        
        {/* Settings Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="h-8 w-8">
              <Settings className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{t('calendarSettings') || 'Calendar Settings'}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            <DropdownMenuRadioGroup value={calendarView} onValueChange={handleViewChange}>
              <DropdownMenuRadioItem value="paper">
                {t('weekly') || 'Weekly'}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="resource">
                {t('byMember') || 'By Member'}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem onClick={() => setIsMembersSidebarOpen(!isMembersSidebarOpen)}>
              <Users className="w-4 h-4 mr-2" />
              {isMembersSidebarOpen ? t('hideMembersFilter') || 'Hide Filters' : t('showMembersFilter') || 'Show Filters'}
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleDashboardFavoriteToggle}>
              <Star className={`w-4 h-4 mr-2 ${dashboardFavorite === calendarView ? 'fill-current text-yellow-500' : ''}`} />
              {t('setAsFavorite') || 'Set as Favorite'}
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={toggleFullscreen}>
              <Maximize className="w-4 h-4 mr-2" />
              {t('fullscreen') || 'Fullscreen'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>
  ), [calendarView, currentWeek, isPickerOpen, locale, t, isMembersSidebarOpen, dashboardFavorite, navigateWeek, goToToday, handleDateSelect, handleViewChange, handleDashboardFavoriteToggle, toggleFullscreen]);

  // Set header actions only when JSX changes
  // Clean up on unmount to prevent stale actions in other pages
  useEffect(() => {
    setHeaderActions(headerActionsJSX);
    return () => setHeaderActions(null);
  }, [headerActionsJSX, setHeaderActions]);



  const handleEventClick = useCallback((event) => {
    const eventDate = parseISO(event.start_time);
    setCurrentViewDate(eventDate);
    setSelectedEvent(event);
    setIsEventDialogOpen(true);
  }, []);

  const handleTimeSlotClick = useCallback((dateTime) => {
    setCurrentViewDate(dateTime);
    setSelectedTimeSlot({ date: dateTime, hour: getHours(dateTime) });
    setSelectedEvent(null);
    setIsEventDialogOpen(true);
  }, []);


  const handleProcessSave = async (eventData, _ignored, editType = "single") => {
    console.log('🚀 [SCHEDULE] ===== HANDLEPROCESSSAVE STARTED (v2.1) =====');
    console.log('🚀 [SCHEDULE] Timestamp:', new Date().toISOString());
    console.log('🚀 [SCHEDULE] eventData:', eventData?.title);
    console.log('🚀 [SCHEDULE] editType:', editType);
    console.log('🚀 [SCHEDULE] familyId from context:', familyId);
    
    setIsAiProcessing(true);
    try {
      // Use shared event service for AI processing
      const eventService = createEventService(familyId, familyMembers);
      const reviewPayload = await eventService.processAndSaveEvent(eventData, editType);
      
      // Add selected event data for editing context
      reviewPayload.initialData = selectedEvent;
      
      setReviewData(reviewPayload);
      setIsEventDialogOpen(false);

      // Show review dialog if there are either task suggestions OR planning insights
      const hasSuggestions = reviewPayload.aiResult?.suggestedTasks?.length > 0;
      const hasInsights = reviewPayload.planningInsights?.length > 0;
      
      if (hasSuggestions || hasInsights) {
        console.log('🔍 [SCHEDULE] Opening review dialog with:', {
          tasks: reviewPayload.aiResult?.suggestedTasks?.length || 0,
          insights: reviewPayload.planningInsights?.length || 0
        });
        // Keep spinner visible - will be hidden after save completes
        setIsReviewDialogOpen(true);
      } else {
        console.log('🔍 [SCHEDULE] No suggestions, proceeding directly to save');
        await handleConfirmSave(reviewPayload.originalEvent, [], editType);
        setIsAiProcessing(false);
      }
    } catch (err) {
      console.error("🚨 [SCHEDULE] ===== HANDLEPROCESSSAVE ERROR =====");
      console.error("🚨 [SCHEDULE] AI suggestion failed:", err);
      console.error("🚨 [SCHEDULE] Error name:", err.name);
      console.error("🚨 [SCHEDULE] Error message:", err.message);
      console.error("🚨 [SCHEDULE] Error stack:", err.stack);
      console.error("🚨 [SCHEDULE] ===== PROCEEDING TO SAVE WITHOUT AI =====");
      await handleConfirmSave(eventData, [], editType);
      setIsAiProcessing(false);
    }
  };



  const handleConfirmSave = async (finalEventData, tasksToCreate, editType = "single") => {
    console.log('🔍 [SCHEDULE] handleConfirmSave called with:', {
      finalEventData: finalEventData?.title,
      hasId: !!finalEventData?.id,
      recurrence_id: finalEventData?.recurrence_id,
      recurrence_pattern_id: finalEventData?.recurrence_pattern_id,
      is_recurring: finalEventData?.is_recurring,
      assignment_ids: finalEventData?.assignment_ids,
      tasksCount: tasksToCreate?.length,
      editType,
      fullEventData: finalEventData // Log the complete object
    });
    
    setIsSaving(true);
    try {
      // Check if this is an update based on the event data having an ID
      const isUpdate = !!(finalEventData && finalEventData.id);
      console.log('🔍 [SCHEDULE] isUpdate:', isUpdate, 'eventId:', finalEventData?.id);

      if (isUpdate) {
        const initialEvent = finalEventData; // Use the event data directly
        console.log('🔍 [SCHEDULE] initialEvent:', {
          id: initialEvent.id,
          title: initialEvent.title,
          recurrence_id: initialEvent.recurrence_id,
          recurrence_pattern_id: initialEvent.recurrence_pattern_id,
          is_recurring: initialEvent.is_recurring,
          assignment_ids: initialEvent.assignment_ids
        });
        const wasRecurring = initialEvent.is_recurring || !!initialEvent.recurrence_id;
        const isNowRecurring = finalEventData.is_recurring;

        if (!wasRecurring && isNowRecurring) {
          await ScheduleEvent.delete(initialEvent.id);
          const eventsToCreate = generateRecurringEvents({ ...finalEventData, family_id: familyId });
          await ScheduleEvent.bulkCreate(eventsToCreate);
          toast({ title: t("eventSeriesCreated"), description: t("eventSeriesCreatedDescription", { title: finalEventData.title }) , duration: 5000 });
        } else if (editType === "series" && wasRecurring) {
          // OUTLOOK-STYLE: Update master pattern only (fast!)
          if (!initialEvent.recurrence_pattern_id) {
            console.error('❌ [SCHEDULE] Cannot update series without pattern_id');
            toast({ 
              title: t("error") || "Error", 
              description: "Cannot update series: missing pattern ID. Please migrate this series first.",
              variant: "destructive",
              duration: 8000 
            });
            return;
          }
          
          console.log('🔍 [SCHEDULE] Updating master pattern:', initialEvent.recurrence_pattern_id);
          
          // Update the master pattern
          const response = await fetch(`/api/recurrence_patterns/${initialEvent.recurrence_pattern_id}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('famlyai_token')}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              title: finalEventData.title,
              description: finalEventData.description,
              category: finalEventData.category,
              location: finalEventData.location,
              family_member_ids: finalEventData.family_member_ids,
              start_time: finalEventData.start_time,
              end_time: finalEventData.end_time
            })
          });
          
          if (!response.ok) throw new Error('Failed to update pattern');
          
          toast({ 
            title: t("seriesUpdated") || "Series updated", 
            description: t("seriesUpdatedDescription", { title: finalEventData.title }) || `Updated master pattern for "${finalEventData.title}"`,
            duration: 5000 
          });
        } else {
          const updateData = { ...finalEventData };
          if (wasRecurring && (!isNowRecurring || editType === "single")) {
            updateData.is_recurring = false;
            updateData.is_series_exception = true;
            updateData.original_recurrence_id = initialEvent.recurrence_id;
            updateData.recurrence_id = null;
          }
          await ScheduleEvent.update(initialEvent.id, updateData);
          requestTracker.current.log('ScheduleEvent.update', { eventId: initialEvent.id });
          
          // Also create tasks for updated events if provided
          if (tasksToCreate && tasksToCreate.length > 0) {
            try {
              console.log('🔍 [SCHEDULE] Creating tasks for updated event');
              console.log('🔍 [SCHEDULE] tasksToCreate for update:', tasksToCreate);
              console.log('🔍 [SCHEDULE] initialEvent.id:', initialEvent.id);
              console.log('🔍 [SCHEDULE] familyId:', familyId);
              
              const tasksPayload = tasksToCreate.map((task, index) => {
                console.log(`🔍 [SCHEDULE] Processing update task ${index}:`, task);
                const payload = {
                  ...task,
                  family_id: familyId,
                  status: "todo",
                  ai_suggested: true,
                  related_event_id: initialEvent.id,
                };
                console.log(`🔍 [SCHEDULE] Update task ${index} payload:`, payload);
                return payload;
              });
              
              console.log('🔍 [SCHEDULE] Final tasks payload for update:', tasksPayload);
              
              // Validate payload before sending
              const invalidTasks = tasksPayload.filter(task => !task.title || !task.family_id);
              if (invalidTasks.length > 0) {
                console.error('🚨 [SCHEDULE] Invalid update tasks in payload:', invalidTasks);
                throw new Error(`Invalid update tasks detected: ${invalidTasks.length} tasks missing required fields`);
              }
              
              console.log('🔍 [SCHEDULE] About to call Task.bulkCreate for update with', tasksPayload.length, 'tasks');
              const createdTasks = await Task.bulkCreate(tasksPayload);
              console.log('🔍 [SCHEDULE] Update Task.bulkCreate returned:', createdTasks);
              requestTracker.current.log('Task.bulkCreate (update event)', { count: tasksPayload.length });
              console.log('🔍 [SCHEDULE] Tasks created successfully for update');
              toast({
                title: t("tasksCreated") || "Tasks Created",
                description: `${tasksToCreate.length} task(s) added to your list`,
                duration: 3000
              });
            } catch (taskError) {
              console.error('🚨 [SCHEDULE] Error creating tasks for update:', taskError);
              toast({
                title: "Error Creating Tasks",
                description: `Failed to create tasks: ${taskError.message || 'Unknown error'}`,
                variant: "destructive",
                duration: 5000
              });
            }
          }
          
          toast({
            title: t("eventUpdated"),
            description:
              t("eventUpdatedDescription", { title: finalEventData.title }) +
              (updateData.is_series_exception ? ` (${t("asSingleInstanceBreakingSeries")})` : ""),
            duration: 5000 
          });
        }
      } else {
        // Create new event
        console.log('🔍 [SCHEDULE] Creating new event - is_recurring:', finalEventData.is_recurring);
        console.log('🔍 [SCHEDULE] recurrence_pattern:', finalEventData.recurrence_pattern);
        console.log('🔍 [SCHEDULE] Full event data:', finalEventData);
        
        if (finalEventData.is_recurring) {
          // OUTLOOK-STYLE: Create recurrence pattern (1 DB row generates many occurrences)
          console.log('🔍 [SCHEDULE] Creating recurrence pattern');
          const patternData = {
            title: finalEventData.title,
            description: finalEventData.description || '',
            category: finalEventData.category || 'other',
            location: finalEventData.location || '',
            start_time: finalEventData.start_time,
            end_time: finalEventData.end_time,
            timezone: 'Europe/Amsterdam',
            recurrence_rule: finalEventData.recurrence_pattern, // daily/weekly/monthly/yearly
            recurrence_interval: 1,
            recurrence_end_date: null,
            recurrence_count: null,
            family_member_ids: finalEventData.family_member_ids || [],
          };
          
          // Import fetchWithAuth for authenticated API calls
          const { fetchWithAuth } = await import('@/api/entities');
          const createdPattern = await fetchWithAuth('/recurrence_patterns/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patternData),
          });
          
          console.log('✅ [SCHEDULE] Pattern created:', createdPattern.id);
          
          toast({
            title: t("eventSeriesCreated") || "Event series created",
            description: t("eventSeriesCreatedDescription", { title: finalEventData.title }) || `Created recurring pattern for ${finalEventData.title}`,
            duration: 5000
          });
        } else {
          // Single event
          const eventsToCreate = [{ ...finalEventData, family_id: familyId, recurrence_id: null }];
          const savedEvents = await ScheduleEvent.bulkCreate(eventsToCreate);
          requestTracker.current.log('ScheduleEvent.bulkCreate', { count: 1 });
          const primaryEventId = savedEvents.length > 0 ? savedEvents[0].id : null;

          if (tasksToCreate && tasksToCreate.length > 0 && primaryEventId) {
            try {
              console.log('🔍 [SCHEDULE] Creating tasks for new event');
              const tasksPayload = tasksToCreate.map((task) => ({
                ...task,
                family_id: familyId,
                status: "todo",
                ai_suggested: true,
                related_event_id: primaryEventId,
              }));
              
              await Task.bulkCreate(tasksPayload);
              requestTracker.current.log('Task.bulkCreate', { count: tasksPayload.length });
              console.log('🔍 [SCHEDULE] Tasks created successfully');
              toast({
                title: t("tasksCreated") || "Tasks Created",
                description: `${tasksToCreate.length} task(s) added to your list`,
                duration: 3000
              });
            } catch (taskError) {
              console.error('🚨 [SCHEDULE] Error creating tasks:', taskError);
              toast({
                title: "Error Creating Tasks",
                description: `Failed to create tasks: ${taskError.message || 'Unknown error'}`,
                variant: "destructive",
                duration: 5000
              });
            }
          }
          
          toast({
            title: t("eventCreated") || "Event created",
            description: t("eventCreatedDescription", { title: finalEventData.title}) || `${finalEventData.title} added to your schedule`,
            duration: 5000
          });
        }
      }
      
      // Close dialogs - WebSocket will handle data refresh
      setIsEventDialogOpen(false);
      setIsReviewDialogOpen(false);
      
      // --- Actionable notification for event assignees (toast + push) ---
      const assignees = Array.isArray(finalEventData.family_member_ids) ? finalEventData.family_member_ids : [];
      if (user && assignees.includes(user.id)) {
        let assignerName = user.name || "Someone";
        const notifTitle = t("event.assignedToYouTitle") || "New Event Scheduled";
        const notifBody = `${assignerName} scheduled an event for you: ${finalEventData.title}`;
        toast({ title: notifTitle, description: notifBody, duration: 5000 });
        // Push notification
        triggerPushNotification({
          title: notifTitle,
          body: notifBody,
          url: window.location.origin + createPageUrl ? createPageUrl('Schedule') : '/schedule',
        });
      }
    } catch (error) {
      console.error("Error during final save:", error);
      toast({ title: t("saveFailed"), description: t("somethingWentWrong"), variant: "destructive", duration: 5000  });
    } finally {
      setIsSaving(false);
      setIsAiProcessing(false);
      setIsReviewDialogOpen(false);
      setReviewData(null);
      setSelectedEvent(null);
      setSelectedTimeSlot(null);
      // WebSocket will handle data updates automatically
      console.log('🔍 [OPTIMIZATION] Skipping manual reload - WebSocket will update data');
    }
  };

  const handleDeleteEvent = async (event, deleteType = 'single') => {
    // deleteType can be: 'single', 'occurrence', 'series'
    if (deleteType === 'series') {
      await deleteEntireSeries(event);
    } else if (deleteType === 'occurrence') {
      await deleteSingleOccurrence(event);
    } else {
      await deleteSingleEvent(event);
    }
  };

  const deleteEntireSeries = async (event) => {
    let deletionSuccessful = false;
    try {
      setIsLoadingDelete(true);
      
      if (event.recurrence_pattern_id) {
        // OUTLOOK-STYLE: Delete the master pattern (fast!)
        console.log('🗑️ Deleting pattern:', event.recurrence_pattern_id);
        const response = await fetch(`/api/recurrence_patterns/${event.recurrence_pattern_id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('famlyai_token')}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to delete pattern');
        
        toast({ 
          duration: 5000,
          title: t("seriesDeleted") || "Series deleted",
          description: t("seriesDeletedDescription", { title: event.title, count: 0 }) || `Deleted series "${event.title}"`,
        });
        deletionSuccessful = true;
      } else {
        // LEGACY: Delete all individual events with same recurrence_id
        const allSeriesEvents = await ScheduleEvent.filter({ recurrence_id: event.recurrence_id });
        requestTracker.current.log('ScheduleEvent.filter', { recurrence_id: event.recurrence_id, count: allSeriesEvents.length });
        let deletedTasksCount = 0;

        for (const seriesEvent of allSeriesEvents) {
          const relatedTasks = (await Task.filter({ related_event_id: seriesEvent.id }))
            .filter((task) => task.related_event_id === seriesEvent.id);
          if (relatedTasks.length > 0) {
            for (const task of relatedTasks) await Task.delete(task.id);
            deletedTasksCount += relatedTasks.length;
          }
          await ScheduleEvent.delete(seriesEvent.id);
        }

        toast({ duration: 5000,
          title: t("seriesDeleted"),
          description: t("seriesDeletedDescription", { title: event.title, count: deletedTasksCount }),
        });
        deletionSuccessful = true;
      }
    } catch (error) {
      console.error("Error deleting event series:", error);
      toast({ title: t("deleteFailed"), description: t("couldNotDeleteSeries"), variant: "destructive", duration: 5000  });
    } finally {
      setIsLoadingDelete(false);
    }
  };

  const deleteSingleOccurrence = async (event) => {
    try {
      if (event.recurrence_pattern_id) {
        // OUTLOOK-STYLE: Create deletion exception (marks this occurrence as deleted)
        console.log('🗑️ Creating deletion exception for:', event.start_time);
        const response = await fetch(`/api/recurrence_patterns/${event.recurrence_pattern_id}/exceptions?exception_date=${encodeURIComponent(event.start_time)}&is_deletion=true`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('famlyai_token')}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to create deletion exception');
        
        toast({ 
          title: t("eventDeleted") || "Occurrence deleted", 
          description: t("singleOccurrenceDeletedDescription", { title: event.title }) || `Deleted one occurrence of "${event.title}"`,
          duration: 5000  
        });
      } else {
        // LEGACY: Mark as exception
        const relatedTasks = (await Task.filter({ related_event_id: event.id }))
          .filter((task) => task.related_event_id === event.id);
        if (relatedTasks.length > 0) {
          const shouldDeleteTasks = window.confirm(t("confirmDeleteRelatedTasks", { count: relatedTasks.length }));
          if (shouldDeleteTasks) {
            for (const task of relatedTasks) {
              await Task.delete(task.id);
            }
          }
        }

        await ScheduleEvent.update(event.id, {
          is_recurring: false,
          is_series_exception: true,
          original_recurrence_id: event.recurrence_id,
          recurrence_id: null,
        });
        toast({ title: t("eventDeleted"), description: t("singleOccurrenceDeletedDescription", { title: event.title }), duration: 5000  });
      }
    } catch (error) {
      console.error("Error deleting single event:", error);
      toast({ title: t("deleteFailed"), description: t("somethingWentWrong"), variant: "destructive", duration: 5000  });
    }
  };

  const deleteSingleEvent = async (event) => {
    if (!window.confirm(t("confirmDeleteEvent", { title: event.title }))) return;

    let deletionSuccessful = false;
    try {
      const relatedTasks = (await Task.filter({ related_event_id: event.id }))
        .filter((task) => task.related_event_id === event.id);
      if (relatedTasks.length > 0) {
        const shouldDeleteTasks = window.confirm(t("confirmDeleteRelatedTasks", { count: relatedTasks.length }));
        if (shouldDeleteTasks) {
          for (const task of relatedTasks) {
            await Task.delete(task.id);
          }
        }
      }

      await ScheduleEvent.delete(event.id);
      requestTracker.current.log('ScheduleEvent.delete', { eventId: event.id });
      toast({ title: t("eventDeleted"), description: t("eventDeletedDescription", { title: event.title }) , duration: 5000 });
      deletionSuccessful = true;
    } catch (error) {
      console.error("Error deleting event:", error);
      toast({ title: t("deleteFailed"), description: t("somethingWentWrong"), variant: "destructive" , duration: 5000 });
    }

    if (deletionSuccessful) {
      setIsEventDialogOpen(false);
      setSelectedEvent(null);
      // await reload();
    }
  };

  const handleMemberFilter = (memberId) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleTourComplete = () => {
    setRunTour(false);
    localStorage.setItem("famly_tour_schedule_completed", "true");
  };

  // Show all events except those assigned exclusively to ai_assistant
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (!event.family_member_ids || event.family_member_ids.length === 0) return true;
      // Only hide if all assignees are ai_assistant
      const nonAIAssignments = event.family_member_ids.filter((id) => {
        const member = familyMembers.find((m) => m.id === id);
        return member && member.role !== "ai_assistant";
      });
      return nonAIAssignments.length > 0 || event.family_member_ids.length === 0;
    });
  }, [events, familyMembers]);

  // Helper: stable YYYY-MM-DD for a Date in the user's TZ
  const makeDayKey = (tz) => {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit"
    });
    return (d) => fmt.format(d); // e.g. "2025-10-06"
  };

  // Grab the user's tz once (profile → browser → UTC)
  const userTimezone =
    (user && (user.timezone || user.time_zone)) ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    "UTC";

  const dayKey = makeDayKey(userTimezone);
  const todayKey = dayKey(new Date());

  const todayEvents = filteredEvents.filter((event) => {
    if (!event.start_time) return false;
    try {
      const start = parseISO(event.start_time);
      const end = event.end_time ? parseISO(event.end_time) : new Date(start.getTime() + 60_000);

      const startKey = dayKey(start);
      const endKey = dayKey(end);

      // Overlap in calendar days within user's TZ:
      // include if today is between start and end (inclusive)
      return startKey <= todayKey && todayKey <= endKey;
    } catch {
      return false;
    }
  });

  
  const CalendarViews = () => (
    <>
      {calendarView === "paper" ? (
        <PaperWeeklyCalendar
          events={filteredEvents}
          familyMembers={familyMembers}
          onEventClick={handleEventClick}
          onTimeSlotClick={handleTimeSlotClick}
          initialDate={currentWeek}
          onNavigate={setCurrentWeek}
        />
      ) : (
        <ResourceCalendar
          events={filteredEvents}
          familyMembers={familyMembers}
          selectedMembers={selectedMembers}
          onEventClick={handleEventClick}
          onTimeSlotClick={handleTimeSlotClick}
          initialDate={currentViewDate}
        />
      )}
    </>
  );

  if (isLoading) {
    return (
      <div className="p-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-6" />
        <div className="flex gap-6">
          <div className="flex-1 h-96 bg-gray-200 rounded-xl" />
          <div className="w-80 space-y-4">
            <div className="h-24 bg-gray-200 rounded-xl" />
            <div className="h-48 bg-gray-200 rounded-xl" />
            <div className="h-32 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 bg-white z-[100] flex flex-col">
        <header className="p-4 border-b flex items-center justify-between flex-shrink-0">
          <h1 className="text-xl font-bold">{t("schedule")}</h1>
          <div className="flex items-center gap-4">
            <div className="inline-flex items-center rounded-lg bg-gray-100 p-1">
              <Button 
                variant={calendarView === "paper" ? "default" : "ghost"} 
                size="sm" 
                onClick={() => handleViewChange("paper")}
              >
                <CalendarDays className="h-4 w-4 mr-1" />
                {t("weekly") || "Weekly"}
              </Button>
              <Button 
                variant={calendarView === "resource" ? "default" : "ghost"} 
                size="sm" 
                onClick={() => handleViewChange("resource")}
              >
                <LayoutGrid className="h-4 w-4 mr-1" />
                {t("byMember")}
              </Button>
            </div>
            <Button onClick={toggleFullscreen} variant="outline" size="sm">
              <Minimize className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4">
          <CalendarViews />
        </main>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 h-full flex flex-col relative" onClick={() => console.log("📌 Schedule received click")}>
      <Joyride steps={scheduleTourSteps} run={runTour} onComplete={handleTourComplete} />

      {/* AI Processing Overlay */}
      {isAiProcessing && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <div className="mt-4 text-blue-700 font-semibold text-xl">FamlyAI is trying to help...</div>
          <div className="mt-2 text-gray-600 text-sm">
            {isSaving ? 'Saving your event...' : 'Analyzing your event and generating suggestions'}
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {isMembersSidebarOpen && (
          <div className="w-full lg:w-72 flex-shrink-0">
            <MemberFilterPills
              familyMembers={familyMembers}
              selectedMembers={selectedMembers}
              onMemberToggle={handleMemberFilter}
              onClearAll={() => {
                // Deselect all members
                selectedMembers.forEach(id => handleMemberFilter(id));
              }}
              title={t("filterByMember") || "Filter by Member"}
              multiSelect={true}
            />
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          <div id="calendar-container" className="flex-1 flex flex-col h-full" key={calendarView}>
            <CalendarViews />
          </div>
        </div>
      </div>

      <EventDialog
        isOpen={isEventDialogOpen}
        onClose={() => { setIsEventDialogOpen(false); setSelectedEvent(null); setSelectedTimeSlot(null); }}
        onSave={handleProcessSave}
        onDelete={handleDeleteEvent}
        familyMembers={familyMembers}
        initialData={selectedEvent}
        selectedDate={selectedTimeSlot?.date}
        selectedHour={selectedTimeSlot?.hour}
        preselectedMemberId={selectedTimeSlot?.memberId}
      />

      <AIReviewDialog
        isOpen={isReviewDialogOpen}
        onClose={() => { setIsReviewDialogOpen(false); setReviewData(null); }}
        reviewData={reviewData}
        onConfirm={handleConfirmSave}
        isSaving={isSaving}
        familyMembers={familyMembers}
      />
    </div>
  );
}
