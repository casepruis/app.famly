import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Mail, Loader2, AlertCircle, Trash2 } from "lucide-react";
import { GmailConnector } from '@/api/gmailConnectorClient';
import { useLanguage } from "@/components/common/LanguageProvider";

export default function EmailConnectorSettings({ familyMemberId, memberName }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState({ connected: false, loading: true });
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

  const handleDisconnect = async () => {
    if (!window.confirm(t('gmailConnector.disconnectConfirm'))) return;
    
    try {
      await GmailConnector.disconnect(familyMemberId);
      setStatus({ connected: false, loading: false });
      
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
                  <p className="text-green-600 mt-2">
                    {t('gmailConnector.manageInEmailPage')}
                  </p>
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
        )}
      </CardContent>
    </Card>
  );
}
