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
    
    const getAssigneeInfo = (ids) => {
        if (!ids || ids.length === 0) return { color: '#9ca3af', name: '' };
        const member = familyMembers.find(m => ids.includes(m.id));
        return { 
            color: member?.color || '#9ca3af',
            name: member?.name || ''
        };
    };

    const eventStart = parseISO(event.start_time);
    const eventEnd = parseISO(event.end_time);
    const assigneeInfo = getAssigneeInfo(event.family_member_ids);
    
    // Smart title shortening - prefer meaningful words over prepositions
    const getShortTitle = (title) => {
        if (!title) return '';
        const words = title.split(' ');
        
        // If title has "to" or "van", show what comes after
        const prepositions = ['to', 'van', 'naar', 'for', 'met', 'with'];
        for (let i = 0; i < words.length - 1; i++) {
            if (prepositions.includes(words[i].toLowerCase())) {
                // Return everything after the preposition (max 2 words)
                return words.slice(i + 1, i + 3).join(' ');
            }
        }
        
        // Otherwise just take first 2 words
        return words.slice(0, 2).join(' ');
    };
    
    const shortTitle = getShortTitle(event.short_title || event.title || '');
    const firstLetter = assigneeInfo.name.charAt(0).toUpperCase();
    
    return (
        <div
            className="group pt-4 pb-1 px-2 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-100"
            onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
        >
            <div className="flex items-start gap-2">
                {/* Desktop: Small dot */}
                <div 
                    className="hidden md:block w-2 h-2 rounded-full flex-shrink-0 mt-1" 
                    style={{ backgroundColor: assigneeInfo.color }}
                />
                
                {/* Title with colored first letter on mobile */}
                <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-900 leading-snug">
                        {shortTitle && (
                            <>
                                <span className="md:hidden font-medium" style={{ color: assigneeInfo.color }}>
                                    {shortTitle.charAt(0)}
                                </span>
                                <span className="md:hidden">
                                    {shortTitle.slice(1)}
                                </span>
                                <span className="hidden md:inline">
                                    {shortTitle}
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function PaperWeeklyCalendar({ events, familyMembers, onEventClick, onTimeSlotClick, initialDate, onNavigate }) {
    const [currentWeek, setCurrentWeek] = useState(startOfWeek(initialDate || new Date(), { weekStartsOn: 1 }));
    const { t, currentLanguage } = useLanguage();
    const locale = useMemo(() => locales[currentLanguage] || undefined, [currentLanguage]);

    useEffect(() => {
        setCurrentWeek(startOfWeek(initialDate || new Date(), { weekStartsOn: 1 }));
    }, [initialDate]);

    // Notify parent when week changes (only when currentWeek actually changes, not onNavigate reference)
    useEffect(() => {
        if (onNavigate) {
            onNavigate(currentWeek);
        }
    }, [currentWeek]); // Remove onNavigate from deps - we only care when currentWeek changes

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
        <div className="bg-white rounded-lg shadow-sm border border-gray-200/60 flex flex-col h-full overflow-hidden w-full max-w-full">
            {/* Week grid - Paper-like design */}
            <div className="flex-1 overflow-auto w-full">
                <div className="grid grid-cols-7 min-h-full w-full">
                    {weekDays.map((day, index) => {
                        const dayKey = format(day, 'yyyy-MM-dd');
                        const dayEvents = eventsByDay[dayKey] || [];
                        const isToday = checkIsToday(day);

                        return (
                            <div 
                                key={dayKey} 
                                className={`border-r border-gray-200/60 last:border-r-0 flex flex-col min-w-0 overflow-hidden ${isToday ? 'bg-blue-50/20' : ''}`}
                            >
                                {/* Day header - smaller */}
                                <div className={`px-2 py-1.5 border-b border-gray-100 ${isToday ? 'bg-blue-50/30' : 'bg-gray-50/30'}`}>
                                    <div className="text-center">
                                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                            {format(day, 'EEE', { locale })}
                                        </div>
                                        <div className={`text-base font-light ${isToday ? 'text-blue-600 font-normal' : 'text-gray-900'}`}>
                                            {format(day, 'd')}
                                        </div>
                                    </div>
                                </div>

                                {/* Events list */}
                                <div className="flex-1 overflow-y-auto overflow-x-hidden">
                                    {dayEvents.length === 0 ? (
                                        <div 
                                            className="h-full min-h-[100px] flex items-start pt-3 justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                                            onClick={() => onTimeSlotClick && onTimeSlotClick(day)}
                                        >
                                            <span className="text-xs text-gray-200">&nbsp;</span>
                                        </div>
                                    ) : (
                                        <div>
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
