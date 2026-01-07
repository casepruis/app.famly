import React from 'react';
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useLanguage } from '@/components/common/LanguageProvider';

export default function InlineWishlistReview({ item, itemIndex, familyMembers, onWishlistUpdate }) {
  const { t } = useLanguage();

  const handleUpdate = (field, value) => {
    onWishlistUpdate(itemIndex, { ...item, [field]: value });
  };

  const handleMemberAssignmentChange = (memberId, checked) => {
    handleUpdate('family_member_id', checked ? memberId : null);
  };

  return (
    <div className="space-y-2">
      {/* Item name with checkbox */}
      <div className="flex items-center gap-2">
        <Checkbox
          id={`wishlist-select-${itemIndex}`}
          checked={item.selected !== false}
          onCheckedChange={(checked) => handleUpdate('selected', checked)}
          className="h-3.5 w-3.5 flex-shrink-0"
        />
        <Input
          value={item.name || item.title || ''}
          onChange={(e) => {
            handleUpdate('name', e.target.value);
            handleUpdate('title', e.target.value);
          }}
          className="flex-1 h-7 text-xs border-purple-200 bg-white"
          placeholder={t('wishlistItemName') || 'Wishlist item'}
        />
      </div>
      
      {/* Member selection - compact */}
      <div className="flex flex-wrap gap-2 pl-5">
        {familyMembers.map(member => (
          <label 
            key={member.id} 
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs cursor-pointer transition-colors ${
              item.family_member_id === member.id 
                ? 'bg-purple-200 text-purple-900 font-medium' 
                : 'bg-gray-100 text-gray-600 hover:bg-purple-100'
            }`}
          >
            <input
              type="checkbox"
              checked={item.family_member_id === member.id}
              onChange={(e) => handleMemberAssignmentChange(member.id, e.target.checked)}
              className="sr-only"
            />
            {member.name}
          </label>
        ))}
      </div>
    </div>
  );
}
