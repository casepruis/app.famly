import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, Calendar, CheckSquare, ExternalLink, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/components/common/LanguageProvider';
import { GmailConnector } from '@/api/gmailConnectorClient';
import { FamilyMember } from '@/api/entities';
import { motion } from 'framer-motion';

/**
 * Actionable Emails Widget for Dashboard
 * Shows pending email items that need user action
 */
export default function ActionableEmails() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [currentMember, setCurrentMember] = useState(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Get current user's member profile
      const member = await FamilyMember.me();
      setCurrentMember(member);
      
      if (!member?.id) return;
      
      // Get pending email items
      const pendingItems = await GmailConnector.getItems(member.id, 'pending');
      setItems(pendingItems || []);
      
    } catch (error) {
      console.error('Failed to load actionable emails:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    return type === 'task' ? (
      <CheckSquare className="w-4 h-4 text-blue-600" />
    ) : (
      <Calendar className="w-4 h-4 text-green-600" />
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      return new Date(dateString).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return null;
    }
  };

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" />
            {t('dashboardWidgets.actionableEmails') || 'Actionable Emails'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!currentMember) {
    return null;
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <CardTitle className="text-lg font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" />
            {t('dashboardWidgets.actionableEmails') || 'Actionable Emails'}
            {items.length > 0 && (
              <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">
                {items.length}
              </span>
            )}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/emailinbox')}
            className="text-xs"
          >
            <ExternalLink className="w-3 h-3 mr-1" />
            {t('dashboardWidgets.viewAll') || 'View All'}
          </Button>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-hidden">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mb-3">
              <Mail className="w-6 h-6 text-green-600" />
            </div>
            <p className="text-sm text-gray-600 font-medium">
              {t('dashboardWidgets.noActionableEmails') || 'All caught up!'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {t('dashboardWidgets.autoScanActive') || 'Auto-scan is active'}
            </p>
          </div>
        ) : (
          <div className="space-y-2 overflow-y-auto max-h-[280px]">
            {items.slice(0, 5).map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => navigate('/emailinbox')}
                className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 cursor-pointer transition-colors"
              >
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0 mt-0.5">
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.title}
                    </p>
                    {item.start_time && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(item.start_time)}
                      </p>
                    )}
                    {item.source_subject && (
                      <p className="text-xs text-gray-400 truncate mt-1">
                        {t('from') || 'From'}: {item.source_subject}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            {items.length > 5 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/emailinbox')}
                className="w-full text-xs text-blue-600 hover:text-blue-700"
              >
                {t('dashboardWidgets.viewMore', { count: items.length - 5 }) || `+${items.length - 5} more`}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
