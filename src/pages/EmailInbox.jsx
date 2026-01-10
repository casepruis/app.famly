import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Mail, Calendar, CheckSquare, Loader2, AlertCircle } from "lucide-react";
import { GmailConnector } from '@/api/gmailConnectorClient';
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/components/common/LanguageProvider";
import { useFamilyData } from "@/hooks/FamilyDataContext";
import { ScheduleEvent, Task, FamilyMember } from "@/api/entities";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function EmailInbox() {
  const { t } = useLanguage();
  const { family, reload } = useFamilyData();
  const [familyMembers, setFamilyMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [connectorStatus, setConnectorStatus] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const [extractedItems, setExtractedItems] = useState([]);
  const [addingItems, setAddingItems] = useState(new Set());
  const { toast } = useToast();

  useEffect(() => {
    loadFamilyMembers();
  }, [family]);

  useEffect(() => {
    if (selectedMemberId) {
      loadConnectorStatus();
    }
  }, [selectedMemberId]);

  const loadFamilyMembers = async () => {
    if (!family?.id) return;
    
    try {
      const members = await FamilyMember.filter({ family_id: family.id });
      const realMembers = members.filter(m => m.role !== 'ai_assistant');
      setFamilyMembers(realMembers);
      
      // Auto-select first member with connected Gmail
      for (const member of realMembers) {
        try {
          const status = await GmailConnector.getStatus(member.id);
          if (status.connected) {
            setSelectedMemberId(member.id);
            break;
          }
        } catch (error) {
          continue;
        }
      }
      
      // If no connected member found, select first member
      if (!selectedMemberId && realMembers.length > 0) {
        setSelectedMemberId(realMembers[0].id);
      }
    } catch (error) {
      console.error('Failed to load family members:', error);
    }
  };

  const loadConnectorStatus = async () => {
    if (!selectedMemberId) return;
    
    try {
      const status = await GmailConnector.getStatus(selectedMemberId);
      setConnectorStatus(status);
    } catch (error) {
      console.error('Failed to load connector status:', error);
      setConnectorStatus({ connected: false });
    }
  };

  const handleScan = async () => {
    if (!selectedMemberId) {
      toast({
        title: t('emailInbox.selectMember'),
        description: t('emailInbox.selectMemberDescription'),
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
      
      const items = await GmailConnector.scan(selectedMemberId, 2);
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
          family_member_ids: [selectedMemberId]
        };
        
        await ScheduleEvent.create(eventData);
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
          assigned_to: [selectedMemberId],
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

  const selectedMember = familyMembers.find(m => m.id === selectedMemberId);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-yellow-500 flex items-center justify-center">
                <Mail className="w-5 h-5 text-white" />
              </div>
              {t('emailInbox.title')}
            </h1>
            <p className="text-sm text-gray-500 mt-1">{t('emailInbox.subtitle')}</p>
          </div>
        </div>

        {/* Member Selector and Scan Button */}
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <Select value={selectedMemberId || ''} onValueChange={setSelectedMemberId}>
              <SelectTrigger>
                <SelectValue placeholder={t('emailInbox.selectMemberPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {familyMembers.map(member => (
                  <SelectItem key={member.id} value={member.id}>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: member.color || '#9ca3af' }} />
                      {member.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {connectorStatus?.connected && (
            <Button 
              onClick={handleScan} 
              disabled={scanning}
              className="bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600"
            >
              {scanning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {scanProgress || t('gmailConnector.scanning')}
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  {t('emailInbox.scanEmails')}
                </>
              )}
            </Button>
          )}
        </div>

        {/* Status Info */}
        {selectedMemberId && connectorStatus && (
          <div className="mt-3">
            {connectorStatus.connected ? (
              <div className="flex items-center gap-2 text-sm">
                <Badge className="bg-green-100 text-green-700">
                  {t('gmailConnector.connected')}
                </Badge>
                {connectorStatus.email_address && (
                  <span className="text-gray-600">{connectorStatus.email_address}</span>
                )}
                {connectorStatus.last_scan && (
                  <span className="text-gray-500">
                    • {t('gmailConnector.lastScanned', { time: new Date(connectorStatus.last_scan).toLocaleString() })}
                  </span>
                )}
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-2 text-sm">
                <AlertCircle className="w-4 h-4 text-blue-600" />
                <span className="text-blue-900">
                  {t('emailInbox.notConnected', { name: selectedMember?.name })}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Extracted Items */}
      <div className="flex-1 overflow-y-auto p-6">
        {extractedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Mail className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('emailInbox.noItemsTitle')}
            </h3>
            <p className="text-gray-500 max-w-md">
              {connectorStatus?.connected 
                ? t('emailInbox.noItemsConnected')
                : t('emailInbox.noItemsNotConnected')
              }
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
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
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            {getItemIcon(item.type)}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h4 className="font-medium text-gray-900 text-lg">{item.title}</h4>
                              {item.category && (
                                <Badge className={getCategoryColor(item.category)}>
                                  {t(`categories.${item.category}`)}
                                </Badge>
                              )}
                            </div>
                            
                            {item.description && (
                              <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                            )}
                            
                            <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-3">
                              {item.start_time && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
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
                          
                          <Button 
                            onClick={() => handleAddToCalendar(item, index)}
                            disabled={addingItems.has(index)}
                            className="flex-shrink-0"
                          >
                            {addingItems.has(index) ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              item.type === 'task' ? (
                                <CheckSquare className="w-4 h-4 mr-2" />
                              ) : (
                                <Calendar className="w-4 h-4 mr-2" />
                              )
                            )}
                            {item.type === 'task' ? t('gmailConnector.addToTasks') : t('gmailConnector.addToCalendar')}
                          </Button>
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
