// Paper Calendar UX - Cleaner, more readable weekly view
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfWeek, addDays, addWeeks, subWeeks, parseISO, isToday as checkIsToday } from "date-fns";
import { nl, es, fr, de, it, pt } from 'date-fns/locale';
import { useLanguage } from "@/components/common/LanguageProvider";

const locales = { nl, es, fr, de, it, pt, en: undefined };

// Minimal event card with just title and small colored dot
const PaperEventCard = ({ event, onEventClick, familyMembers }) => {
    const { t } = useLanguage();
    
    const getAssigneeColor = (ids) => {
        if (!ids || ids.length === 0) return '#9ca3af';
        const member = familyMembers.find(m => ids.includes(m.id));
        return member?.color || '#9ca3af';
    };

    const eventStart = parseISO(event.start_time);
    const eventEnd = parseISO(event.end_time);
    const color = getAssigneeColor(event.family_member_ids);
    
    const isMultiDay = format(eventStart, 'yyyy-MM-dd') !== format(eventEnd, 'yyyy-MM-dd');
    
    // Extract short title (first 1-2 words)
    const shortTitle = (event.short_title || event.title || '').split(' ').slice(0, 2).join(' ');
    
    return (
        <div
            className="group py-1.5 px-2 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
            onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
        >
            <div className="flex items-center gap-2">
                {/* Small colored dot for assignee */}
                <div 
                    className="w-2 h-2 rounded-full flex-shrink-0" 
                    style={{ backgroundColor: color }}
                />
                
                {/* Time and title */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                        <span className="text-xs text-gray-500 font-medium flex-shrink-0">
                            {format(eventStart, 'HH:mm')}
                        </span>
                        <span className="text-sm text-gray-900 truncate">
                            {shortTitle}
                        </span>
                    </div>
                    {isMultiDay && (
                        <div className="text-xs text-gray-400">
                            {t('until') || 'until'} {format(eventEnd, 'dd/MM HH:mm')}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default function PaperWeeklyCalendar({ events, familyMembers, onEventClick, onTimeSlotClick, initialDate }) {
    const [currentWeek, setCurrentWeek] = useState(startOfWeek(initialDate || new Date(), { weekStartsOn: 1 }));
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const { t, currentLanguage } = useLanguage();
    const locale = useMemo(() => locales[currentLanguage] || undefined, [currentLanguage]);

    useEffect(() => {
        setCurrentWeek(startOfWeek(initialDate || new Date(), { weekStartsOn: 1 }));
    }, [initialDate]);

    const navigateWeek = (direction) => {
        setCurrentWeek(prev => direction === 'next' ? addWeeks(prev, 1) : subWeeks(prev, 1));
    };

    const goToToday = () => {
        setCurrentWeek(startOfWeek(new Date(), { weekStartsOn: 1 }));
    };

    const handleDateSelect = (date) => {
        setCurrentWeek(startOfWeek(date, { weekStartsOn: 1 }));
        setIsPickerOpen(false);
    };

    const weekDays = useMemo(() => Array.from({ length: 7 }).map((_, i) => addDays(currentWeek, i)), [currentWeek]);

    const eventsByDay = useMemo(() => {
        const grouped = {};
        
        weekDays.forEach(day => {
            const dayKey = format(day, 'yyyy-MM-dd');
            grouped[dayKey] = [];
        });

        (events || []).forEach(event => {
            const startDate = parseISO(event.start_time);
            const startDateKey = format(startDate, 'yyyy-MM-dd');
            
            if (grouped[startDateKey]) {
                grouped[startDateKey].push(event);
            }
        });

        // Sort events by time
        Object.keys(grouped).forEach(dayKey => {
            grouped[dayKey].sort((a, b) => parseISO(a.start_time) - parseISO(b.start_time));
        });

        return grouped;
    }, [events, weekDays]);

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col h-full">
            {/* Header - Clean and minimal */}
            <div className="px-6 py-4 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" className="text-xl font-light text-gray-900 hover:text-gray-700 p-2 -ml-2">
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

                    <div className="flex items-center gap-2">
                        <Button onClick={goToToday} variant="outline" size="sm" className="text-xs font-medium">
                            {t('today') || 'Today'}
                        </Button>
                        <Button onClick={() => navigateWeek('prev')} variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button onClick={() => navigateWeek('next')} variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Week grid - Paper-like design */}
            <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-7 h-full">
                    {weekDays.map((day, index) => {
                        const dayKey = format(day, 'yyyy-MM-dd');
                        const dayEvents = eventsByDay[dayKey] || [];
                        const isToday = checkIsToday(day);

                        return (
                            <div 
                                key={dayKey} 
                                className={`border-r border-gray-200 last:border-r-0 flex flex-col ${isToday ? 'bg-blue-50/30' : ''}`}
                            >
                                {/* Day header */}
                                <div className={`px-3 py-3 border-b border-gray-200 ${isToday ? 'bg-blue-100/40' : 'bg-gray-50/50'}`}>
                                    <div className="text-center">
                                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                            {format(day, 'EEE', { locale })}
                                        </div>
                                        <div className={`text-2xl font-light mt-1 ${isToday ? 'text-blue-600 font-normal' : 'text-gray-900'}`}>
                                            {format(day, 'd')}
                                        </div>
                                    </div>
                                </div>

                                {/* Events list */}
                                <div className="flex-1 overflow-y-auto">
                                    {dayEvents.length === 0 ? (
                                        <div 
                                            className="h-full flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                                            onClick={() => onTimeSlotClick && onTimeSlotClick(day)}
                                        >
                                            <span className="text-xs text-gray-300">—</span>
                                        </div>
                                    ) : (
                                        <div className="py-1">
                                            {dayEvents.map((event, idx) => (
                                                <PaperEventCard
                                                    key={event.id || idx}
                                                    event={event}
                                                    onEventClick={onEventClick}
                                                    familyMembers={familyMembers}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
