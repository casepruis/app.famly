import React from 'react';
import { Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FamilyMember {
  id: string;
  name: string;
  color: string;
  role?: string;
}

interface MemberFilterPillsProps {
  familyMembers: FamilyMember[];
  selectedMembers: string[];
  onMemberToggle: (memberId: string) => void;
  onClearAll?: () => void;
  title?: string;
  showAllOption?: boolean;
  multiSelect?: boolean;
}

export function MemberFilterPills({
  familyMembers,
  selectedMembers,
  onMemberToggle,
  onClearAll,
  title = 'Filter by Member',
  showAllOption = false,
  multiSelect = true,
}: MemberFilterPillsProps) {
  const realFamilyMembers = familyMembers.filter(m => m.role !== 'ai_assistant');
  const hasSelections = selectedMembers.length > 0;
  const allSelected = selectedMembers.length === realFamilyMembers.length;

  const handleToggleAll = () => {
    if (allSelected && onClearAll) {
      onClearAll();
    } else {
      // Select all members
      realFamilyMembers.forEach(member => {
        if (!selectedMembers.includes(member.id)) {
          onMemberToggle(member.id);
        }
      });
    }
  };

  return (
    <div className="bg-gray-50/70 rounded-lg border border-gray-200/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-600">{title}</span>
        </div>
        {hasSelections && onClearAll && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="h-6 px-2 text-xs text-gray-500 hover:text-gray-700"
          >
            <X className="w-3 h-3 mr-1" />
            Clear
          </Button>
        )}
      </div>
      
      <div className="flex flex-wrap gap-2">
        {showAllOption && (
          <button
            onClick={handleToggleAll}
            className={`
              px-3 py-1.5 rounded-full text-sm font-medium transition-all
              ${allSelected 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }
            `}
          >
            All Members
          </button>
        )}
        
        {realFamilyMembers.map(member => {
          const isSelected = selectedMembers.includes(member.id);
          
          return (
            <button
              key={member.id}
              onClick={() => onMemberToggle(member.id)}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all
                ${isSelected 
                  ? 'text-white shadow-sm' 
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }
              `}
              style={{
                backgroundColor: isSelected ? member.color : undefined,
                borderColor: isSelected ? member.color : undefined,
              }}
            >
              <div 
                className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white/30' : ''}`}
                style={{ 
                  backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.4)' : member.color 
                }}
              />
              {member.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
