/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'student' | 'employer' | 'admin';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  lineId: string;
  isBanned?: boolean;
  
  // Student specific properties
  studentId?: string;
  faculty?: string;
  major?: string;
  year?: number;
  skills?: string[];
  experience?: string;
  bankAccount?: {
    bankName: string;
    accountNumber: string;
    promptPay: string;
  };
  availability?: {
    [day: string]: string[]; // e.g. "Monday": ["morning", "afternoon", "evening"]
  };
  preferredLocations?: ('inside' | 'outside' | 'online')[];
  preferredJobTypes?: string[];
  wallet?: {
    balance: number;
    transactions: {
      id: string;
      jobId: string;
      jobTitle: string;
      employerName: string;
      amount: number;
      date: string;
      type: 'income' | 'withdrawal';
    }[];
  };

  // Employer specific properties
  companyName?: string;
  businessLicense?: string;
  isVerified?: boolean;
  rating?: number;
}

export interface Job {
  id: string;
  title: string;
  employerId: string;
  employerName: string;
  description: string;
  category: string; // 'service' | 'admin' | 'event' | 'tutor' | 'graphic' | 'other'
  tags: string[]; // required skills
  salary: number;
  salaryType: 'hourly' | 'daily';
  slotsRequired: number;
  slotsFilled: number;
  locationType: 'inside' | 'outside' | 'online';
  locationName: string;
  dates: string[]; // ISO string dates e.g. "2026-06-12"
  timeSlots: string[]; // any of 'morning' | 'afternoon' | 'evening'
  isApproved: boolean;
  status: 'recruiting' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
  isFlagged?: boolean;
  flagReason?: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerId: string;
  employerName: string;
  salary: number;
  salaryType: 'hourly' | 'daily';
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentLineId: string;
  studentSkills: string[];
  studentResumeUrl?: string; // or digital portfolio link
  status: 'pending' | 'interview' | 'accepted' | 'rejected';
  appliedAt: string;
  matchQuality: 'perfect' | 'overlapping'; // "เวลาตรงกัน" vs "เวลาคาบเกี่ยว"
  ratingGivenToStudent?: number;
  reviewGivenToStudent?: string;
  ratingGivenToEmployer?: number;
  reviewGivenToEmployer?: string;
}

export interface ChatMessage {
  id: string;
  applicationId: string;
  senderId: string;
  senderRole: Role;
  text: string;
  timestamp: string;
  type?: 'text' | 'image' | 'location';
  attachmentUrl?: string;
}
