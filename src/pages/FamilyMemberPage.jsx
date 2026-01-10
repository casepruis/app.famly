import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FamilyMember, User, UserWhitelist, FamilyInvitation } from "@/api/entities";
import { listCalendarTokens, createCalendarToken, deleteCalendarToken, regenerateCalendarToken } from "@/api/calendarClient";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "@/components/common/LanguageProvider";
import { Edit, CalendarIcon, Copy, Trash2, RotateCw, Palette } from "lucide-react";
import EmailConnectorSettings from "@/components/connectors/EmailConnectorSettings";

export default function FamilyMemberPage() {
  const { id } = useParams();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  
  // Calendar sharing state
  const [tokens, setTokens] = useState([]);
  const [tokensLoading, setTokensLoading] = useState(false);
  const [newTokenName, setNewTokenName] = useState("");
  
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Member editing constants
  const availableColors = [
    '#ef4444', '#f97316', '#84cc16', '#22c55e', '#14b8a6',
    '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#ec4899'
  ];

  const roles = [
    { value: 'parent', label: t('parent') || 'Parent' },
    { value: 'child', label: t('child') || 'Child' },
    { value: 'guardian', label: t('guardian') || 'Guardian' },
    { value: 'other', label: t('other') || 'Other' }
  ];

  useEffect(() => {
    fetchMember();
    fetchCalendarTokens();
  }, [id]);

  async function fetchMember() {
    setLoading(true);
    try {
      const data = await FamilyMember.get(id);
      setMember(data);
      setEditData({
        name: data.name || '',
        role: data.role || 'child',
        color: data.color || availableColors[0],
        dob: data.dob || '',
        wishlist_password: data.wishlist_password || ''
      });
    } catch (e) {
      toast({ title: t('error') || 'Error', description: t('couldNotLoadMember') || 'Could not load member', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  async function fetchCalendarTokens() {
    setTokensLoading(true);
    try {
      const data = await listCalendarTokens();
      console.log('Calendar tokens response:', data); // Debug log
      setTokens(data.tokens || data);
    } catch (e) {
      // Silent fail for calendar tokens
    } finally {
      setTokensLoading(false);
    }
  }

  const handleSave = async () => {
    try {
      const cleaned = Object.fromEntries(
        Object.entries({
          ...editData,
          dob: editData.dob ? new Date(editData.dob).toISOString().split("T")[0] : null,
        }).filter(([_, v]) => v !== undefined)
      );
      
      await FamilyMember.update(member.id, cleaned);
      toast({ title: t('memberUpdated') || 'Member updated', duration: 5000 });
      
      setMember({ ...member, ...cleaned });
      setEditing(false);
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: t('error') || 'Error',
        description: t('couldNotSaveMember') || 'Could not save member',
        variant: "destructive",
        duration: 5000
      });
    }
  };

  // Calendar sharing functions
  async function handleCreateToken(e) {
    e.preventDefault();
    if (!newTokenName) return;
    try {
      await createCalendarToken(newTokenName);
      setNewTokenName("");
      toast({ title: t('calendarLinkCreated') || "Calendar link created" });
      fetchCalendarTokens();
    } catch (e) {
      toast({ title: "Failed to create link", variant: "destructive" });
    }
  }

  async function handleDeleteToken(tokenId) {
    if (!window.confirm(t('confirmDeleteCalendarLink') || "Delete this calendar link?")) return;
    try {
      await deleteCalendarToken(tokenId);
      toast({ title: t('calendarLinkDeleted') || "Calendar link deleted" });
      fetchCalendarTokens();
    } catch (e) {
      toast({ title: "Failed to delete link", variant: "destructive" });
    }
  }

  async function handleRegenerateToken(tokenId) {
    if (!window.confirm(t('confirmRegenerateCalendarLink') || "Regenerate this calendar link? Old link will stop working.")) return;
    try {
      await regenerateCalendarToken(tokenId);
      toast({ title: t('calendarLinkRegenerated') || "Calendar link regenerated" });
      fetchCalendarTokens();
    } catch (e) {
      toast({ title: "Failed to regenerate link", variant: "destructive" });
    }
  }

  function handleCopyUrl(url) {
    navigator.clipboard.writeText(url);
    toast({ title: t('copiedToClipboard') || "Copied to clipboard" });
  }

  if (loading) return <div className="p-6">{t('loading') || 'Loading'}...</div>;
  if (!member) return <div className="p-6">{t('memberNotFound') || 'Member not found'}</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">&larr; {t('back') || 'Back'}</Button>
      
      <div className="grid gap-6 md:grid-cols-2">
        {/* Member Details Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{member.name}</CardTitle>
            <Button 
              variant={editing ? "default" : "outline"} 
              size="sm" 
              onClick={() => editing ? handleSave() : setEditing(true)}
            >
              <Edit className="w-4 h-4 mr-2" />
              {editing ? (t('save') || 'Save') : (t('edit') || 'Edit')}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {editing ? (
              <>
                <div>
                  <Label>{t('name') || 'Name'}</Label>
                  <Input
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    placeholder={t('enterName') || 'Enter name'}
                  />
                </div>
                
                <div>
                  <Label>{t('role') || 'Role'}</Label>
                  <Select value={editData.role} onValueChange={(value) => setEditData({ ...editData, role: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          {role.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>{t('color') || 'Color'}</Label>
                  <div className="flex gap-2 mt-2">
                    {availableColors.map((color) => (
                      <button
                        key={color}
                        className={`w-8 h-8 rounded-full border-2 ${editData.color === color ? 'border-gray-600' : 'border-gray-300'}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setEditData({ ...editData, color })}
                      />
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label>{t('dateOfBirth') || 'Date of Birth'}</Label>
                  <Input
                    type="date"
                    value={editData.dob}
                    onChange={(e) => setEditData({ ...editData, dob: e.target.value })}
                  />
                </div>
                
                <div>
                  <Label>{t('wishlistPassword') || 'Wishlist Password'}</Label>
                  <Input
                    type="password"
                    value={editData.wishlist_password}
                    onChange={(e) => setEditData({ ...editData, wishlist_password: e.target.value })}
                    placeholder={t('optionalPassword') || 'Optional password'}
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button onClick={handleSave}>{t('save') || 'Save'}</Button>
                  <Button variant="outline" onClick={() => setEditing(false)}>{t('cancel') || 'Cancel'}</Button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="font-medium">{t('role') || 'Role'}:</span>
                  <span className="ml-2 capitalize">{member.role}</span>
                </div>
                <div>
                  <span className="font-medium">{t('color') || 'Color'}:</span>
                  <span className="ml-2 inline-block w-6 h-6 rounded-full align-middle" style={{ background: member.color || '#e0e0e0' }}></span>
                </div>
                <div>
                  <span className="font-medium">{t('email') || 'Email'}:</span>
                  <span className="ml-2">{member.user_id || member.pending_user_email || t('notConnected') || 'Not connected'}</span>
                </div>
                {member.dob && (
                  <div>
                    <span className="font-medium">{t('dateOfBirth') || 'Date of Birth'}:</span>
                    <span className="ml-2">{new Date(member.dob).toLocaleDateString()}</span>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Calendar Sharing Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              {t('calendarSharing') || 'Calendar Sharing'}
            </CardTitle>
            <p className="text-gray-500 text-sm">{t('shareCalendarDesc') || 'Share family calendar with external apps'}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateToken} className="flex gap-2 items-end">
              <div className="flex-1">
                <Label>{t('deviceName') || 'Device/App Name'}</Label>
                <Input
                  value={newTokenName}
                  onChange={(e) => setNewTokenName(e.target.value)}
                  placeholder={t('enterDeviceName') || 'e.g. iPhone Calendar'}
                />
              </div>
              <Button type="submit" disabled={!newTokenName}>
                {t('create') || 'Create'}
              </Button>
            </form>
            
            {tokensLoading ? (
              <div className="text-center py-4">{t('loading') || 'Loading'}...</div>
            ) : tokens.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                {t('noCalendarLinks') || 'No calendar links created yet'}
              </div>
            ) : (
              <div className="space-y-3">
                {tokens.map((token) => {
                  console.log('Token object keys:', Object.keys(token)); // Debug log
                  console.log('Token object:', token); // Debug log
                  const feedUrl = token.feed_url; // Use the feed_url from backend
                  console.log('Feed URL:', feedUrl); // Debug log
                  return (
                    <div key={token.id} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{token.name}</span>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyUrl(feedUrl)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRegenerateToken(token.id)}
                          >
                            <RotateCw className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteToken(token.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 font-mono bg-gray-50 p-2 rounded break-all">
                        {feedUrl}
                      </div>
                      {token.last_accessed && (
                        <div className="text-xs text-gray-400 mt-1">
                          {t('lastAccessed') || 'Last accessed'}: {new Date(token.last_accessed).toLocaleString()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Email Connector */}
      <div className="mt-6">
        <EmailConnectorSettings familyMemberId={member.id} memberName={member.name} />
      </div>
      
      {/* Additional Actions */}
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('additionalActions') || 'Additional Actions'}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => navigate(`/wishlist?memberId=${member.id}`)}>
                {t('wishlist') || 'Wishlist'}
              </Button>
              {/* Add more member-specific actions here */}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
