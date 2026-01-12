import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar, Users, X, Trash2, Loader2, Clock, Repeat, AlertTriangle } from "lucide-react";
import { format, addHours } from "date-fns";
import { nl, es, fr, de, it, pt } from 'date-fns/locale';
import { Checkbox } from "@/components/ui/checkbox";
import { useLanguage } from "@/components/common/LanguageProvider";
import { InvokeLLM, InvokeLLMNormalized } from "@/api/integrations";
import { useToast } from "@/components/ui/use-toast";
import { Task } from "@/api/entities";
import { User } from "@/api/entities";
import { ScheduleEvent } from "@/api/entities";

const locales = { nl, es, fr, de, it, pt, en: undefined };

// New Time Picker component with 5-minute intervals
const TimePicker = ({ value, onChange, placeholder }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [view, setView] = useState('HOUR'); // 'HOUR' or 'MINUTE'
    const [hour, setHour] = useState('09');
    const { t } = useLanguage();

    const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
    const minutes = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']; // 5-minute intervals

    useEffect(() => {
        if (value) {
            const [h] = value.split(':');
            setHour(h);
        } else {
            setHour('09'); // Default to 09 if no value
        }
    }, [value]);

    useEffect(() => {
        if (!isOpen) {
            setTimeout(() => setView('HOUR'), 150);
        }
    }, [isOpen]);

    const handleHourSelect = (h) => {
        setHour(h);
        setView('MINUTE');
    };

    const handleMinuteSelect = (m) => {
        const newTime = `${hour}:${m}`;
        onChange(newTime);
        setIsOpen(false);
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start text-left font-normal">
                    <Clock className="mr-2 h-4 w-4" />
                    {value || placeholder}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-2">
                {view === 'HOUR' && (
                    <div>
                        <div className="text-center font-medium mb-2">{t('selectHour') || 'Select Hour'}</div>
                        <div className="grid grid-cols-6 gap-1">
                            {hours.map(h => (
                                <Button key={h} variant={h === hour ? 'default' : 'ghost'} size="sm" className="text-center" onClick={() => handleHourSelect(h)}>
                                    {h}
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
                {view === 'MINUTE' && (
                    <div>
                        <div className="text-center font-medium mb-2 text-lg">{hour}:__</div>
                        <div className="grid grid-cols-4 gap-1 max-h-40 overflow-y-auto">
                            {minutes.map(m => (
                                <Button key={m} variant="outline" size="sm" className="text-sm" onClick={() => handleMinuteSelect(m)}>
                                    {m}
                                </Button>
                            ))}
                        </div>
                        <Button variant="link" size="sm" onClick={() => setView('HOUR')} className="w-full mt-2">
                            {t('backToHours') || 'Back to hours'}
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
};


const analyzeEventWithAI = async (eventData, familyMembers, currentLanguage, t) => {
    try {
        // Generate tasks using improved AI prompt for comprehensive suggestions
        const llm = await InvokeLLMNormalized({
            prompt: `You are a smart family organizer assistant. Analyze this event and suggest 4-6 practical follow-up tasks based on who is attending and the family dynamics.

**EVENT DETAILS:**
Title: "${eventData.title || ""}"
Description: "${eventData.description || ""}"
Category: "${eventData.category || ""}"
Assigned to: ${eventData.family_member_ids && eventData.family_member_ids.length > 0 ? eventData.family_member_ids.map(id => {
                const member = familyMembers.find(m => m.id === id);
                return member ? `${member.name} (${member.role})` : id;
            }).join(', ') : 'All family members'}

**FAMILY MEMBERS:**
${familyMembers.filter(m => m.role !== 'ai_assistant').map(m => `- ${m.name} (${m.role})`).join('\n')}

**SMART SUGGESTIONS BASED ON FAMILY DYNAMICS:**

1. **Parents going out together** (cinema, dinner, date night) → ALWAYS suggest "Arrange babysitter" or "Ask grandparents to watch kids"
2. **Single parent going out** → Check if other parent is available, otherwise suggest childcare
3. **Kids' activities/playdates** → Suggest romantic activities for parents ("Plan date night", "Book restaurant for two")
4. **Family events** → Suggest coordination tasks
5. **One parent's work event** → Suggest support for other parent with kids
6. **Children's appointments** → Suggest which parent should attend

**EXAMPLES:**
- Cinema for "Mom & Dad" → "Arrange babysitter", "Book cinema tickets", "Plan dinner after", "Check movie times"
- Playdate for "Kids" → "Plan romantic dinner for parents", "Book date activity", "Send playdate confirmation"
- Work event for "Dad" → "Mom handles kids pickup", "Prepare dinner early", "Coordinate schedules"
- Birthday party for "Emma" → "Buy gift", "Arrange transport", "RSVP to host", "Plan outfit"

Provide a short title and practical, family-context-aware tasks:`,
            response_json_schema: {
                type: "object",
                properties: {
                    short_title: { type: "string" },
                    suggestedTasks: { type: "array", items: { type: "string" } },
                    tasks: { type: "array", items: { type: "string" } },
                    summary: { type: "string" }
                },
                additionalProperties: true
            }
        });

        const normalizedSuggestedTasks = (llm.suggestedTasks || []).map((t) =>
            typeof t === "string" ? { title: t } : t
        );

        
        
        return {
            suggestedTasks: normalizedSuggestedTasks,
            aiMessage: llm.summary || t('aiGeneratedSuggestions') || "AI generated suggestions for your event."
        };
        
    } catch (error) {
        console.error('🚨 [EVENT-AI] Error generating tasks:', error);
        return {
            suggestedTasks: [],
            aiMessage: t('aiAnalysisFailedRetry') || "AI analysis failed. Please try again."
        };
    }
};

const generateShortTitleWithAI = async (eventData, currentLanguage) => {
    if (!eventData.title) return null;
    try {
        // Call the backend endpoint that uses the improved prompt
        const response = await fetch('/api/admin/generate-short-title', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('famlyai_token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: eventData.title,
                description: eventData.description || '',
                language: currentLanguage
            })
        });

        if (!response.ok) {
            console.error('Short title generation failed:', response.status);
            return null;
        }

        const result = await response.json();
        return result.short_title;
    } catch (error) {
        console.error("AI short title generation error:", error);
        return null;
    }
};

export default function EventDialog({ isOpen, onClose, onSave, onDelete, familyMembers, initialData = null, selectedDate = null, selectedHour = null, preselectedMemberId = null, userLoaded = true, externalProcessing = false }) {
    const { t, currentLanguage } = useLanguage();
    const { toast } = useToast();
    const [isLocalProcessing, setIsLocalProcessing] = useState(false);
    
    // Combined processing state - either local or external (from parent hook)
    const isProcessing = isLocalProcessing || externalProcessing;
    const [showRecurringOptions, setShowRecurringOptions] = useState(false);
    const [showDeleteOptions, setShowDeleteOptions] = useState(false);
    const [eventData, setEventData] = useState({
        title: '',
        description: '',
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        family_member_ids: [],
        category: 'other',
        location: '',
        priority: 'medium',
        is_recurring: false,
        recurrence_pattern: 'weekly',
    });
    // Spinner for AI calls
    const [aiLoading, setAiLoading] = useState(false);

    const locale = useMemo(() => locales[currentLanguage] || undefined, [currentLanguage]);
    const isRecurringEvent = initialData && (initialData.recurrence_id || initialData.recurrence_pattern_id) && !initialData.is_series_exception;

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                const startDate = new Date(initialData.start_time);
                const endDate = new Date(initialData.end_time);
                
                setEventData({
                    id: initialData.id, // CRITICAL: Preserve ID for updates
                    recurrence_id: initialData.recurrence_id,
                    recurrence_pattern_id: initialData.recurrence_pattern_id,
                    is_recurring: initialData.is_recurring || false,
                    title: initialData.title || '',
                    description: initialData.description || '',
                    start_date: format(startDate, 'yyyy-MM-dd'),
                    start_time: format(startDate, 'HH:mm'),
                    end_date: format(endDate, 'yyyy-MM-dd'),
                    end_time: format(endDate, 'HH:mm'),
                    family_member_ids: initialData.family_member_ids || [],
                    category: initialData.category || 'other',
                    location: initialData.location || '',
                    priority: initialData.priority || 'medium',
                    recurrence_pattern: initialData.recurrence_pattern || 'weekly',
                });
                setShowRecurringOptions(false);
            } else {
                const now = new Date();
                let startDate = selectedDate ? new Date(selectedDate) : new Date();

                if (selectedHour !== null) {
                    startDate.setHours(selectedHour, 0, 0, 0);
                } else {
                    const currentHour = now.getHours();
                    const nextHour = currentHour + 1;
                    startDate.setHours(nextHour, 0, 0, 0);
                }

                const endDate = addHours(startDate, 1);
                
                const initialMemberIds = preselectedMemberId ? [preselectedMemberId] : [];

                setEventData({
                    title: '',
                    description: '',
                    start_date: format(startDate, 'yyyy-MM-dd'),
                    start_time: format(startDate, 'HH:mm'),
                    end_date: format(endDate, 'yyyy-MM-dd'),
                    end_time: format(endDate, 'HH:mm'),
                    family_member_ids: initialMemberIds,
                    category: 'other',
                    location: '',
                    priority: 'medium',
                    is_recurring: false,
                    recurrence_pattern: 'weekly',
                });
                setShowRecurringOptions(false);
            }
        }
    }, [isOpen, initialData, selectedDate, selectedHour, preselectedMemberId]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isRecurringEvent && !showRecurringOptions) {
            setShowRecurringOptions(true);
            return;
        }

    setIsLocalProcessing(true);
    
    // Only show AI loading for new events (backend doesn't run AI on edits)
    const isEditMode = initialData && initialData.id;
    if (!isEditMode) {
        setAiLoading(true);
    }

        try {
            // Combine date and time into proper datetime strings
            const startDateTime = new Date(`${eventData.start_date}T${eventData.start_time}`);
            const endDateTime = new Date(`${eventData.end_date}T${eventData.end_time}`);

            let processedEventData = {
                ...eventData,
                start_time: startDateTime.toISOString(),
                end_time: endDateTime.toISOString(),
            };

            // For edits, ensure we preserve the original ID and metadata
            if (initialData && initialData.id) {
                processedEventData.id = initialData.id;
                processedEventData.recurrence_pattern_id = initialData.recurrence_pattern_id;
                processedEventData.recurrence_id = initialData.recurrence_id;
                processedEventData.is_recurring = initialData.is_recurring;
            }

            // Ensure family_id is present for new events
            if (!initialData || !initialData.id) {
                if (!processedEventData.family_id) {
                    const user = await User.me();
                    if (user && user.family_id) {
                        processedEventData.family_id = user.family_id;
                    }
                }
            }

            // Generate short title with AI only for NEW events (not edits)
            if (!initialData) {
                const shortTitle = await generateShortTitleWithAI(processedEventData, currentLanguage);
                if (shortTitle) {
                    processedEventData.short_title = shortTitle;
                }
            }

            // Add language to event data so backend can use it for task generation
            processedEventData.language = currentLanguage;

            // Determine edit type based on whether this is an update or create
            const editType = initialData ? (showRecurringOptions ? 'series' : 'single') : 'single';

            // For new events, let the parent handle AI analysis (EventCreationService)
            // For existing events, skip AI analysis entirely - just save the changes
            if (!initialData) {
                onSave(processedEventData, null, editType);
            } else {
                // For edits, skip AI analysis - no need to generate tasks or suggestions
                console.log('🔍 [EVENTDIALOG] Editing existing event - skipping AI analysis');
                onSave(processedEventData, null, editType);
            }

        } catch(error) {
            console.error("🚨 [EVENTDIALOG] Error processing event:", error);
            toast({ 
                title: t('processingFailed') || 'Processing failed', 
                description: `${t('unexpectedErrorOccurred') || 'An unexpected error occurred.'} ${error.message || 'Please try again.'}`, 
                variant: "destructive", 
                duration: 5000 
            });
        } finally {
            setIsLocalProcessing(false);
            setAiLoading(false);
        }
    };

    const handleDelete = () => {
        if (initialData && onDelete) {
            // Check if this is a recurring event
            if (isRecurringEvent) {
                // Show delete options dialog
                setShowDeleteOptions(true);
            } else {
                // Delete single event directly
                // eslint-disable-next-line no-console
                console.log('[FamlyAI] handleDelete called in EventDialog', initialData);
                onDelete(initialData, 'single');
            }
        } else {
            // eslint-disable-next-line no-console
            console.warn('[FamlyAI] handleDelete not called: missing initialData or onDelete', { initialData, onDelete });
        }
    };

    const handleInputChange = (field, value) => {
        setEventData(prev => {
            const newData = { ...prev, [field]: value };
            
            // Auto-update end time when start time changes
            if (field === 'start_time' && value) {
                const [hours, minutes] = value.split(':');
                const startHour = parseInt(hours, 10);
                const endHour = (startHour + 1) % 24; // Handles wrap-around 23->00
                const endTime = `${endHour.toString().padStart(2, '0')}:${minutes}`;
                newData.end_time = endTime;
            }
            
            // Auto-update end date when start date changes (if end date is not set or before start date)
            if (field === 'start_date' && value) {
                const newStartDate = new Date(value);
                const prevEndDate = prev.end_date ? new Date(prev.end_date) : null;

                if (!prevEndDate || newStartDate > prevEndDate) {
                    newData.end_date = value;
                }
            }
            
            return newData;
        });
    };

    const handleMemberToggle = (memberId) => {
        setEventData(prev => ({
            ...prev,
            family_member_ids: (prev.family_member_ids || []).includes(memberId)
                ? (prev.family_member_ids || []).filter(id => id !== memberId)
                : [...(prev.family_member_ids || []), memberId]
        }));
    };

    const removeMember = (memberId) => {
        setEventData(prev => ({
            ...prev,
            family_member_ids: (prev.family_member_ids || []).filter(id => id !== memberId)
        }));
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
                {aiLoading && (
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/80">
                        <Loader2 className="w-8 h-8 mr-2 animate-spin text-blue-600" />
                        <div className="mt-2 text-blue-700 font-semibold text-lg">FamlyAI is trying to help...</div>
                    </div>
                )}
                <DialogHeader className="flex-shrink-0">
                    <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                        <Calendar className="w-5 h-5" />
                        {initialData && initialData.id ? (t('editEvent') || 'Edit event') : (t('addNewEvent') || 'Add new event')}
                        {isRecurringEvent && (
                            <div className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                                <Repeat className="w-3 h-3" />
                                {t('recurring') || 'Recurring'}
                            </div>
                        )}
                    </DialogTitle>

                </DialogHeader>

                <div className="flex-1 overflow-y-auto pr-2">
                    {showRecurringOptions && isRecurringEvent && (
                        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                                <AlertTriangle className="w-4 h-4 text-amber-600" />
                                <span className="font-medium text-amber-800">{t('editRecurringEvent') || 'Edit Recurring Event'}</span>
                            </div>
                            <p className="text-sm text-amber-700 mb-3">
                                {t('editRecurringDescription') || 'You are editing a recurring event. What would you like to do?'}
                            </p>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => {
                                        onSave({...eventData, start_time: new Date(`${eventData.start_date}T${eventData.start_time}`).toISOString(), end_time: new Date(`${eventData.end_date}T${eventData.end_time}`).toISOString()}, null, 'single');
                                        setShowRecurringOptions(false);
                                    }}
                                >
                                    {t('editThisEvent') || 'Edit this event only'}
                                </Button>
                                <Button 
                                    size="sm" 
                                    onClick={() => {
                                        onSave({...eventData, start_time: new Date(`${eventData.start_date}T${eventData.start_time}`).toISOString(), end_time: new Date(`${eventData.end_date}T${eventData.end_time}`).toISOString()}, null, 'series');
                                        setShowRecurringOptions(false);
                                    }}
                                >
                                    {t('editAllEvents') || 'Edit all events in series'}
                                </Button>
                            </div>
                        </div>
                    )}

                    {showDeleteOptions && isRecurringEvent && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                                <AlertTriangle className="w-4 h-4 text-red-600" />
                                <span className="font-medium text-red-800">{t('deleteRecurringEvent') || 'Delete Recurring Event'}</span>
                            </div>
                            <p className="text-sm text-red-700 mb-3">
                                {t('deleteRecurringDescription') || `You are deleting "${initialData?.title}". What would you like to do?`}
                            </p>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => {
                                        onDelete(initialData, 'occurrence');
                                        setShowDeleteOptions(false);
                                    }}
                                >
                                    {t('deleteThisOccurrence') || 'Delete only this occurrence'}
                                </Button>
                                <Button 
                                    variant="destructive"
                                    size="sm" 
                                    onClick={() => {
                                        onDelete(initialData, 'series');
                                        setShowDeleteOptions(false);
                                    }}
                                >
                                    {t('deleteEntireSeries') || 'Delete all events in series'}
                                </Button>
                                <Button 
                                    variant="ghost"
                                    size="sm" 
                                    onClick={() => setShowDeleteOptions(false)}
                                >
                                    {t('cancel') || 'Cancel'}
                                </Button>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6 p-1">
                        {/* Title - Most Important */}
                        <div>
                            <Label htmlFor="title" className="text-base font-medium">{t('eventTitle') || "What's happening?"}</Label>
                            <Input
                                id="title"
                                value={eventData.title}
                                onChange={(e) => handleInputChange('title', e.target.value)}
                                placeholder={t('enterEventTitle') || 'Dinner with friends, Swimming lesson...'}
                                required
                                className="mt-2 text-base"
                            />
                        </div>

                        {/* Date & Time - Clean Side by Side */}
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-sm font-medium">{t('date') || 'Date'}</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="w-full justify-start text-left font-normal mt-1.5">
                                                <Calendar className="mr-2 h-4 w-4" />
                                                {eventData.start_date ? format(new Date(eventData.start_date), 'PPP', { locale }) : t('selectDate') || 'Pick date'}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <CalendarPicker
                                                mode="single"
                                                selected={eventData.start_date ? new Date(eventData.start_date) : undefined}
                                                onSelect={(date) => handleInputChange('start_date', date ? format(date, 'yyyy-MM-dd') : '')}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                                <div>
                                    <Label className="text-sm font-medium">{t('time') || 'Time'}</Label>
                                    <div className="grid grid-cols-2 gap-2 mt-1.5">
                                        <TimePicker
                                            value={eventData.start_time}
                                            onChange={(value) => handleInputChange('start_time', value)}
                                            placeholder="09:00"
                                        />
                                        <TimePicker
                                            value={eventData.end_time}
                                            onChange={(value) => handleInputChange('end_time', value)}
                                            placeholder="10:00"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recurring Event Section - Simplified */}
                        <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_recurring"
                                    checked={eventData.is_recurring}
                                    onCheckedChange={(checked) => handleInputChange('is_recurring', checked)}
                                />
                                <Label htmlFor="is_recurring" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                                    <Repeat className="w-4 h-4" />
                                    {t('recurringEvent') || 'Repeat'}
                                </Label>
                            </div>

                            {eventData.is_recurring && (
                                <Select
                                    value={eventData.recurrence_pattern}
                                    onValueChange={(value) => handleInputChange('recurrence_pattern', value)}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder={t('selectRecurrence') || 'How often?'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="daily">{t('daily') || 'Every day'}</SelectItem>
                                        <SelectItem value="weekly">{t('weekly') || 'Every week'}</SelectItem>
                                        <SelectItem value="monthly">{t('monthly') || 'Every month'}</SelectItem>
                                        <SelectItem value="yearly">{t('yearly') || 'Every year'}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                        {/* Category & Location - Simplified Row */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="category" className="text-sm font-medium">{t('category') || 'Type'}</Label>
                                <Select value={eventData.category} onValueChange={(value) => handleInputChange('category', value)}>
                                    <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="school">🎓 {t('school') || 'School'}</SelectItem>
                                        <SelectItem value="work">💼 {t('work') || 'Work'}</SelectItem>
                                        <SelectItem value="sports">⚽ {t('sports') || 'Sports'}</SelectItem>
                                        <SelectItem value="medical">🏥 {t('medical') || 'Medical'}</SelectItem>
                                        <SelectItem value="social">🎉 {t('social') || 'Social'}</SelectItem>
                                        <SelectItem value="family">👨‍👩‍👧 {t('family') || 'Family'}</SelectItem>
                                        <SelectItem value="other">📌 {t('other') || 'Other'}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="location" className="text-sm font-medium">{t('location') || 'Where?'}</Label>
                                <Input 
                                    id="location" 
                                    value={eventData.location} 
                                    onChange={(e) => handleInputChange('location', e.target.value)} 
                                    placeholder={t('enterLocation') || 'Add location'}
                                    className="mt-1.5"
                                />
                            </div>
                        </div>

                        {/* Description - Collapsed by Default, Expandable */}
                        <details className="group">
                            <summary className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-900 flex items-center gap-2">
                                <span className="transition-transform group-open:rotate-90">▶</span>
                                {t('addDetails') || 'Add description (optional)'}
                            </summary>
                            <div className="mt-3">
                                <Textarea
                                    id="description"
                                    value={eventData.description}
                                    onChange={(e) => handleInputChange('description', e.target.value)}
                                    placeholder={t('addEventDetails') || 'Any extra details...'}
                                    rows={3}
                                    className="resize-none"
                                />
                            </div>
                        </details>

                        <div>
                            <Label className="text-base font-medium mb-3 block">{t('assignToMembers') || "Who's involved?"}</Label>
                            <div className="flex flex-wrap gap-2">
                                {familyMembers?.filter(m => m.role !== 'ai_assistant').map(member => {
                                    const isSelected = (eventData.family_member_ids || []).includes(member.id);
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            onClick={() => handleMemberToggle(member.id)}
                                            className={`
                                                px-2.5 py-1 rounded-full text-xs font-medium
                                                transition-all duration-150 border
                                                ${isSelected 
                                                    ? 'border-current' 
                                                    : 'border-transparent opacity-50 hover:opacity-70'
                                                }
                                            `}
                                            style={{ 
                                                backgroundColor: isSelected ? `${member.color}15` : `${member.color}08`,
                                                color: member.color
                                            }}
                                        >
                                            {member.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                {(eventData.family_member_ids || []).length === 0 
                                    ? (t('assignToAllHint') || 'No one selected = everyone invited') 
                                    : `${(eventData.family_member_ids || []).length} ${(eventData.family_member_ids || []).length === 1 ? 'member' : 'members'} selected`}
                            </p>
                        </div>

                        {/* Actions - Cleaner Layout */}
                        <div className="flex justify-between items-center gap-3 pt-6 border-t">
                            <div className="flex gap-2">
                                {onDelete && initialData && initialData.id && (
                                    <Button 
                                        type="button" 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={handleDelete} 
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                        <Trash2 className="w-4 h-4 mr-1" /> 
                                        {t('delete') || 'Delete'}
                                    </Button>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => {onClose(); setShowRecurringOptions(false);}}
                                >
                                    {t('cancel') || 'Cancel'}
                                </Button>
                                <Button 
                                    type="submit" 
                                    className="bg-blue-600 hover:bg-blue-700 min-w-[100px]" 
                                    disabled={isProcessing || !userLoaded}
                                >
                                    {isProcessing ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        initialData ? (t('update') || 'Update') : (t('create') || 'Create')
                                    )}
                                </Button>
                            </div>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
