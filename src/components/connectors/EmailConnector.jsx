import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Mail, Calendar, CheckSquare, Loader2, AlertCircle, ExternalLink, Trash2 } from "lucide-react";
import { GmailConnector } from '@/api/gmailConnectorClient';
import { motion, AnimatePresence } from "framer-motion";

export default function EmailConnector({ familyMemberId, memberName }) {
  const [status, setStatus] = useState({ connected: false, loading: true });
  const [scanning, setScanning] = useState(false);
  const [extractedItems, setExtractedItems] = useState([]);
  const [showItems, setShowItems] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadStatus();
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
        title: 'Connection Failed',
        description: 'Could not connect to Gmail. Please try again.',
        variant: 'destructive',
        duration: 5000
      });
    }
  };

  const handleScan = async () => {
    setScanning(true);
    setExtractedItems([]);
    
    try {
      const items = await GmailConnector.scan(familyMemberId, 7);
      setExtractedItems(items);
      setShowItems(true);
      
      toast({
        title: 'Scan Complete',
        description: `Found ${items.length} actionable items in your emails`,
        duration: 5000
      });
      
    } catch (error) {
      console.error('Failed to scan emails:', error);
      toast({
        title: 'Scan Failed',
        description: 'Could not scan emails. Please try again.',
        variant: 'destructive',
        duration: 5000
      });
    } finally {
      setScanning(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect Gmail? You can reconnect anytime.')) return;
    
    try {
      await GmailConnector.disconnect(familyMemberId);
      setStatus({ connected: false, loading: false });
      setExtractedItems([]);
      setShowItems(false);
      
      toast({
        title: 'Disconnected',
        description: 'Gmail has been disconnected',
        duration: 5000
      });
      
    } catch (error) {
      console.error('Failed to disconnect:', error);
      toast({
        title: 'Error',
        description: 'Could not disconnect Gmail',
        variant: 'destructive',
        duration: 5000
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
          <p className="text-sm text-gray-500">Loading Gmail status...</p>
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
                <CardTitle className="text-lg">Gmail Connector</CardTitle>
                <p className="text-sm text-gray-500">Auto-scan emails for events & tasks</p>
              </div>
            </div>
            {status.connected && (
              <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                Connected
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
                    <p className="font-medium text-blue-900 mb-1">How it works:</p>
                    <ul className="text-blue-700 space-y-1 list-disc list-inside">
                      <li>Connect your Gmail account securely</li>
                      <li>We scan recent emails for reservations, appointments, events</li>
                      <li>AI extracts dates, locations, and details automatically</li>
                      <li>Add them to your family calendar with one click</li>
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
                Connect Gmail Account
              </Button>
              
              <p className="text-xs text-center text-gray-500">
                Read-only access. You can disconnect anytime.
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
                          Last scanned: {new Date(status.last_scan).toLocaleDateString()}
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
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Scan Emails Now
                    </>
                  )}
                </Button>
                
                {extractedItems.length > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => setShowItems(!showItems)}
                  >
                    {showItems ? 'Hide' : 'Show'} Items ({extractedItems.length})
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
                <CardTitle className="text-lg">Found in Emails</CardTitle>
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
                                {item.category}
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
                              From email: "{item.source_subject}"
                            </div>
                          )}
                        </div>
                        
                        <Button size="sm" variant="outline">
                          Add to Calendar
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
