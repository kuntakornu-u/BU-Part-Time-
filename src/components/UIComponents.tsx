/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Star, AlertCircle, X, Check, Bell, Info } from 'lucide-react';

// Geometric Balance Soft 3D & Elegant Colors
export const COLORS = {
  accent: 'bg-[#ff8a71] text-white shadow-[inset_2px_2px_5px_rgba(255,255,255,0.4)]', // Coral Accent
  primary: 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-700 shadow-[inset_2px_2px_5px_rgba(255,255,255,0.4)]', // Teal-Blue Gradient
  success: 'bg-gradient-to-br from-[#74ebd5] to-emerald-400 text-slate-800 border border-white/20', // Soft Green/Teal
  warning: 'bg-gradient-to-br from-[#ff8a71] to-amber-400 text-white border border-white/20', // Peach Warning
  danger: 'bg-gradient-to-br from-[#ff8a71] to-rose-450 text-white border border-white/20', // Coral/Rose
  indigo: 'bg-gradient-to-br from-[#e0c3fc] to-[#9faced] text-slate-700 border border-white/20', // Lavendar-Blue Gradient
  yellow: 'bg-[#fff9c4] text-slate-800 border border-yellow-200/50', // Yellow
  dark: 'bg-slate-700 text-white shadow-[inset_2px_2px_5px_rgba(255,255,255,0.2)]',
  light: 'bg-[#f0f4f8] text-slate-700 shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]',
};

// Neumorphic / Geometric Balance utilities
export const CARD_STYLE = "bg-[#f0f4f8] rounded-[24px] p-6 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40 hover:scale-[1.01] hover:shadow-[10px_10px_20px_#d1d9e6,-10px_-10px_20px_#ffffff] transition-all duration-200";
export const BUTTON_3D_STYLE = "rounded-[20px] px-5 py-2.5 font-bold shadow-[4px_4px_10px_#d1d9e6,-4px_-4px_10px_#ffffff] hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-pointer select-none text-center border border-white/20";
export const INPUT_3D_STYLE = "bg-[#f0f4f8] rounded-[16px] px-4 py-3 font-medium outline-none shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] focus:ring-2 focus:ring-[#74ebd5]/50 transition-all text-[#4a5568]";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  colorKey?: keyof typeof COLORS;
  children: React.ReactNode;
}

export const Button3D: React.FC<ButtonProps> = ({ colorKey = 'primary', children, className = '', ...props }) => {
  return (
    <button
      className={`${BUTTON_3D_STYLE} ${COLORS[colorKey]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// Custom Badge Element
export const Badge3D: React.FC<{ colorKey?: keyof typeof COLORS; children: React.ReactNode; className?: string }> = ({
  colorKey = 'accent',
  children,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-black tracking-wide border-2 border-slate-900 rounded-full ${COLORS[colorKey]} ${className}`}>
      {children}
    </span>
  );
};

// Star Rating display
export const StarRating: React.FC<{ rating: number; onRatingChange?: (r: number) => void; max?: number }> = ({
  rating,
  onRatingChange,
  max = 5,
}) => {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: max }).map((_, idx) => {
        const starVal = idx + 1;
        const active = hoverRating !== null ? starVal <= hoverRating : starVal <= rating;
        return (
          <button
            key={idx}
            type="button"
            className="focus:outline-none transition-transform active:scale-125"
            onClick={() => onRatingChange && onRatingChange(starVal)}
            onMouseEnter={() => onRatingChange && setHoverRating(starVal)}
            onMouseLeave={() => onRatingChange && setHoverRating(null)}
            disabled={!onRatingChange}
          >
            <Star
              className={`w-6 h-6 transition-all ${
                active
                  ? 'fill-yellow-400 stroke-slate-900 stroke-2 drop-shadow-[1px_1px_0px_rgba(0,0,0,0.15)]'
                  : 'fill-slate-100 stroke-slate-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

// Toast notification container
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'danger';
  time: string;
}

export const ToastNotification: React.FC<{
  notification: Notification;
  onClose: (id: string) => void;
}> = ({ notification, onClose }) => {
  const getColor = () => {
    switch (notification.type) {
      case 'success':
        return COLORS.success;
      case 'warning':
        return COLORS.warning;
      case 'danger':
        return COLORS.danger;
      default:
        return COLORS.primary;
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(notification.id);
    }, 6000);
    return () => clearTimeout(timer);
  }, [notification.id, onClose]);

  return (
    <div className={`p-4 rounded-[20px] ${getColor()} shadow-[4px_4px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] max-w-sm flex items-start gap-3 relative border border-white/20 animate-fade-in`}>
      <div className="bg-[#f0f4f8] p-1.5 rounded-xl border border-white/40 self-center shadow-[inset_1px_1px_3px_#d1d9e6]">
        <Bell className="w-5 h-5 text-[#4a5568]" />
      </div>
      <div className="flex-1">
        <div className="font-extrabold text-sm text-[#4a5568]">{notification.title}</div>
        <div className="text-xs text-slate-600 mt-1 font-medium">{notification.message}</div>
        <div className="text-[10px] text-slate-400 mt-1">{notification.time}</div>
      </div>
      <button
        onClick={() => onClose(notification.id)}
        className="text-slate-500 hover:bg-white/50 p-1.5 rounded-full border border-transparent hover:border-slate-300 transition-all cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

// Interactive weekly board (Monday to Sunday)
export const InteractiveTimetable: React.FC<{
  availability: { [day: string]: string[] };
  onChange: (availability: { [day: string]: string[] }) => void;
  disabled?: boolean;
}> = ({ availability, onChange, disabled = false }) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayNamesTH: { [key: string]: string } = {
    'Monday': 'จันทร์ 🟡',
    'Tuesday': 'อังคาร 💖',
    'Wednesday': 'พุธ 🟢',
    'Thursday': 'พฤหัส 🟠',
    'Friday': 'ศุกร์ 🔵',
    'Saturday': 'เสาร์ 💜',
    'Sunday': 'อาทิตย์ 🔴',
  };
  const slots = [
    { id: 'morning', name: 'เช้า (08.00 - 12.00)' },
    { id: 'afternoon', name: 'บ่าย (12.00 - 17.00)' },
    { id: 'evening', name: 'เย็น (17.00 - 21.00)' },
  ];

  const handleCellClick = (day: string, slot: string) => {
    if (disabled) return;
    const currentSlotsForDay = availability[day] || [];
    let updatedSlots: string[];
    if (currentSlotsForDay.includes(slot)) {
      updatedSlots = currentSlotsForDay.filter((s) => s !== slot);
    } else {
      updatedSlots = [...currentSlotsForDay, slot];
    }
    const updatedWithDay = {
      ...availability,
      [day]: updatedSlots,
    };
    onChange(updatedWithDay);
  };

  return (
    <div className="overflow-x-auto rounded-[24px] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/50 bg-[#f0f4f8]">
      <table className="w-full text-left border-collapse bg-transparent">
        <thead>
          <tr className="bg-gradient-to-r from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold text-sm shadow-[2px_2px_5px_#d1d9e6]">
            <th className="p-3.5 w-1/4">วันเรียนว่าง / คาบเรียน</th>
            {slots.map((slot) => (
              <th key={slot.id} className="p-3.5 text-center text-xs md:text-sm">
                <div>{slot.name.split(' ')[0]}</div>
                <div className="text-[10px] font-medium text-slate-600">{slot.name.split(' ')[1]}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const rowSlots = availability[day] || [];
            return (
              <tr key={day} className="border-b border-slate-200/50 last:border-0 hover:bg-white/20 transition-all">
                <td className="p-3.5 font-bold text-slate-700">
                  {dayNamesTH[day]}
                </td>
                {slots.map((slot) => {
                  const isActive = rowSlots.includes(slot.id);
                  return (
                    <td key={slot.id} className="p-2 text-center">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleCellClick(day, slot.id)}
                        className={`w-full py-2.5 px-2 rounded-xl text-xs font-bold transition-all ${
                          disabled ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:scale-[1.03]'
                        } ${
                          isActive
                            ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 shadow-[2px_2px_6px_#d1d9e6,-1px_-1px_4px_#ffffff] border border-white/20'
                            : 'bg-[#f0f4f8] hover:bg-white/40 text-slate-400 border border-slate-300 shadow-[inset_2px_2px_4px_#d1d9e6]'
                        }`}
                      >
                        {isActive ? (
                          <span className="flex items-center justify-center gap-1 font-extrabold">
                            <Check className="w-4 h-4 stroke-[3px]" /> ว่าง
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
