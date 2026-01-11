import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Mail, Calendar, CheckSquare, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { GmailConnector } from '@/api/gmailConnectorClient';
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/components/common/LanguageProvider";
import { useFamilyData } from "@/hooks/FamilyDataContext";
import { ScheduleEvent, Task, FamilyMember } from "@/api/entities";
import { useHeaderActions } from "@/pages/Layout";

export default function EmailInbox() {
  const { t } = useLanguage();
  const { family, reload, currentUser } = useFamilyData();
  const { setHeaderActions, setHeaderInfo } = useHeaderActions();
  const [currentMember, setCurrentMember] = useState(null);
  const [connectorStatus, setConnectorStatus] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const [extractedItems, setExtractedItems] = useState([]);
  const [addingItems, setAddingItems] = useState(new Set());
  const [dismissingItems, setDismissingItems] = useState(new Set());
  const [showDismissed, setShowDismissed] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadCurrentUserMember();
    
    // Clean up header actions when unmounting
    return () => {
      setHeaderActions(null);
      setHeaderInfo(null);
    };
  }, []); // Only run once on mount

  useEffect(() => {
    if (currentMember?.id) {
      console.log('[EmailInbox] Loading connector status for member:', currentMember.id);
      loadConnectorStatus();
      loadPendingItems();
    }
  }, [currentMember, showDismissed]); // Reload when filter changes

  // Update header actions when connector status or scanning state changes
  useEffect(() => {
    if (!currentMember) return;
    
    // Header info (left side - status badges)
    setHeaderInfo(
      <>
        {connectorStatus && (
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
            connectorStatus.connected 
              ? 'bg-green-50 text-green-700' 
              : 'bg-gray-100 text-gray-600'
          }`}>
            {connectorStatus.connected ? `✓ ${t('connected') || 'Connected'}` : t('notConnected') || 'Not connected'}
          </span>
        )}
        
        {connectorStatus?.connected && connectorStatus?.last_scan && (
          <div className="hidden lg:flex text-xs text-gray-600 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-200">
            <span className="flex items-center gap-1.5">
              🤖 {t('autoScanActive') || 'Auto-scan active'}
              <span className="text-gray-500">
                · {new Date(connectorStatus.last_scan).toLocaleTimeString()}
              </span>
            </span>
          </div>
        )}
      </>
    );
    
    // Header actions (right side - buttons)
    setHeaderActions(
      <>
        <Button
          onClick={() => {
            setShowDismissed(!showDismissed);
            loadPendingItems();
          }}
          variant="ghost"
          size="sm"
          className="text-xs md:text-sm"
        >
          {showDismissed ? t('showPending') || 'Show Pending' : t('showDismissed') || 'Show Dismissed'}
        </Button>
        
        {connectorStatus?.connected ? (
          <Button 
            onClick={handleScan} 
            disabled={scanning}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-xs md:text-sm"
          >
            {scanning ? (
              <>
                <Loader2 className="w-3 h-3 md:w-4 md:h-4 md:mr-2 animate-spin" />
                <span className="hidden sm:inline">{t('gmailConnector.scanning')}</span>
                <span className="sm:hidden">{t('scanning') || 'Scanning'}...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3 md:w-4 md:h-4 md:mr-2" />
                <span className="hidden md:inline">{t('emailInbox.scanNow')}</span>
              </>
            )}
          </Button>
        ) : (
          <Button 
            onClick={() => window.location.href = `/member/${currentMember?.id}`}
            variant="outline"
            size="sm"
            className="text-xs md:text-sm"
          >
            <AlertCircle className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
            <span className="hidden sm:inline">{t('emailInbox.connectGmail')}</span>
            <span className="sm:hidden">Connect</span>
          </Button>
        )}
      </>
    );
  }, [currentMember, connectorStatus, scanning, showDismissed, t]);

  const loadCurrentUserMember = async () => {
    console.log('[EmailInbox] Loading current user member...');
    
    try {
      // Get the current user's family member profile using the /me endpoint
      const userMember = await FamilyMember.me();
      
      console.log('[EmailInbox] Got current user member:', userMember);
      
      if (userMember && userMember.id) {
        setCurrentMember(userMember);
      } else {
        console.error('[EmailInbox] No valid member returned from /me endpoint');
        toast({
          title: t('error'),
          description: 'Could not load your member profile',
          variant: 'destructive',
          duration: 5000
        });
      }
    } catch (error) {
      console.error('[EmailInbox] Failed to load current user member:', error);
      toast({
        title: t('error'),
        description: error.message,
        variant: 'destructive',
        duration: 5000
      });
    }
  };

  const loadConnectorStatus = async () => {
    if (!currentMember?.id) return;
    
    try {
      const status = await GmailConnector.getStatus(currentMember.id);
      setConnectorStatus(status);
    } catch (error) {
      console.error('Failed to load connector status:', error);
      setConnectorStatus({ connected: false });
    }
  };

  const loadPendingItems = async () => {
    if (!currentMember?.id) return;
    
    try {
      const status = showDismissed ? 'dismissed' : 'pending';
      const items = await GmailConnector.getItems(currentMember.id, status);
      setExtractedItems(items);
    } catch (error) {
      console.error('Failed to load pending items:', error);
    }
  };

  const handleScan = async () => {
    if (!currentMember?.id) {
      toast({
        title: t('emailInbox.notConnected'),
        description: t('emailInbox.connectFirst'),
        variant: 'destructive',
        duration: 3000
      });
      return;
    }

    setScanning(true);
    setExtractedItems([]);
    setScanProgress(t('gmailConnector.connecting'));
    
    try {
      setTimeout(() => setScanProgress(t('gmailConnector.fetching')), 500);
      setTimeout(() => setScanProgress(t('gmailConnector.analyzing')), 2000);
      
      const items = await GmailConnector.scan(currentMember.id, 2);
      setScanProgress(t('gmailConnector.processing', { count: items.length }));
      
      setExtractedItems(items);
      
      toast({
        title: t('gmailConnector.scanComplete'),
        description: t('gmailConnector.foundItems', { count: items.length }),
        duration: 5000
      });
      
      // Reload status to update last_scan time
      await loadConnectorStatus();
      
    } catch (error) {
      console.error('Failed to scan emails:', error);
      toast({
        title: t('gmailConnector.scanFailed'),
        description: t('gmailConnector.scanError'),
        variant: 'destructive',
        duration: 5000
      });
    } finally {
      setScanning(false);
      setScanProgress('');
    }
  };

  const handleAddToCalendar = async (item, index) => {
    if (addingItems.has(index)) return;
    
    setAddingItems(prev => new Set(prev).add(index));
    
    try {
      if (item.type === 'event' || item.type === 'reservation') {
        const startTime = item.start_time || new Date().toISOString();
        const startDate = new Date(startTime);
        
        let endTime;
        if (item.end_time) {
          const endDate = new Date(item.end_time);
          if (endDate.getTime() > startDate.getTime()) {
            endTime = item.end_time;
          } else {
            endTime = new Date(startDate.getTime() + 60 * 60 * 1000).toISOString();
          }
        } else {
          endTime = new Date(startDate.getTime() + 60 * 60 * 1000).toISOString();
        }
        
        const eventData = {
          family_id: family.id,
          title: item.title,
          description: item.description || `From email: ${item.source_subject}`,
          start_time: startTime,
          end_time: endTime,
          location: item.location || null,
          category: item.category || 'other',
          event_type: 'standard',
          family_member_ids: [currentMember.id]
        };
        
        await ScheduleEvent.create(eventData);
        
        // Mark item as added in database
        if (item.id) {
          await GmailConnector.markAdded(item.id);
        }
        
        await reload();
        
        toast({
          title: t('gmailConnector.addedToCalendar'),
          description: t('gmailConnector.eventAdded', { title: item.title }),
          duration: 3000
        });
        
      } else if (item.type === 'task') {
        const categoryMap = {
          'shopping': 'shopping',
          'errands': 'errands',
          'work': 'personal',
          'family': 'family',
          'other': 'chores'
        };
        const taskData = {
          family_id: family.id,
          title: item.title,
          description: item.description || `From email: ${item.source_subject}`,
          due_date: item.start_time || null,
          assigned_to: [currentMember.id],
          category: categoryMap[item.category] || 'chores',
          status: 'todo'
        };
        
        await Task.create(taskData);
        
        // Mark item as added in database
        if (item.id) {
          await GmailConnector.markAdded(item.id);
        }
        
        await reload();
        
        toast({
          title: t('gmailConnector.addedToTasks'),
          description: t('gmailConnector.taskAdded', { title: item.title }),
          duration: 3000
        });
      }
      
      // Remove from UI and reload pending items
      setExtractedItems(prev => prev.filter((_, i) => i !== index));
      await loadPendingItems();
      
    } catch (error) {
      console.error('Failed to add item:', error);
      toast({
        title: t('error'),
        description: t('gmailConnector.addError'),
        variant: 'destructive',
        duration: 5000
      });
    } finally {
      setAddingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(index);
        return newSet;
      });
    }
  };

  const handleDismiss = async (item, index) => {
    setDismissingItems(prev => new Set(prev).add(index));
    
    try {
      // Call API to dismiss item (mark as dismissed in database)
      await GmailConnector.dismissItem(item.id); // Use item.id, not email_id
      
      toast({
        title: t('gmailConnector.dismissed'),
        description: t('gmailConnector.itemDismissed', { title: item.title }),
        duration: 3000
      });
      
      // Remove from UI and reload
      setExtractedItems(prev => prev.filter((_, i) => i !== index));
      await loadPendingItems();
      
    } catch (error) {
      console.error('Failed to dismiss item:', error);
      toast({
        title: t('error'),
        description: t('gmailConnector.dismissError'),
        variant: 'destructive',
        duration: 5000
      });
    } finally {
      setDismissingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(index);
        return newSet;
      });
    }
  };

  const getItemIcon = (type) => {
    switch (type) {
      case 'event':
      case 'reservation':
        return <Calendar className="w-4 h-4" />;
      case 'task':
        return <CheckSquare className="w-4 h-4" />;
      default:
        return <Mail className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      school: 'bg-blue-100 text-blue-700',
      work: 'bg-purple-100 text-purple-700',
      sports: 'bg-green-100 text-green-700',
      medical: 'bg-red-100 text-red-700',
      social: 'bg-yellow-100 text-yellow-700',
      family: 'bg-pink-100 text-pink-700',
      other: 'bg-gray-100 text-gray-700'
    };
    return colors[category] || colors.other;
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Extracted Items */}
      <div className="flex-1 overflow-y-auto p-3 md:p-6">
        {extractedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mb-4">
              <Mail className="w-10 h-10 text-blue-600" />
            </div>
            <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2">
              {connectorStatus?.connected 
                ? t('emailInbox.readyToScan')
                : t('emailInbox.connectFirst')
              }
            </h3>
            <p className="text-sm md:text-base text-gray-600 max-w-md mb-6">
              {connectorStatus?.connected 
                ? (t('emailInbox.autoScanInfo') || 'New emails are automatically scanned when you open the app')
                : t('emailInbox.connectGmailFirst')
              }
            </p>
            {connectorStatus?.connected ? (
              <Button 
                onClick={handleScan} 
                disabled={scanning}
                size="lg"
                className="bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {scanProgress || t('gmailConnector.scanning')}
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {t('emailInbox.scanNow')}
                  </>
                )}
              </Button>
            ) : (
              <Button 
                onClick={() => window.location.href = `/member/${currentMember?.id}`}
                size="lg"
                className="bg-blue-600 hover:bg-blue-700"
              >
                <AlertCircle className="w-4 h-4 mr-2" />
                {t('emailInbox.goToSettings')}
              </Button>
            )}
          </div>
        ) : (
          <div className="w-full max-w-4xl mx-auto">
            <h2 className="text-base md:text-lg font-semibold text-gray-900 mb-4">
              {t('gmailConnector.foundInEmails')} ({extractedItems.length})
            </h2>
            <div className="space-y-3">
              <AnimatePresence>
                {extractedItems.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-3 md:p-4">
                        <div className="flex flex-col md:flex-row md:items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            {getItemIcon(item.type)}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                              <h4 className="font-medium text-gray-900 text-base md:text-lg">{item.title}</h4>
                              {item.category && (
                                <Badge className={getCategoryColor(item.category)}>
                                  {t(`categories.${item.category}`)}
                                </Badge>
                              )}
                            </div>
                            
                            {item.description && (
                              <p className="text-xs md:text-sm text-gray-600 mb-3">{item.description}</p>
                            )}
                            
                            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-3 text-xs md:text-sm text-gray-500 mb-3">
                              {item.start_time && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 md:w-4 md:h-4" />
                                  {new Date(item.start_time).toLocaleString()}
                                </span>
                              )}
                              {item.location && (
                                <span>📍 {item.location}</span>
                              )}
                            </div>
                            
                            {item.source_subject && (
                              <div className="pt-3 border-t text-xs text-gray-400">
                                {t('gmailConnector.fromEmail', { email: item.source_subject })}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex gap-2 flex-col sm:flex-row sm:flex-shrink-0 w-full sm:w-auto">
                            <Button 
                              onClick={() => handleAddToCalendar(item, index)}
                              disabled={addingItems.has(index)}
                              size="sm"
                              className="text-xs md:text-sm w-full sm:w-auto"
                            >
                              {addingItems.has(index) ? (
                                <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2 animate-spin" />
                              ) : (
                                item.type === 'task' ? (
                                  <CheckSquare className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                                ) : (
                                  <Calendar className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                                )
                              )}
                              {item.type === 'task' ? t('gmailConnector.addToTasks') : t('gmailConnector.addToCalendar')}
                            </Button>
                            
                            <Button 
                              onClick={() => handleDismiss(item, index)}
                              disabled={dismissingItems.has(index)}
                              variant="outline"
                              size="sm"
                              className="text-xs md:text-sm w-full sm:w-auto"
                            >
                              {dismissingItems.has(index) ? (
                                <Loader2 className="w-3 h-3 md:w-4 md:h-4 animate-spin" />
                              ) : (
                                'Dismiss'
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
