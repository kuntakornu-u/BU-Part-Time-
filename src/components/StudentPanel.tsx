/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  User as UserIcon, BookOpen, Calendar, Search, MapPin, DollarSign, Bookmark, 
  MessageSquare, Star, Award, Wallet, Download, Clock, AlertTriangle, Send, 
  MapPinHouse, Laptop, Briefcase, FileText, Plus, Trash2, CheckCircle2, ChevronRight, Ban, X
} from 'lucide-react';
import { User, Job, JobApplication, ChatMessage } from '../types';
import { Button3D, Badge3D, CARD_STYLE, INPUT_3D_STYLE, InteractiveTimetable, StarRating, COLORS } from './UIComponents';

interface StudentPanelProps {
  student: User;
  onUpdateStudent: (updated: User) => void;
  jobs: Job[];
  applications: JobApplication[];
  onApply: (jobId: string, matchQuality: 'perfect' | 'overlapping') => void;
  onCancelApplication: (appId: string) => void;
  chatMessages: ChatMessage[];
  onSendMessage: (appId: string, text: string, type?: 'text' | 'image' | 'location', attachmentUrl?: string) => void;
  onRateEmployer: (appId: string, rating: number, comment: string) => void;
  isExamWeek: boolean;
  setIsExamWeek: (val: boolean) => void;
}

export const StudentPanel: React.FC<StudentPanelProps> = ({
  student,
  onUpdateStudent,
  jobs,
  applications,
  onApply,
  onCancelApplication,
  chatMessages,
  onSendMessage,
  onRateEmployer,
  isExamWeek,
  setIsExamWeek
}) => {
  const [activeTab, setActiveTab] = useState<'find_jobs' | 'my_orders' | 'profile' | 'portfolio'>('find_jobs');
  
  // Job search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [onlyMatchTime, setOnlyMatchTime] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem(`bookmarks_${student.id}`);
    return saved ? JSON.parse(saved) : [];
  });

  // Profile forms
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profName, setProfName] = useState(student.name || '');
  const [profPhone, setProfPhone] = useState(student.phone || '');
  const [profLine, setProfLine] = useState(student.lineId || '');
  const [profFaculty, setProfFaculty] = useState(student.faculty || '');
  const [profMajor, setProfMajor] = useState(student.major || '');
  const [profYear, setProfYear] = useState<number>(student.year || 1);
  const [profExperience, setProfExperience] = useState(student.experience || '');
  const [newSkill, setNewSkill] = useState('');
  const [skillsList, setSkillsList] = useState<string[]>(student.skills || []);
  const [bankName, setBankName] = useState(student.bankAccount?.bankName || 'กสิกรไทย');
  const [bankNo, setBankNo] = useState(student.bankAccount?.accountNumber || '');
  const [promptPay, setPromptPay] = useState(student.bankAccount?.promptPay || '');

  // Live Chat state
  const [activeChatAppId, setActiveChatAppId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');

  // Active review state
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [reviewTxt, setReviewTxt] = useState('');

  // Bookmark toggle
  const handleToggleBookmark = (jobId: string) => {
    let nextList: string[];
    if (bookmarkedIds.includes(jobId)) {
      nextList = bookmarkedIds.filter(id => id !== jobId);
    } else {
      nextList = [...bookmarkedIds, jobId];
    }
    setBookmarkedIds(nextList);
    localStorage.setItem(`bookmarks_${student.id}`, JSON.stringify(nextList));
  };

  // Profile save
  const handleSaveProfile = () => {
    const updated: User = {
      ...student,
      name: profName,
      phone: profPhone,
      lineId: profLine,
      faculty: profFaculty,
      major: profMajor,
      year: Number(profYear),
      skills: skillsList,
      experience: profExperience,
      bankAccount: {
        bankName,
        accountNumber: bankNo,
        promptPay
      }
    };
    onUpdateStudent(updated);
    setIsEditingProfile(false);
  };

  const addSkillTag = () => {
    if (newSkill.trim() && !skillsList.includes(newSkill.trim())) {
      setSkillsList([...skillsList, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const removeSkillTag = (tag: string) => {
    setSkillsList(skillsList.filter(s => s !== tag));
  };

  // Helper: check working hours safety count (Mocking 4 hours per slot day)
  const currentWorkingHoursThisWeek = useMemo(() => {
    const acceptedApps = applications.filter(a => a.studentId === student.id && a.status === 'accepted');
    let totalSlots = 0;
    acceptedApps.forEach(app => {
      const associatedJob = jobs.find(j => j.id === app.jobId);
      if (associatedJob) {
        // compute slots count: days * timeslots
        totalSlots += associatedJob.dates.length * associatedJob.timeSlots.length;
      }
    });
    return totalSlots * 4; // 4 hours per slot
  }, [applications, student.id, jobs]);

  // Matching check helper for single job
  const checkJobMatchQuality = (job: Job): 'perfect' | 'overlapping' | 'none' => {
    const stdAvail = student.availability || {};
    let matchedDays = 0;
    let requiredDays = job.dates.length;

    job.dates.forEach(day => {
      // check if student is free in any of the job's requested timeslots on this day
      const stdSlotsForDay = stdAvail[day] || [];
      const hasOverlap = job.timeSlots.some(slot => stdSlotsForDay.includes(slot));
      if (hasOverlap) {
        matchedDays++;
      }
    });

    if (matchedDays === requiredDays) {
      return 'perfect';
    } else if (matchedDays > 0) {
      return 'overlapping';
    }
    return 'none';
  };

  // Filtered Jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // 1. Only approved jobs
      if (!job.isApproved && job.employerId !== 'employer_3') return false; // hide unapproved from normal feeds, except admin list
      if (!job.isApproved) return false;

      // 2. Search text
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesText = job.title.toLowerCase().includes(query) || 
                            job.description.toLowerCase().includes(query) ||
                            job.employerName.toLowerCase().includes(query) ||
                            job.tags.some(t => t.toLowerCase().includes(query));
        if (!matchesText) return false;
      }

      // 3. Category
      if (selectedCategory !== 'all' && job.category !== selectedCategory) return false;

      // 4. Location Type
      if (selectedLocation !== 'all' && job.locationType !== selectedLocation) return false;

      // 5. Min pay
      if (minSalary > 0 && job.salary < minSalary) return false;

      // 6. Time compatibility checkbox
      if (onlyMatchTime) {
        const match = checkJobMatchQuality(job);
        if (match === 'none') return false;
      }

      return true;
    });
  }, [jobs, searchQuery, selectedCategory, selectedLocation, minSalary, onlyMatchTime, student.availability]);

  // Active Chats for Student
  const activeChatRooms = useMemo(() => {
    return applications.filter(app => 
      app.studentId === student.id && (app.status === 'accepted' || app.status === 'interview')
    );
  }, [applications, student.id]);

  const activeAppForChat = useMemo(() => {
    return applications.find(a => a.id === activeChatAppId);
  }, [applications, activeChatAppId]);

  const messagesForActiveChat = useMemo(() => {
    if (!activeChatAppId) return [];
    return chatMessages.filter(m => m.applicationId === activeChatAppId);
  }, [chatMessages, activeChatAppId]);

  // Chat message submission
  const handleSendTxt = () => {
    if (!chatInput.trim() || !activeChatAppId) return;
    onSendMessage(activeChatAppId, chatInput.trim(), 'text');
    setChatInput('');

    // Trigger mock response from employer after 2 seconds
    const currentApp = applications.find(a => a.id === activeChatAppId);
    setTimeout(() => {
      onSendMessage(
        activeChatAppId,
        `ขอบคุณที่พิมพ์บอกพี่ค่ะ เดี๋ยวร้านค้าของเราจะรีบโทรหาหรือตรวจสอบคิวงานนะคะ แล้วเจอกันค่ะ 😊`,
        'text'
      );
    }, 2500);
  };

  const handleSendLocation = () => {
    if (!activeChatAppId) return;
    onSendMessage(activeChatAppId, 'ปักหมุดพิกัด: ประตูเชียงราก/คณะ ICT', 'location', 'https://maps.google.com/?q=BU_Main_Library');
  };

  const handleSendImage = () => {
    if (!activeChatAppId) return;
    onSendMessage(activeChatAppId, 'ส่งภาพใบรับรองตรวจสุขภาพ/ผลการเรียน', 'image', 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=400');
  };

  // Review submission
  const handleSaveReview = () => {
    if (!reviewingAppId) return;
    onRateEmployer(reviewingAppId, stars, reviewTxt);
    setReviewingAppId(null);
    setReviewTxt('');
  };

  return (
    <div className="space-y-6">
      
      {/* ⚠️ Simulated Banner for Exam Periods & Hour caps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Weekly Overwork Card indicator */}
        <div className={`border-4 border-slate-900 rounded-2xl p-4 flex items-center justify-between shadow-[4px_4px_0px_0px_#0f172a] ${currentWorkingHoursThisWeek > 20 ? 'bg-amber-100' : 'bg-green-100'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 border-2 border-slate-900 bg-white rounded-lg">
              <Clock className="w-6 h-6 text-slate-800" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900">ชั่วโมงสะสมสัปดาห์นี้</div>
              <div className="text-xs text-slate-700">ตามกฎระเบียบศึกษาไม่ควรเกิน 20 ชม./สัปดาห์</div>
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-slate-900">{currentWorkingHoursThisWeek}</span>
            <span className="text-xs font-bold text-slate-600"> / 20 ชม.</span>
            {currentWorkingHoursThisWeek > 20 && (
              <div className="text-[10px] font-black text-rose-500 flex items-center gap-0.5 mt-1 animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 inline" /> เกินเวลาว่างเรียน!
              </div>
            )}
          </div>
        </div>

        {/* Exam Period Controller and Alarm */}
        <div className={`border-4 border-slate-900 rounded-2xl p-4 flex items-center justify-between shadow-[4px_4px_0px_0px_#0f172a] ${isExamWeek ? 'bg-rose-100' : 'bg-emerald-50'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 border-2 border-slate-900 bg-white rounded-lg">
              <BookOpen className="w-6 h-6 text-slate-800" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900">โหมดช่วงสัปดาห์สอบมิดเทอม/ไฟนอล</div>
              <div className="text-xs text-slate-700">ระงับการรับงานเพื่อให้นักศึกษามุ่งอ่านหนังสือ</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-slate-800">{isExamWeek ? 'เปิดล็อคสอบ 🔒' : 'ปิดอยู่ 🟢'}</span>
            <button
              onClick={() => setIsExamWeek(!isExamWeek)}
              className={`p-1.5 border-2 border-slate-900 rounded-xl font-bold text-xs shadow-[1.5px_1.5px_0px_0px_#0f172a] active:translate-y-[1px] select-none cursor-pointer ${isExamWeek ? 'bg-rose-400 text-white' : 'bg-white text-slate-950'}`}
            >
              สลับสถานะ
            </button>
          </div>
        </div>
      </div>

      {isExamWeek && (
        <div className="border-4 border-rose-900 bg-rose-50 p-5 rounded-2xl flex items-start gap-4 shadow-[4px_4px_0px_0px_#e11d48]">
          <span className="text-3xl">🛑</span>
          <div className="space-y-1">
            <h4 className="font-black text-rose-900">ประกาศระงับการสมัครงานชั่วคราวกลางสัปดาห์สอบมหาวิทยาลัย</h4>
            <p className="text-xs text-rose-800">
              เพื่อรักษาระดับผลการสอบของนักศึกษา แพลตฟอร์ม Part-Time Job Hub ได้ร่วมมือกับฝ่ายทะเบียนเพื่อปิดระบบสมัครงานชั่วคราว คุณยังคงสามารถดูโพสต์งาน บันทึกงาน และติดต่อรับแชทตกลงเดิมได้เท่านั้น แต่ปุ่มส่งใบสมัครสอบใหม่จะถูกป้องกันไม่ให้กด
            </p>
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => setActiveTab('find_jobs')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'find_jobs' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          🔍 ค้นหางานพาร์ทไทม์
        </button>
        <button
          onClick={() => setActiveTab('my_orders')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 relative transition-all cursor-pointer ${activeTab === 'my_orders' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          📂 ติดตามสถานะงานที่รับ
          {applications.filter(a => a.studentId === student.id && a.status === 'pending').length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold shadow-sm">
              {applications.filter(a => a.studentId === student.id && a.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'profile' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          🗓️ โปรไฟล์และตารางเวลาว่าง
        </button>
        <button
          onClick={() => setActiveTab('portfolio')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'portfolio' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/44'}`}
        >
          🎓 แฟ้มงานและใบประวัติ (Portfolio)
        </button>
      </div>

      {/* TAB CONNECTOR CONTENT */}

      {/* TAB 1: Search & Feed */}
      {activeTab === 'find_jobs' && (
        <div className="space-y-6">
          {/* Filters card */}
          <div className="bg-[#f0f4f8] rounded-[24px] p-5 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40">
            <h3 className="font-black text-slate-900 text-base mb-4 flex items-center gap-2">
              <span>⚙️ ตัวกรองขั้นสูงตามไลฟ์สไตล์นักศึกษา</span>
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search text */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black text-slate-800">คำค้นหาหลัก / แท็ก</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-3.5 text-slate-400">
                    <Search className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    placeholder="เช่น ชงกาแฟ, ตลาดคีย์ข้อมูล..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`${INPUT_3D_STYLE} text-sm pl-11 py-2 w-full`}
                  />
                </div>
              </div>

              {/* Categorization */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black text-slate-800">ประเภทลักษณะงาน</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className={`${INPUT_3D_STYLE} text-sm py-2`}
                >
                  <option value="all">ทั้งหมด ทุกประเภทงาน</option>
                  <option value="บริการ/ร้านอาหาร">🍟 งานบริการ/ร้านอาหาร</option>
                  <option value="ธุรการ/คีย์ข้อมูล">📁 งานธุรการ/คีย์ข้อมูล</option>
                  <option value="งานติวเตอร์">📚 งานสอนพิเศษ/ติวเตอร์</option>
                  <option value="งานกราฟิก/ตัดต่อ">🎨 งานกราฟิก/ตัดต่อสื่อ</option>
                  <option value="ไอที">💻 งานไอที/ดูแลระบบ</option>
                </select>
              </div>

              {/* Location */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black text-slate-800">ทำเลพื้นที่บริการ</label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className={`${INPUT_3D_STYLE} text-sm py-2`}
                >
                  <option value="all">ทุกพื้นที่ทำงาน</option>
                  <option value="inside">🏫 ภายในรั้ว ม. (เดินไปทำได้)</option>
                  <option value="outside">🛵 บริเวณรอบ ม. (ไม่เกิน 5 กม.)</option>
                  <option value="online">💻 ทำงานออนไลน์จากหอ (WFH)</option>
                </select>
              </div>

              {/* Minimum salary slider */}
              <div className="flex flex-col gap-1.5 justify-center">
                <div className="flex justify-between text-xs font-black text-slate-800">
                  <span>เรตค่าจ้างขั้นต่ำ</span>
                  <span className="text-indigo-600 font-extrabold">{minSalary > 0 ? `${minSalary} บาทขึ้นไป` : 'ไม่จำกัด'}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="20"
                  value={minSalary}
                  onChange={(e) => setMinSalary(Number(e.target.value))}
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>
            </div>

            {/* Smart Matching Toggle */}
            <div className="mt-4 pt-4 border-t-2 border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyMatchTime}
                  onChange={(e) => setOnlyMatchTime(e.target.checked)}
                  className="w-5 h-5 rounded-md text-slate-900 focus:ring-0 border-2 border-slate-900 accent-slate-900 cursor-pointer"
                />
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  🛡️ ปรับตัวกรองอัจฉริยะ: คัดเฉพาะ "งานตรงกับวัน-เวลาที่หนูว่างเรียน" เท่านั้น
                </span>
              </label>

              <div className="text-slate-500 text-[11px] font-black">
                ผลลัพธ์การค้นพบ: <span className="text-slate-900 font-extrabold">{filteredJobs.length} งานแนะเเนว</span>
              </div>
            </div>
          </div>

          {/* Job Feed Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredJobs.length === 0 ? (
              <div className="col-span-full border-4 border-dashed border-slate-300 rounded-3xl p-12 text-center bg-slate-50">
                <p className="text-slate-500 font-bold mb-2">😭 ยังไม่พบงานพาร์ทไทม์ที่สอดคล้องกับคีย์เวิร์ดหรือเวลาว่างของคุณในขณะนี้</p>
                <div className="text-xs text-slate-400">วิธีแก้: ลองปิดตัวกรองเวลาว่าง หรือค้นหาหมวดหมู่อื่นดูสิคะ!</div>
              </div>
            ) : (
              filteredJobs.map((job) => {
                const matchQuality = checkJobMatchQuality(job);
                const isBookmarked = bookmarkedIds.includes(job.id);
                const hasApplied = applications.some(a => a.studentId === student.id && a.jobId === job.id);
                const appliedObj = applications.find(a => a.studentId === student.id && a.jobId === job.id);

                return (
                  <div key={job.id} className={CARD_STYLE}>
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge3D colorKey={
                            job.category === 'บริการ/ร้านอาหาร' ? 'warning' :
                            job.category === 'ธุรการ/คีย์ข้อมูล' ? 'primary' :
                            job.category === 'งานติวเตอร์' ? 'indigo' : 'success'
                          }>
                            {job.category}
                          </Badge3D>

                          {/* Quick indicators of location */}
                          <Badge3D colorKey={job.locationType === 'online' ? 'success' : 'light'}>
                            {job.locationType === 'inside' ? '🏫 ในมหาวิทยาลัย' : 
                             job.locationType === 'outside' ? '🛵 นอกสถาบัน' : '💻 ทำงานออนไลน์'}
                          </Badge3D>
                        </div>
                        <h4 className="font-extrabold text-lg text-slate-900 leading-tight pt-1.5">{job.title}</h4>
                        <p className="text-xs font-bold text-indigo-600 block">{job.employerName}</p>
                      </div>

                      {/* Bookmark button */}
                      <button
                        onClick={() => handleToggleBookmark(job.id)}
                        className="p-2 border-2 border-slate-900 rounded-xl bg-white shadow-[2px_2px_0px_0px_#0f172a] hover:bg-slate-50 active:translate-y-[1px] cursor-pointer"
                      >
                        <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-yellow-400 stroke-yellow-500' : 'text-slate-600'}`} />
                      </button>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-600 font-medium line-clamp-3 mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      {job.description}
                    </p>

                    {/* Skill Tags needed */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {job.tags.map((tg, idx) => (
                        <span key={idx} className="bg-slate-100 border border-slate-300 text-slate-700 text-[10px] px-2 py-0.5 rounded-md font-bold">
                          #{tg}
                        </span>
                      ))}
                    </div>

                    {/* Timing details */}
                    <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t-2 border-slate-100 text-xs">
                      <div className="space-y-1 font-bold text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-slate-500" />
                          <span>วันที่ว่างเรียนที่ต้องการ:</span>
                        </div>
                        <span className="text-slate-900 font-extrabold text-xs block pl-5.5">
                          {job.dates.join(', ')} ({job.timeSlots.map(s => s === 'morning' ? 'เช้า' : s === 'afternoon' ? 'บ่าย' : 'เย็น').join('/')})
                        </span>
                      </div>

                      <div className="space-y-1 font-bold text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-slate-500" />
                          <span>สถานที่:</span>
                        </div>
                        <span className="text-slate-900 font-extrabold text-xs block pl-5.5 truncate">
                          {job.locationName}
                        </span>
                      </div>
                    </div>

                    {/* Footer block: Match results, Salary rate and Action button */}
                    <div className="mt-5 pt-4 border-t-4 border-slate-900 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider">อัตราค่าเหนื่อย</div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-xl font-black text-slate-900 font-mono">฿{job.salary}</span>
                          <span className="text-xs font-bold text-slate-600">/{job.salaryType === 'hourly' ? 'ชั่วโมง' : 'วัน'}</span>
                        </div>
                      </div>

                      {/* Matching Analysis Ribbon */}
                      <div className="text-right">
                        {matchQuality === 'perfect' && (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black border-2 border-emerald-800 rounded-full py-1 px-3">
                            🎯 เวลาว่างคุณตรงกันเป๊ะ!
                          </span>
                        )}
                        {matchQuality === 'overlapping' && (
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-black border-2 border-amber-800 rounded-full py-1 px-3">
                            ⚠️ ตารางเรียนคาบเกี่ยว ทำบางวันได้
                          </span>
                        )}
                        {matchQuality === 'none' && (
                          <span className="bg-rose-100 text-rose-800 text-[10px] font-black border-2 border-rose-800 rounded-full py-1 px-3">
                            ❌ ตารางชน คาบเรียนทับกันทิ้ง
                          </span>
                        )}
                      </div>

                      {/* Application Buttons */}
                      <div>
                        {hasApplied ? (
                          <div className="text-right">
                            <span className="text-xs font-black block text-indigo-700 mb-1">
                              {appliedObj?.status === 'pending' ? '⏳ ส่งใบสมัครแล้ว' :
                               appliedObj?.status === 'interview' ? '💬 นัดสัมภาษณ์แชท' :
                               appliedObj?.status === 'accepted' ? '✅ ตกลงรับงานแล้ว' : '❌ ไม่สำเร็จ'}
                            </span>
                            <button
                              onClick={() => appliedObj && onCancelApplication(appliedObj.id)}
                              className="text-[10px] text-red-500 underline hover:text-red-700"
                            >
                              ยกเลิกสมัคร
                            </button>
                          </div>
                        ) : (
                          <Button3D
                            disabled={isExamWeek || matchQuality === 'none'}
                            onClick={() => onApply(job.id, matchQuality === 'perfect' ? 'perfect' : 'overlapping')}
                            colorKey={matchQuality === 'perfect' ? 'success' : 'warning'}
                            className={`text-xs py-1.5 px-3.5 ${isExamWeek || matchQuality === 'none' ? 'opacity-40 cursor-not-allowed' : ''}`}
                          >
                            {isExamWeek ? 'สอบระงับ' : matchQuality === 'none' ? 'ตารางไม่ว่าง' : 'สมัครงานนี้ 🚀'}
                          </Button3D>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Tracking / My Applications */}
      {activeTab === 'my_orders' && (
        <div className="space-y-6">
          <div className="bg-[#f0f4f8] rounded-[24px] p-6 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40">
            <h3 className="font-extrabold text-slate-800 text-lg mb-2">ตารางประวัติงานพาร์ทไทม์ที่ยื่นสมัคร</h3>
            <p className="text-xs text-slate-500 font-medium">ติดตามสถานะความคืบหน้าของใบสมัครของคุณ และเปิดหน้าแชทกับผู้ว่าจ้างที่เลือกคุณทันที</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* List of applications */}
            <div className="lg:col-span-2 space-y-4">
              {applications.filter(a => a.studentId === student.id).length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-slate-300/80 p-12 text-center bg-[#f0f4f8] shadow-[inset_2.5px_2.5px_6px_#d1d9e6,inset_-2.5px_-2.5px_6px_#ffffff]">
                  <p className="font-bold text-slate-500 mb-2">ยังไม่มีการสมัครงานใดๆ ในขณะนี้</p>
                  <Button3D onClick={() => setActiveTab('find_jobs')} className="text-xs">
                    ไปสำรวจงานกันเลย!
                  </Button3D>
                </div>
              ) : (
                applications.filter(a => a.studentId === student.id).map((app) => {
                  const associatedJob = jobs.find(j => j.id === app.jobId);
                  
                  return (
                    <div key={app.id} className="bg-[#f0f4f8] rounded-[20px] p-4 shadow-[5px_5px_12px_#d1d9e6,-4px_-4px_12px_#ffffff] border border-white/40 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h4 className="font-black text-sm text-slate-900">{app.jobTitle}</h4>
                          <span className="text-xs text-indigo-700 font-bold block">{app.employerName}</span>
                          <span className="text-[10px] text-slate-400">สมัครเมื่อ: {new Date(app.appliedAt).toLocaleString('th-TH')}</span>
                        </div>

                        {/* Status Label mapping */}
                        <div>
                          {app.status === 'pending' && (
                            <Badge3D colorKey="primary">⏳ รอพนักงานตรวจสอบ</Badge3D>
                          )}
                          {app.status === 'interview' && (
                            <Badge3D colorKey="indigo">💬 นัดสัมภาษณ์แชทในแอป</Badge3D>
                          )}
                          {app.status === 'accepted' && (
                            <Badge3D colorKey="success">✅ รับเข้าปฏิบัติงาน</Badge3D>
                          )}
                          {app.status === 'rejected' && (
                            <Badge3D colorKey="danger">❌ ไม่ผ่านการคัดเลือก</Badge3D>
                          )}
                        </div>
                      </div>

                      {/* Work summary */}
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 grid grid-cols-2 gap-2">
                        <div>
                          <strong>ค่าจ้างตกลง: </strong>฿{app.salary}/{app.salaryType === 'hourly' ? 'ชม.' : 'วัน'}
                        </div>
                        <div>
                          <strong>คุณภาพเวลาจับคู่: </strong>
                          {app.matchQuality === 'perfect' ? '🎯 ตรงเป๊ะ 100%' : '⚠️ เหลื่อมล้ำ/คาบเกี่ยว'}
                        </div>
                        {associatedJob && (
                          <div className="col-span-2">
                            <strong>นัดหมาย: </strong> {associatedJob.dates.join(', ')} ช่วง {associatedJob.timeSlots.join('/')} ที่ {associatedJob.locationName}
                          </div>
                        )}
                      </div>

                      {/* Interaction Actions */}
                      <div className="flex justify-between items-center gap-2">
                        {(app.status === 'interview' || app.status === 'accepted') ? (
                          <Button3D
                            onClick={() => setActiveChatAppId(app.id)}
                            colorKey="indigo"
                            className="text-xs py-1 px-3 flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-4 h-4" /> แชทคุยกับร้านค้า ({app.employerName.split(' ')[0]})
                          </Button3D>
                        ) : (
                          <div className="text-xs text-slate-400">คุยแชทจะเปิดออนเมื่อผู้ว่าจ้างเรียกคุย</div>
                        )}

                        {/* If job is finished and completed, allow rating! */}
                        {associatedJob?.status === 'completed' && app.status === 'accepted' && (
                          <div>
                            {!app.ratingGivenToEmployer ? (
                              <Button3D
                                onClick={() => {
                                  setReviewingAppId(app.id);
                                  setStars(5);
                                }}
                                colorKey="warning"
                                className="text-xs py-1 px-3"
                              >
                                ⭐ รีวิวและให้คะแนนร้านผู้ว่าจ้าง
                              </Button3D>
                            ) : (
                              <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" /> ให้ {app.ratingGivenToEmployer} ดาวแล้ว
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* In-App Chat Side Room */}
            <div className="bg-[#f0f4f8] rounded-[24px] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40 flex flex-col h-[500px] overflow-hidden">
              {/* Chat head */}
              <div className="bg-gradient-to-r from-[#74ebd5] to-[#9faced] p-4 text-[#4a5568] flex justify-between items-center shadow-md">
                <div>
                  <h4 className="font-bold text-sm flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#ff8a71]" /> 
                    {activeAppForChat ? `แชท: พี่ที่ร้าน ${activeAppForChat.employerName.split(' ')[0]}` : 'ห้องส่งข้อความแชทด่วน'}
                  </h4>
                  <p className="text-[10px] text-slate-600 font-bold">
                    {activeAppForChat ? `งาน: ${activeAppForChat.jobTitle}` : 'เลือกการสมัครที่มีแชทตอบรับเพื่อคุยงาน'}
                  </p>
                </div>
                {activeChatAppId && (
                  <button onClick={() => setActiveChatAppId(null)} className="text-[#4a5568] hover:text-slate-900 p-1 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Chat body */}
              <div className="flex-1 p-3 overflow-y-auto space-y-3.5">
                {!activeChatAppId ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                    <MessageSquare className="w-10 h-10 mb-2 opacity-40 text-slate-900" />
                    <p className="text-xs font-bold">ยังไม่ได้รับคัดเลือกหรือยังไม่ได้เลือกเปิดห้องสนทนา</p>
                    <p className="text-[10px] text-slate-400 mt-1">หลังจากผู้ประกอบการตรวจเวลา และกดยินยอมหรือเรียกคุย ข้อมูลระบบจะเปิดใช้งานหอสื่อสารส่วนนี้ทันทีค่ะ</p>
                  </div>
                ) : messagesForActiveChat.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 p-4">เริ่มคุยกันเลยสิคะ! พิมพ์ข้อความสอบถามการแต่งกาย พิกัด หรือระเบียบการทดลองงาน</div>
                ) : (
                  messagesForActiveChat.map((m) => {
                    const isMe = m.senderId === student.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div className="text-[9px] font-bold text-slate-400 mb-0.5">
                          {isMe ? 'คุณ (นักศึกษา)' : 'ผู้ว่าจ้าง / ร้านค้า'}
                        </div>
                        <div className={`max-w-[85%] rounded-2xl p-2.5 text-xs font-medium border-2 border-slate-900 ${
                          isMe ? 'bg-[#FFDEE9] rounded-tr-none' : 'bg-white rounded-tl-none'
                        } shadow-[2px_2px_0px_0px_#0f172a]`}>
                          {m.type === 'location' ? (
                            <div className="space-y-1.5">
                              <span className="flex items-center gap-1.5 text-blue-600 font-extrabold underline">
                                <MapPin className="w-4 h-4 fill-blue-100" /> นัดพิกัดแผนที่:
                              </span>
                              <p className="font-mono text-[10px] text-slate-800 bg-white p-1 border border-slate-300 rounded leading-tight">
                                {m.attachmentUrl}
                              </p>
                            </div>
                          ) : m.type === 'image' ? (
                            <div className="space-y-1.5">
                              <img src={m.attachmentUrl} alt="chat-pic" className="rounded-lg max-w-full border-2 border-slate-900" />
                              <p className="text-[10px] text-slate-600 italic">{m.text}</p>
                            </div>
                          ) : (
                            <p className="whitespace-pre-wrap">{m.text}</p>
                          )}
                        </div>
                        <span className="text-[8px] text-slate-400 mt-0.5">{new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Chat foot */}
              {activeChatAppId && (
                <div className="p-2.5 bg-white border-t-4 border-slate-900 flex flex-col gap-2 rounded-b-2xl">
                  {/* Quick attachments */}
                  <div className="flex gap-1">
                    <button
                      onClick={handleSendLocation}
                      className="text-[9px] font-black border-2 border-slate-900 bg-[#C2E9FB] rounded-lg px-2 py-0.5 shadow-[1px_1px_0px_0px_#000] active:translate-y-[0.5px] cursor-pointer"
                    >
                      📍 จิ้มแชร์พิกัด ม.
                    </button>
                    <button
                      onClick={handleSendImage}
                      className="text-[9px] font-black border-2 border-slate-900 bg-[#D4FC79] rounded-lg px-2 py-0.5 shadow-[1px_1px_0px_0px_#000] active:translate-y-[0.5px] cursor-pointer"
                    >
                      📎 แนบภาพเอกสาร
                    </button>
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="พิมพ์รับทราบ พิมพ์ตกลง..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendTxt()}
                      className="flex-1 border-2 border-slate-900 rounded-xl px-2.5 py-1.5 text-xs outline-none bg-slate-50 focus:bg-white"
                    />
                    <button
                      onClick={handleSendTxt}
                      className="bg-slate-900 text-[#D4FC79] border-2 border-slate-900 p-2 rounded-xl active:scale-95 cursor-pointer"
                    >
                      <Send className="w-4 h-4 fill-[#D4FC79]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Reviewing Modal Overlay */}
          {reviewingAppId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-40 backdrop-blur-sm animate-fade-in">
              <div className="bg-white border-4 border-slate-900 rounded-3xl p-6 max-w-md w-full shadow-[8px_8px_0px_0px_#1e1e1e] space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-black text-slate-950 text-lg">📝 ประเมินผู้ว่าจ้าง / ร้านค้า</h4>
                  <button onClick={() => setReviewingAppId(null)} className="p-1 text-slate-400 hover:text-slate-950">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-700 block">ให้คะแนนความพึงพอใจการทำงาน</label>
                    <div className="bg-slate-50 p-2 border-2 border-slate-900 rounded-xl inline-block">
                      <StarRating rating={stars} onRatingChange={setStars} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-700 block">บทวิจารณ์และคำแนะนำ (เช่น จ่ายเงินตรงเวลา ดูแลเป็นกันเอง)</label>
                    <textarea
                      value={reviewTxt}
                      onChange={(e) => setReviewTxt(e.target.value)}
                      placeholder="เล่าประสบการณ์ให้เพื่อนนักศึกษารับทราบร่วมกัน เช่น พี่เก๋น่ารักมากค่ะ มีข้าวกล่องเลี้ยง ชวนคุยประวัติศาสตร์ความรู้ มีบาริสต้าเก่งๆ คอยสอน..."
                      className="w-full h-24 border-2 border-slate-900 rounded-xl p-2.5 text-xs outline-none focus:bg-white bg-slate-50 font-medium"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5">
                    <Button3D onClick={() => setReviewingAppId(null)} colorKey="light" className="text-xs py-1.5">
                      ยกเลิก
                    </Button3D>
                    <Button3D onClick={handleSaveReview} colorKey="success" className="text-xs py-1.5">
                      บันทึกรีวิว 🌟
                    </Button3D>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Profile & Form */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card left: Info view or edit */}
          <div className="lg:col-span-2 border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e] space-y-6">
            <div className="flex justify-between items-center pb-4 border-b-2 border-slate-100">
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">ข้อมูลหนังสือเดินทางวิชาชีพนักศึกษา</h3>
                <p className="text-xs text-slate-500">กำหนดทักษะ คณะการเรียน คอนแทค และเลขรับเงิน</p>
              </div>
              <Button3D
                onClick={() => {
                  if (isEditingProfile) {
                    handleSaveProfile();
                  } else {
                    setIsEditingProfile(true);
                  }
                }}
                colorKey={isEditingProfile ? 'success' : 'indigo'}
                className="text-xs py-1 px-3"
              >
                {isEditingProfile ? '💾 บันทึกโปรไฟล์' : '✏️ แก้ไขข้อมูลใหม่'}
              </Button3D>
            </div>

            {isEditingProfile ? (
              // Form Edit View
              <div className="space-y-4 text-xs font-bold text-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label>ชื่อ-นามสกุล (ไทย-อังกฤษ)</label>
                    <input
                      type="text"
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className={INPUT_3D_STYLE + " py-2.5 text-xs"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>รหัสนักศึกษา (10 หลัก)</label>
                    <input
                      type="text"
                      placeholder="เช่น 1650701234"
                      value={student.studentId}
                      disabled
                      className={INPUT_3D_STYLE + " py-2.5 text-xs bg-slate-100 opacity-60 cursor-not-allowed"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>คณะวิทยาการ</label>
                    <input
                      type="text"
                      value={profFaculty}
                      onChange={(e) => setProfFaculty(e.target.value)}
                      className={INPUT_3D_STYLE + " py-2.5 text-xs"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>สาขาวิชาเอก</label>
                    <input
                      type="text"
                      value={profMajor}
                      onChange={(e) => setProfMajor(e.target.value)}
                      className={INPUT_3D_STYLE + " py-2.5 text-xs"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>ชั้นปีเรียน</label>
                    <select
                      value={profYear}
                      onChange={(e) => setProfYear(Number(e.target.value))}
                      className={INPUT_3D_STYLE + " py-2 text-xs"}
                    >
                      <option value="1">ปี 1</option>
                      <option value="2">ปี 2</option>
                      <option value="3">ปี 3</option>
                      <option value="4">ปี 4</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>เบอร์ติดต่อมือถือ</label>
                    <input
                      type="text"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      className={INPUT_3D_STYLE + " py-2.5 text-xs"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label>Line ID (สำคัญในการนัด)</label>
                    <input
                      type="text"
                      value={profLine}
                      onChange={(e) => setProfLine(e.target.value)}
                      className={INPUT_3D_STYLE + " py-2.5 text-xs"}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label>ประสบการณ์ทำงานสั้นๆ (เขียนกระชับดึงดูดใจผู้ว่าจ้าง)</label>
                  <textarea
                    value={profExperience}
                    onChange={(e) => setProfExperience(e.target.value)}
                    className="w-full h-16 border-2 border-slate-900 rounded-xl p-2 font-medium"
                  />
                </div>

                {/* Skills manager */}
                <div className="flex flex-col gap-2.5">
                  <label>ทักษะความสามารถ (Skills Tags)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="เช่น Photoshop, Excel, แปลภาษา..."
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      className="border-2 border-slate-900 rounded-xl px-3 py-1.5 text-xs flex-1"
                    />
                    <Button3D type="button" onClick={addSkillTag} className="text-xs py-1">เพิ่มแท็ก</Button3D>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {skillsList.map((sk) => (
                      <span key={sk} className="flex items-center gap-1.5 bg-[#FFDEE9] border-2 border-slate-900 text-slate-800 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                        {sk}
                        <Trash2 className="w-3.5 h-3.5 text-red-500 cursor-pointer" onClick={() => removeSkillTag(sk)} />
                      </span>
                    ))}
                  </div>
                </div>

                {/* Bank values */}
                <div className="border-t-2 border-slate-100 pt-4 space-y-3.5 bg-slate-50 p-4 rounded-2xl">
                  <h4 className="font-black text-sm text-slate-900 flex items-center gap-1.5">💰 ข้อมูลทางการเงินฝากโอน</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1">
                      <label>ชื่อธนาคาร</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="border-2 border-slate-900 rounded-xl px-2.5 py-1.5"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label>เลขบัญชีธนาคาร</label>
                      <input
                        type="text"
                        value={bankNo}
                        onChange={(e) => setBankNo(e.target.value)}
                        className="border-2 border-slate-900 rounded-xl px-2.5 py-1.5"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label>พร้อมเพย์ / เบอร์</label>
                      <input
                        type="text"
                        value={promptPay}
                        onChange={(e) => setPromptPay(e.target.value)}
                        className="border-2 border-slate-900 rounded-xl px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              // Read-only Details View
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="border-4 border-slate-900 p-3 bg-[#FFDEE9] rounded-2xl shadow-[2px_2px_0px_0px_#000]">
                    <UserIcon className="w-10 h-10 text-slate-800" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-lg font-black text-slate-900">{student.name}</h4>
                    <span className="text-xs text-slate-500 bg-slate-100 border border-slate-300 px-2.5 py-0.5 rounded-full font-bold">
                      รหัสพาร์ต: {student.studentId} (ป.ตรี ปี {student.year})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold font-mono">
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-200">
                    <span className="text-slate-400 block font-sans">ค่ายการเรียนรู้</span>
                    <span className="text-slate-900 font-extrabold">{student.faculty} ({student.major})</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-200">
                    <span className="text-slate-400 block font-sans">ข้อมูลการสื่อสาร</span>
                    <span className="text-slate-900 block font-extrabold">📞 {student.phone}</span>
                    <span className="text-slate-700 block text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 mt-1 rounded w-fit">Line ID: {student.lineId}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-black text-sm text-slate-900">ทักษะที่ใช้รับงาน</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {student.skills?.map((sk) => (
                      <Badge3D key={sk} colorKey="indigo">
                        {sk}
                      </Badge3D>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 bg-[#FFF9C4] p-4.5 rounded-2xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#000]">
                  <h4 className="font-black text-slate-900 text-xs uppercase flex items-center gap-1.5">📬 ประสบการณ์การทำงานโดยสังเขป</h4>
                  <p className="text-xs text-slate-800 font-medium leading-relaxed">{student.experience || 'ยังไม่ได้กรอกประวัตินักศึกษาเพื่อนำเสนอสโมสร'}</p>
                </div>

                {/* Bank safe view */}
                <div className="p-4 bg-emerald-50 rounded-2xl border-2 border-dashed border-emerald-500 text-slate-700 text-xs">
                  <h4 className="font-black text-slate-900 mb-1 flex items-center gap-1">🏦 บัญชีผู้รับเงินหลังงานเสร็จสิ้น</h4>
                  <div className="font-mono">
                    <span className="font-sans font-bold">ธนาคาร:</span> {student.bankAccount?.bankName} | <span className="font-sans font-bold">เลขที่บัญชี:</span> {student.bankAccount?.accountNumber} | <span className="font-sans font-bold">พร้อมเพย์:</span> {student.bankAccount?.promptPay}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card right: Custom Interactive Availability calendar */}
          <div className="lg:col-span-3 border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e] space-y-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Calendar className="w-6 h-6 text-indigo-500" />
                ตารางเวลาว่างจากการเรียนส่วนบุคคล ({student.name})
              </h3>
              <p className="text-xs text-slate-500 leading-normal">
                จิ้มสวิตช์ช่วงวัน-เวลาด้านล่างเพื่อสลับสถานะ วันไหนว่างระบบจะเอามาประมวลผลจับคู่งานให้แบบออโตเมติก สะดวกสบาย ไม่ชนคาบติว คาบเรียน หรือปิดหนีในสัปดาห์สอบได้
              </p>
            </div>

            <InteractiveTimetable
              availability={student.availability || {}}
              onChange={(avail) => {
                onUpdateStudent({
                  ...student,
                  availability: avail
                });
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 4: Student Portfolio Export Generator */}
      {activeTab === 'portfolio' && (
        <div className="space-y-6">
          <div className="border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">🎓 ดิจิทัล เรซูเม่พาร์ทไทม์ (Electronic Portfolio)</h3>
              <p className="text-xs text-slate-500">รวมรวมผลคะแนนการประเมิน ทักษะ และประวัติงานดีเด่นของคุณ ออกมาเป็นกระดานสรุปที่พร้อมใช้งาน</p>
            </div>
            
            <Button3D
              onClick={() => {
                window.print();
              }}
              colorKey="success"
              className="text-xs py-2 px-4 flex items-center gap-2 self-start md:self-center"
            >
              <Download className="w-4 h-4" /> พิมพ์หรือส่งออกเอกสารคุณภาพ (Export PDF)
            </Button3D>
          </div>

          {/* Interactive Resume Page mockup */}
          <div className="border-8 border-slate-900 rounded-3xl p-8 bg-white max-w-2xl mx-auto shadow-[12px_12px_0px_0px_#0f172a] space-y-8 relative overflow-hidden">
            {/* Soft decorative stamps */}
            <div className="absolute top-0 right-0 py-1.5 px-8 bg-slate-900 text-[#D4FC79] font-black text-xs origin-top-right rotate-45 translate-x-7 translate-y-1">
              BU PART-TIME
            </div>

            {/* Header section in Resume template */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b-4 border-slate-900">
              <div className="space-y-2">
                <span className="bg-[#D4FC79] border-2 border-slate-900 text-slate-900 font-extrabold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider">
                  STUDENT PORTFOLIO
                </span>
                <h2 className="text-3xl font-black text-slate-950 tracking-tight leading-none">{student.name}</h2>
                <p className="text-sm font-extrabold text-indigo-700 font-mono tracking-wide">{student.faculty} | {student.major}</p>
              </div>

              {/* Student Wallet earnings */}
              <div className="bg-[#E0C3FC] border-4 border-slate-900 p-4 rounded-2xl shadow-[4px_4px_0px_0px_#000] text-center w-full sm:w-auto">
                <span className="text-[10px] font-black uppercase text-slate-800">รายได้สะสมในแอป</span>
                <div className="text-2xl font-black text-slate-900 font-mono">฿{student.wallet?.balance || 0}</div>
                <div className="text-[9px] font-bold text-slate-600">โอนเข้าธนาคารโดยสมบูรณ์</div>
              </div>
            </div>

            {/* Resume main content grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              {/* Left Column: Stats & metadata */}
              <div className="space-y-6 md:col-span-1 border-r-0 md:border-r-4 border-slate-900 pr-0 md:pr-6">
                <div>
                  <h4 className="font-black text-slate-950 text-sm border-b-2 border-slate-900 pb-1 uppercase">ข้อมูลส่วนตัว</h4>
                  <ul className="mt-2.5 space-y-1.5 font-bold text-slate-700">
                    <li><strong className="text-slate-900 font-serif">รหัสนักศึกษา:</strong> {student.studentId}</li>
                    <li><strong className="text-slate-900 font-serif">ชั้นปีบริการ:</strong> ปี {student.year}</li>
                    <li><strong className="text-slate-900 font-serif">เบอร์โทรศัพท์:</strong> {student.phone}</li>
                    <li><strong className="text-slate-900 font-serif">ไลน์ไอดี:</strong> {student.lineId}</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-black text-slate-950 text-sm border-b-2 border-slate-900 pb-1 uppercase">ทักษะวิชาชีพ</h4>
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    {student.skills?.map((sk) => (
                      <span key={sk} className="bg-slate-100 border border-slate-300 text-slate-700 text-[10px] px-2 py-0.5 rounded-md font-bold">
                        #{sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-black text-slate-950 text-sm border-b-2 border-slate-900 pb-1 uppercase">คะแนนความรับผิดชอบ</h4>
                  <div className="mt-2.5 bg-[#FFF9C4] p-3 rounded-xl border-2 border-slate-950 shadow-[2px_2px_0px_0px_#000] text-center">
                    <div className="text-2xl font-black text-slate-950 font-mono">⭐ 4.95</div>
                    <p className="text-[9px] font-black text-slate-700">จากคะแนนรีวิวผู้ว่าจ้าง</p>
                  </div>
                </div>
              </div>

              {/* Right Column: Work History Experience list */}
              <div className="space-y-6 md:col-span-2">
                <div>
                  <h4 className="font-black text-slate-950 text-sm border-b-2 border-slate-900 pb-1 uppercase flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-500" />
                    ประวัติงานพาร์ทไทม์ที่สำเร็จผ่าน Hub
                  </h4>
                  <div className="mt-4 space-y-4">
                    {/* Hardcoded sample portfolio records */}
                    <div className="bg-slate-50 border-2 border-slate-900 p-3.5 rounded-2xl relative shadow-[3px_3px_0px_0px_#000]">
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-black text-[#0f172a] text-xs">ผู้ช่วยธุรการจัดทำสต็อกหนังสือหอสมุดกลาง</span>
                        <Badge3D colorKey="success" className="text-[9px] px-1.5 py-0">FINISHED</Badge3D>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono block">กองหอสมุดวิชาการ มหาวิทยาลัยกรุงเทพ • 12 ชม.</span>
                      <p className="text-[11px] text-slate-600 mt-1 italic leading-snug">"น้องกิตติภพทำงานขยันขันแข็งมาก จัดพิมพ์รายการหนังสือในระบบ Excel รวดเร็ว และไม่มีการคีย์ข้อมูลผิดพลาดเลยค่ะ เจอกันอีกแน่นอนปีหน้า"</p>
                      <div className="text-[10px] font-extrabold text-slate-900 mt-1.5">ประเมินโดย: อาจารย์รชนี (หัวหน้างานสารสนเทศ) ⭐⭐⭐⭐⭐</div>
                    </div>

                    <div className="bg-slate-50 border-2 border-slate-900 p-3.5 rounded-2xl relative shadow-[3px_3px_0px_0px_#000]">
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-black text-[#0f172a] text-xs">สต๊าฟต้อนรับงานเปิดสัปดาห์โอเพ่นเฮ้าส์ BU</span>
                        <Badge3D colorKey="success" className="text-[9px] px-1.5 py-0">FINISHED</Badge3D>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono block">ฝ่ายประชาสัมพันธ์กลาง • 8 ชม.</span>
                      <p className="text-[11px] text-slate-600 mt-1 italic leading-snug">"ตรงต่อเวลา บุคลิกภาพแจ่มใส ยิ้มแย้มต้อนรับผู้ปกครองอย่างอบอุ่นมาก ช่วยแก้ปัญหาเฉพาะหน้าตอนสไลด์ติดขัดได้รวดเร็ว"</p>
                      <div className="text-[10px] font-extrabold text-slate-900 mt-1.5">ประเมินโดย: พี่นพศิลป์ (กองกิจกรรมแนะเเนว) ⭐⭐⭐⭐⭐</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-black text-slate-950 text-sm border-b-2 border-slate-900 pb-1 uppercase">การรับรองความถูกต้อง</h4>
                  <p className="text-[10px] text-slate-500 mt-2.5 leading-relaxed font-sans">
                    รายงานประวัติดังกล่าวถูกส่งออกและรับรองความถูกต้องของสถิติและชั่วโมงทำงานจริงในสถาบันโดยระบบ <strong>BU Part-Time Job HUB</strong> กองพัฒนานักศึกษา มหาวิทยาลัยกรุงเทพ ประจำปีการศึกษา 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
