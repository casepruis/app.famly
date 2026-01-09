import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Mail, Calendar, CheckSquare, Loader2, AlertCircle, ExternalLink, Trash2 } from "lucide-react";
import { GmailConnector } from '@/api/gmailConnectorClient';
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/components/common/LanguageProvider";
import { useFamilyData } from "@/hooks/FamilyDataContext";
import { ScheduleEvent, Task } from "@/api/entities";

export default function EmailConnector({ familyMemberId, memberName }) {
  const { t } = useLanguage();
  const { family, reload } = useFamilyData();
  const [status, setStatus] = useState({ connected: false, loading: true });
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const [extractedItems, setExtractedItems] = useState([]);
  const [showItems, setShowItems] = useState(false);
  const [addingItems, setAddingItems] = useState(new Set());
  const { toast } = useToast();

  useEffect(() => {
    loadStatus();
    
    // Check if we just completed OAuth flow
    const urlParams = new URLSearchParams(window.location.search);
    const gmailConnected = urlParams.get('gmail_connected');
    const email = urlParams.get('email');
    
    if (gmailConnected === 'true' && email) {
      // Show success message
      toast({
        title: t('gmailConnector.connected'),
        description: t('gmailConnector.connectedSuccess', { email }),
        variant: 'default',
        duration: 5000
      });
      
      // Clean up URL parameters
      window.history.replaceState({}, '', window.location.pathname);
      
      // Reload status to show connected state
      setTimeout(() => loadStatus(), 500);
    }
  }, [familyMemberId]);

  const loadStatus = async () => {
    try {
      const data = await GmailConnector.getStatus(familyMemberId);
      setStatus({ ...data, loading: false });
    } catch (error) {
      console.error('Failed to load connector status:', error);
      setStatus({ connected: false, loading: false });
    }
  };

  const handleConnect = async () => {
    try {
      // Initiate OAuth flow
      const { authorization_url, state } = await GmailConnector.connect(familyMemberId);
      
      // Store state for validation after redirect
      localStorage.setItem('gmail_oauth_state', state);
      localStorage.setItem('gmail_oauth_member_id', familyMemberId);
      
      // Redirect to Google OAuth
      window.location.href = authorization_url;
      
    } catch (error) {
      console.error('Failed to connect Gmail:', error);
      toast({
        title: t('gmailConnector.connectionFailed'),
        description: t('gmailConnector.connectionError'),
        variant: 'destructive',
        duration: 5000
      });
    }
  };

  const handleScan = async () => {
    setScanning(true);
    setExtractedItems([]);
    setScanProgress(t('gmailConnector.connecting'));
    
    try {
      // Show progress feedback
      setTimeout(() => setScanProgress(t('gmailConnector.fetching')), 500);
      setTimeout(() => setScanProgress(t('gmailConnector.analyzing')), 2000);
      
      const items = await GmailConnector.scan(familyMemberId, 2);
      setScanProgress(t('gmailConnector.processing', { count: items.length }));
      
      setExtractedItems(items);
      setShowItems(true);
      
      toast({
        title: t('gmailConnector.scanComplete'),
        description: t('gmailConnector.foundItems', { count: items.length }),
        duration: 5000
      });
      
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

  const handleDisconnect = async () => {
    if (!window.confirm(t('gmailConnector.disconnectConfirm'))) return;
    
    try {
      await GmailConnector.disconnect(familyMemberId);
      setStatus({ connected: false, loading: false });
      setExtractedItems([]);
      setShowItems(false);
      
      toast({
        title: t('gmailConnector.disconnected'),
        description: t('gmailConnector.disconnectedSuccess'),
        duration: 5000
      });
      
    } catch (error) {
      console.error('Failed to disconnect:', error);
      toast({
        title: t('error'),
        description: t('gmailConnector.disconnectError'),
        variant: 'destructive',
        duration: 5000
      });
    }
  };

  const handleAddToCalendar = async (item, index) => {
    if (addingItems.has(index)) return; // Prevent double-click
    
    setAddingItems(prev => new Set(prev).add(index));
    
    try {
      if (item.type === 'event' || item.type === 'reservation') {
        // Add as calendar event
        const startTime = item.start_time || new Date().toISOString();
        const startDate = new Date(startTime);
        
        // Calculate end_time: compare actual Date values, not strings
        let endTime;
        if (item.end_time) {
          const endDate = new Date(item.end_time);
          // Only use provided end_time if it's actually later than start_time
          if (endDate.getTime() > startDate.getTime()) {
            endTime = item.end_time;
          } else {
            // Same or earlier time - add 1 hour
            endTime = new Date(startDate.getTime() + 60 * 60 * 1000).toISOString();
          }
        } else {
          // No end_time provided - add 1 hour
          endTime = new Date(startDate.getTime() + 60 * 60 * 1000).toISOString();
        }
        
        console.log('🔍 [EVENT] start_time:', startTime, 'end_time:', endTime, 'start ms:', startDate.getTime(), 'end ms:', new Date(endTime).getTime());
        
        const eventData = {
          family_id: family.id,
          title: item.title,
          description: item.description || `From email: ${item.source_subject}`,
          start_time: startTime,
          end_time: endTime,
          location: item.location || null,
          category: item.category || 'other',
          event_type: 'standard',
          family_member_ids: [familyMemberId]
        };
        
        await ScheduleEvent.create(eventData);
        await reload();
        
        toast({
          title: t('gmailConnector.addedToCalendar'),
          description: t('gmailConnector.eventAdded', { title: item.title }),
          duration: 3000
        });
        
      } else if (item.type === 'task') {
        // Add as task
        // Map category to valid task category enum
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
          assigned_to: [familyMemberId],
          category: categoryMap[item.category] || 'chores',
          status: 'todo'
        };
        
        await Task.create(taskData);
        await reload();
        
        toast({
          title: t('gmailConnector.addedToTasks'),
          description: t('gmailConnector.taskAdded', { title: item.title }),
          duration: 3000
        });
      }
      
      // Remove item from extracted list
      setExtractedItems(prev => prev.filter((_, i) => i !== index));
      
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

  if (status.loading) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-500 mb-2" />
          <p className="text-sm text-gray-500">{t('gmailConnector.loading')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-yellow-500 flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-lg">{t('gmailConnector.title')}</CardTitle>
                <p className="text-sm text-gray-500">{t('gmailConnector.subtitle')}</p>
              </div>
            </div>
            {status.connected && (
              <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                {t('gmailConnector.connected')}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!status.connected ? (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-blue-900 mb-1">{t('gmailConnector.howItWorks')}</p>
                    <ul className="text-blue-700 space-y-1 list-disc list-inside">
                      <li>{t('gmailConnector.step1')}</li>
                      <li>{t('gmailConnector.step2')}</li>
                      <li>{t('gmailConnector.step3')}</li>
                      <li>{t('gmailConnector.step4')}</li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={handleConnect} 
                className="w-full bg-gradient-to-r from-red-500 to-yellow-500 hover:from-red-600 hover:to-yellow-600 text-white"
                size="lg"
              >
                <Mail className="w-5 h-5 mr-2" />
                {t('gmailConnector.connectButton')}
              </Button>
              
              <p className="text-xs text-center text-gray-500">
                {t('gmailConnector.readOnly')}
              </p>
            </>
          ) : (
            <>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex gap-3">
                    <Mail className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-green-900 mb-1">
                        {status.email_address || `${memberName}'s Gmail`}
                      </p>
                      {status.last_scan && (
                        <p className="text-green-700">
                          {t('gmailConnector.lastScanned', { time: new Date(status.last_scan).toLocaleString() })}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDisconnect}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={handleScan} 
                  disabled={scanning}
                  className="flex-1"
                  variant="outline"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {scanProgress || t('gmailConnector.scanning')}
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      {t('gmailConnector.scanButton')}
                    </>
                  )}
                </Button>
                
                {extractedItems.length > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => setShowItems(!showItems)}
                  >
                    {showItems ? t('common.hide') : t('common.show')} {t('gmailConnector.items')} ({extractedItems.length})
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Extracted Items */}
      <AnimatePresence>
        {showItems && extractedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('gmailConnector.foundInEmails')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {extractedItems.map((item, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          {getItemIcon(item.type)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h4 className="font-medium text-gray-900">{item.title}</h4>
                            {item.category && (
                              <Badge className={getCategoryColor(item.category)}>
                                {t(`categories.${item.category}`)}
                              </Badge>
                            )}
                          </div>
                          
                          {item.description && (
                            <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                          )}
                          
                          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                            {item.start_time && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(item.start_time).toLocaleString()}
                              </span>
                            )}
                            {item.location && (
                              <span>📍 {item.location}</span>
                            )}
                          </div>
                          
                          {item.source_subject && (
                            <div className="mt-2 pt-2 border-t text-xs text-gray-400">
                              {t('gmailConnector.fromEmail', { email: item.source_subject })}
                            </div>
                          )}
                        </div>
                        
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleAddToCalendar(item, index)}
                          disabled={addingItems.has(index)}
                        >
                          {addingItems.has(index) ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            item.type === 'task' ? t('gmailConnector.addToTasks') : t('gmailConnector.addToCalendar')
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
