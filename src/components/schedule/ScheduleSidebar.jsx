
import React, { useState } from 'react';
import { format, parseISO } from "date-fns";
import { useLanguage } from "@/components/common/LanguageProvider";
import { StandardCard, EmptyState } from "@/components/templates";
import { Calendar } from "lucide-react";

export default function ScheduleSidebar({ todayEvents }) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-6 h-full">
      <StandardCard
        title={t('todaysEvents')}
        icon={Calendar}
      >
        {todayEvents.length > 0 ? (
          <div className="space-y-3">
            {todayEvents.map(event => (
              <div key={event.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{event.title}</p>
                  <p className="text-sm text-gray-600">
                    {format(parseISO(event.start_time), 'HH:mm')} - {format(parseISO(event.end_time), 'HH:mm')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Calendar}
            message={t('noEventsToday') || 'No events today'}
            compact
          />
        )}
      </StandardCard>
    </div>
  );
}
