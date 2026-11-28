import React from 'react';
import { FamilyMemberProfile } from '@mednivo/types';
import { Plus, UserCheck, Shield, Heart, Sparkles } from 'lucide-react';

interface FamilyCircleBarProps {
  profiles: FamilyMemberProfile[];
  activeProfileId: string;
  onSelectProfile: (profileId: string) => void;
  onAddMember: () => void;
}

export const FamilyCircleBar: React.FC<FamilyCircleBarProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onAddMember
}) => {
  const getColorClasses = (color: string, isSelected: boolean) => {
    switch (color) {
      case 'amber':
        return isSelected 
          ? 'bg-amber-500/20 border-amber-400 text-amber-200 ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.35)]'
          : 'bg-slate-900/80 border-amber-500/30 text-amber-300 hover:border-amber-400';
      case 'rose':
        return isSelected 
          ? 'bg-rose-500/20 border-rose-400 text-rose-200 ring-2 ring-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
          : 'bg-slate-900/80 border-rose-500/30 text-rose-300 hover:border-rose-400';
      case 'cyan':
        return isSelected 
          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 ring-2 ring-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)]'
          : 'bg-slate-900/80 border-cyan-500/30 text-cyan-300 hover:border-cyan-400';
      case 'purple':
        return isSelected 
          ? 'bg-purple-500/20 border-purple-400 text-purple-200 ring-2 ring-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.35)]'
          : 'bg-slate-900/80 border-purple-500/30 text-purple-300 hover:border-purple-400';
      case 'emerald':
      default:
        return isSelected 
          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.35)]'
          : 'bg-slate-900/80 border-emerald-500/30 text-emerald-300 hover:border-emerald-400';
    }
  };

  return (
    <div className="w-full bg-slate-900/70 backdrop-blur-md rounded-3xl p-4 border border-white/10 select-none">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center space-x-2">
          <Heart className="w-4 h-4 text-rose-400 fill-rose-400/20" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Family Care Circle
          </h3>
        </div>
        <span className="text-[11px] text-slate-400 font-medium">
          Tap avatar to switch care schedule
        </span>
      </div>

      {/* Avatar Circle Carousel */}
      <div className="flex items-center space-x-3 overflow-x-auto pb-1 scrollbar-none">
        {profiles.map(member => {
          const isSelected = activeProfileId === member.id;
          const colorClass = getColorClasses(member.avatarColor, isSelected);
          const age = 2026 - member.birthYear;

          return (
            <button
              key={member.id}
              onClick={() => onSelectProfile(member.id)}
              className={`flex-shrink-0 flex items-center space-x-3 p-2.5 pr-4 rounded-2xl border transition-all text-left group ${colorClass}`}
              style={{ minHeight: '56px' }} // 70yo accessibility: minimum 56px touch target
            >
              {/* Avatar Emoji Container */}
              <div className="relative w-11 h-11 rounded-xl bg-slate-950/60 flex items-center justify-center text-2xl flex-shrink-0 border border-white/10 shadow-inner group-hover:scale-105 transition-transform">
                <span>{member.avatarEmoji}</span>
                {member.caregiverManaged && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-950 border border-white/20 text-emerald-400 flex items-center justify-center text-[9px]">
                    🛡️
                  </span>
                )}
              </div>

              {/* Name & Senior Age */}
              <div className="space-y-0.5">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-white text-sm leading-tight">
                    {member.honorific || member.name.split(' ')[0]}
                  </span>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  )}
                </div>
                <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 font-medium">
                  <span>{age} yrs</span>
                  <span>*</span>
                  <span>{member.relationship}</span>
                </div>
              </div>
            </button>
          );
        })}

        {/* Add Family Member Button */}
        <button
          onClick={onAddMember}
          className="flex-shrink-0 flex items-center space-x-2 px-4 py-2.5 rounded-2xl border-2 border-dashed border-white/15 hover:border-emerald-400/50 hover:bg-slate-900/60 text-slate-400 hover:text-white transition-all text-xs font-semibold"
          style={{ minHeight: '56px' }}
        >
          <div className="w-7 h-7 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300">
            <Plus className="w-4 h-4" />
          </div>
          <span>Add Member</span>
        </button>
      </div>
    </div>
  );
};
