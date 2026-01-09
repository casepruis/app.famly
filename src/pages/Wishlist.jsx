import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FamilyMember, WishlistItem } from '@/api/entities';
import { useFamilyData } from "@/hooks/FamilyDataContext";
import { useLanguage } from "@/components/common/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gift, Lock, Loader2, Link as LinkIcon, Check, Plus, X, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { InvokeLLM } from "@/api/integrations";

const Wishlist = () => {
  const [searchParams] = useSearchParams();
  const { user, family, members, isFamilyMember, memberId } = useFamilyData();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', url: '', price: '' });
  const [isAdding, setIsAdding] = useState(false);
  const [accessState, setAccessState] = useState('loading');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [member, setMember] = useState(null);


  useEffect(() => {
  // Use lowercase 'memberid' to match the URL
  const memberIdParam = searchParams.get('memberid');
    console.log('Wishlist useEffect: members', members, 'memberIdParam', memberIdParam);
    if (members && memberIdParam) {
      const m = members.find(m => m.id === memberIdParam);
      console.log('Wishlist useEffect: found member', m);
      setMember(m);
    } else {
      setMember(null);
    }
    setAccessState('loading');
  }, [members, searchParams]);

  useEffect(() => {
    if (member && member.id) {
      console.log('Wishlist useEffect: loading items for member', member.id);
      loadItems(member.id);
    } else if (members && members.length > 0) {
      console.warn('Wishlist: No valid member selected, cannot load items.');
    }
  }, [member, members]);

  const loadItems = async (memberIdToLoad) => {
    setAccessState('loading');
    try {
      console.log('Calling WishlistItem.filter with', memberIdToLoad);
      const response = await WishlistItem.filter({ family_member_id: memberIdToLoad });
      console.log('WishlistItem.filter response:', response);
      const itemsArray = Array.isArray(response) ? response : (response?.results || []);
      setItems(itemsArray);
      setAccessState('visible');
    } catch (e) {
      setItems([]);
      setAccessState('error');
      setErrorMessage(t('couldNotLoadWishlist') || 'Could not load wishlist');
      console.error('WishlistItem.filter error:', e);
    }
  };

  const handleClaim = async (item) => {
    try {
      await WishlistItem.update(item.id, { status: 'claimed', claimed_by_name: user?.name });
      toast({ title: t('itemClaimed') || 'Item claimed!', description: t('itemClaimedSuccess', { name: item.name }) || `You claimed ${item.name}`, duration: 5000 });
      loadItems(member.id);
    } catch (e) {
      console.error("Error claiming item:", e);
      toast({ title: t('error') || 'Error', description: t('couldNotClaimItem') || 'Could not claim item', variant: "destructive", duration: 5000 });
    }
  };

  const handleUnclaim = async (item) => {
    if (window.confirm(t('confirmUnclaimItem') || 'Release this item?')) {
      try {
        await WishlistItem.update(item.id, { status: 'available', claimed_by_name: null });
        toast({ title: t('itemReleased') || 'Item released', description: t('itemReleasedSuccess', { name: item.name }) || `${item.name} is available again`, duration: 5000 });
        loadItems(member.id);
      } catch (e) {
        console.error("Error releasing item:", e);
        toast({ title: t('error') || 'Error', description: t('couldNotReleaseItem') || 'Could not release item', variant: "destructive", duration: 5000 });
      }
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItem.name) {
      toast({ title: t('nameRequired') || 'Name required', variant: "destructive", duration: 5000 });
      return;
    }
    setIsAdding(true);
    try {
      let price = newItem.price ? parseFloat(newItem.price) : null;
      if (newItem.url && !price) {
        try {
          const priceResult = await InvokeLLM({
            prompt: `Extract the numeric price from this URL content: ${newItem.url}`,
            add_context_from_internet: true,
            response_json_schema: {
              type: "object",
              properties: { price: { type: "number" } }
            }
          });
          if (priceResult && typeof priceResult.price === 'number') {
            price = priceResult.price;
          }
        } catch (priceError) {
          console.warn("Could not auto-fetch price:", priceError);
        }
      }
      await WishlistItem.create({
        name: newItem.name,
        url: newItem.url || null,
        price: price,
        family_member_id: member.id
      });
      toast({ title: t('itemAdded') || 'Item added!', description: t('itemAddedSuccess', { name: newItem.name }) || `${newItem.name} added to wishlist`, duration: 5000 });
      setNewItem({ name: '', url: '', price: '' });
      setShowAddForm(false);
      loadItems(member.id);
    } catch (e) {
      console.error("Error adding item:", e);
      toast({ title: t('error') || 'Error', description: t('couldNotAddItem') || 'Could not add item', variant: "destructive", duration: 5000 });
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (window.confirm(t('confirmDeleteItem') || 'Delete this item?')) {
      try {
        await WishlistItem.delete(itemId);
        toast({ title: t('itemDeleted') || 'Item deleted', description: t('itemDeletedSuccess') || 'Item removed from wishlist', duration: 5000 });
        loadItems(member.id);
      } catch (e) {
        console.error("Error deleting item:", e);
        toast({ title: t('error') || 'Error', description: t('couldNotDeleteItem') || 'Could not delete item', variant: "destructive", duration: 5000 });
      }
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: t('linkCopied') || 'Link copied!',
      description: t('wishlistLinkCopied') || 'Wishlist link copied to clipboard',
      duration: 5000
    });
  };

  if (accessState === 'loading') {
    if (members && members.length > 0 && !member) {
      return (
        <div className="container mx-auto p-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <X className="w-12 h-12 mx-auto text-red-500 mb-4" />
              <h2 className="text-xl font-semibold mb-2">{t('noValidMember') || 'No valid member'}</h2>
              <p className="text-muted-foreground">{t('memberNotFound') || 'Could not find family member'}</p>
            </CardContent>
          </Card>
        </div>
      );
    }
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary mb-4" />
            <h2 className="text-xl font-semibold mb-2">{t('loadingWishlist') || 'Loading wishlist...'}</h2>
            <p className="text-muted-foreground">{t('pleaseWait') || 'Please wait'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accessState === 'error') {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <X className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">{t('error') || 'Error'}</h2>
            <p className="text-muted-foreground mb-4">{t('somethingWentWrong') || 'Something went wrong'}</p>
            <div className="p-4 text-red-600 rounded-md bg-red-50">{errorMessage}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accessState === 'password_prompt') {
    return (
      <div className="container mx-auto p-6 max-w-md">
        <Card>
          <CardHeader>
            <div style={{ backgroundColor: member?.color || '#8b5cf6' }} className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
              {member?.name?.charAt(0)?.toUpperCase() || '🔒'}
            </div>
            <CardTitle className="text-center">{t('wishlist') || 'Wishlist'}</CardTitle>
            <p className="text-center text-muted-foreground">{t('enterPasswordToView') || 'Enter password to view'}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Lock className="w-5 h-5 text-muted-foreground"/>
                <span className="font-medium">{t('wishlistProtected') || 'This wishlist is protected'}</span>
              </div>
              <Input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder={t('enterPassword') || 'Enter password'} 
                required 
              />
              <Button type="submit" className="w-full">{t('unlock') || 'Unlock'}</Button>
              {errorMessage && <p className="text-sm text-red-500">{errorMessage}</p>}
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accessState === 'visible') {
    return (
      <div className="container mx-auto p-6">
        <Card className="mb-6">
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl font-bold" style={{ backgroundColor: member?.color || '#8b5cf6' }}>
                  {member?.name?.charAt(0)?.toUpperCase() || '🎁'}
                </div>
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Gift className="w-6 h-6" />
                    {t('wishlist') || 'Wishlist'} {member?.name ? `- ${member.name}` : ''}
                  </h1>
                  {member?.dob && (
                    <p className="text-muted-foreground text-sm">
                      {t('turningAge', { age: new Date().getFullYear() - new Date(member.dob).getFullYear() + 1 }) || `Turning ${new Date().getFullYear() - new Date(member.dob).getFullYear() + 1}`}
                    </p>
                  )}
                </div>
              </div>
              <Button onClick={handleCopyUrl} variant="outline" size="sm" className="gap-2">
                <LinkIcon className="w-4 h-4" />
                {t('copyLink') || 'Copy link'}
              </Button>
            </div>
          </CardHeader>
        </Card>

        {isFamilyMember && (
          <div className="mb-6 flex justify-end">
            <Button variant="ghost" size="icon" onClick={() => setShowAddForm(!showAddForm)} className="text-gray-500 hover:text-gray-700" title={showAddForm ? t('cancel') : t('addNewItem')}>
              {showAddForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </Button>
          </div>
        )}

        <AnimatePresence>
          {showAddForm && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <Card className="mb-6">
                <CardContent className="pt-6">
                  <form onSubmit={handleAddItem} className="space-y-4">
                    <Input
                      placeholder={t('whatDoYouWant') || 'What do you want?'}
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      required
                    />
                    <Input
                      placeholder={t('productLink') + ' (' + t('optional') + ')'}
                      value={newItem.url}
                      onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
                    />
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={t('price') + ' (' + t('optional') + ' - ' + t('autoFetched') + ')'}
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                    />
                    <Button type="submit" disabled={isAdding} className="w-full">
                      {isAdding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                      {isAdding ? t('adding') : t('addItem')}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {items.map((item, index) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ delay: index * 0.05 }}>
                <Card className={`h-full flex flex-col ${item.status === 'claimed' ? 'opacity-60' : ''}`}>
                  <CardContent className="pt-6 flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className={`font-semibold text-lg ${item.status === 'claimed' ? 'line-through text-muted-foreground' : ''}`}>
                        {item.name}
                      </h3>
                      {isFamilyMember && (
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:text-red-700 h-8 w-8">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="min-h-[2rem] mb-3">
                      {typeof item.price === 'number' && (
                        <p className={`text-xl font-bold ${item.status === 'claimed' ? 'text-muted-foreground' : 'text-green-600'}`}>
                          €{item.price.toFixed(2)}
                        </p>
                      )}
                    </div>

                    {item.url && (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 text-sm mb-4 hover:underline ${item.status === 'claimed' ? 'text-muted-foreground' : 'text-primary'}`}>
                        <LinkIcon className="w-4 h-4" />
                        {t('viewProduct') || 'View product'}
                      </a>
                    )}

                    <div className="mt-auto">
                      {item.status === 'claimed' ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-950 px-3 py-2 rounded-lg">
                            <Check className="w-4 h-4" />
                            <span className="text-sm font-medium">
                              {t('claimedBy', { name: item.claimed_by_name }) || `Claimed by ${item.claimed_by_name}`}
                            </span>
                          </div>
                          {isFamilyMember && (
                            <Button variant="outline" size="sm" onClick={() => handleUnclaim(item)} className="w-full">
                              {t('release') || 'Release'}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Button variant="outline" onClick={() => handleClaim(item)} className="w-full">
                          <Gift className="w-4 h-4 mr-2" />
                          {t('claimItem') || 'Claim item'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {items.length === 0 && (
          <Card>
            <CardContent className="pt-12 pb-12 text-center">
              <Gift className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">{t('noItemsYet') || 'No items yet'}</h3>
              <p className="text-muted-foreground">
                {isFamilyMember ? t('addFirstItem') || 'Add your first item!' : t('wishlistEmpty') || 'This wishlist is empty'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }
};

export default Wishlist;
