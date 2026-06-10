/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Building, PlusCircle, CheckCircle2, XCircle, Users, MessageSquare, AlertTriangle, 
  Trash2, Star, CheckCheck, Landmark, ShieldCheck, Mail, Phone, Calendar, Clock, MapPin, 
  Send, UserCheck, HeartHandshake, Eye, X
} from 'lucide-react';
import { User, Job, JobApplication, ChatMessage } from '../types';
import { Button3D, Badge3D, CARD_STYLE, INPUT_3D_STYLE, StarRating, COLORS } from './UIComponents';

interface EmployerPanelProps {
  employer: User;
  onUpdateEmployer: (updated: User) => void;
  jobs: Job[];
  onCreateJob: (job: Job) => void;
  onDeleteJob: (jobId: string) => void;
  onUpdateJobStatus: (jobId: string, status: Job['status']) => void;
  applications: JobApplication[];
  onUpdateApplicationStatus: (appId: string, status: JobApplication['status']) => void;
  chatMessages: ChatMessage[];
  onSendMessage: (appId: string, text: string, type?: 'text' | 'image' | 'location', attachmentUrl?: string) => void;
  onRateStudent: (appId: string, rating: number, comment: string) => void;
}

export const EmployerPanel: React.FC<EmployerPanelProps> = ({
  employer,
  onUpdateEmployer,
  jobs,
  onCreateJob,
  onDeleteJob,
  onUpdateJobStatus,
  applications,
  onUpdateApplicationStatus,
  chatMessages,
  onSendMessage,
  onRateStudent,
}) => {
  const [activeTab, setActiveTab] = useState<'listings' | 'post_job' | 'verification' | 'applicants'>('listings');

  // Job creation form fields
  const [jobTitle, setJobTitle] = useState('');
  const [jobCategory, setJobCategory] = useState('บริการ/ร้านอาหาร');
  const [jobDesc, setJobDesc] = useState('');
  const [jobSalary, setJobSalary] = useState<number>(55);
  const [salaryType, setSalaryType] = useState<'hourly' | 'daily'>('hourly');
  const [slotsNeeded, setSlotsNeeded] = useState<number>(2);
  const [locationType, setLocationType] = useState<'inside' | 'outside' | 'online'>('inside');
  const [locationName, setLocationName] = useState('');
  
  // Checking days and hours
  const [selectedDates, setSelectedDates] = useState<string[]>(['Monday']); // Mon, Tue...
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<string[]>(['afternoon']); // morning, afternoon, evening
  const [tagInput, setTagInput] = useState('');
  const [jobTags, setJobTags] = useState<string[]>([]);

  // Verification Form fields
  const [compName, setCompName] = useState(employer.companyName || '');
  const [license, setLicense] = useState(employer.businessLicense || '');
  const [empPhone, setEmpPhone] = useState(employer.phone || '');
  const [empLine, setEmpLine] = useState(employer.lineId || '');

  // Active Chats for Employer
  const [activeChatAppId, setActiveChatAppId] = useState<string | null>(null);
  const [chatInputValue, setChatInputValue] = useState('');

  // Rating student states
  const [evaluatingAppId, setEvaluatingAppId] = useState<string | null>(null);
  const [studentRatingStars, setStudentRatingStars] = useState(5);
  const [studentReviewComment, setStudentReviewComment] = useState('');

  // Auto Safety keyword blacklist for Scam & Spam
  const SCAM_KEYWORDS = [
    'ไม่ต้องมีประสบการณ์', 'เงินดี', 'รายได้วันละ', 'เว็บพนัน', 'แอดไลน์เพื่อสมัคร',
    'โอนเงินก่อน', 'ทำที่บ้าน รายได้', 'แชร์ลูกโซ่', 'ค่าคอมสูง', 'ลงทุน', 'งานง่ายมาก'
  ];

  // Filter jobs published by this employer
  const employerJobs = useMemo(() => {
    return jobs.filter(j => j.employerId === employer.id);
  }, [jobs, employer.id]);

  // Applicants for this employer's jobs
  const employerApplications = useMemo(() => {
    return applications.filter(app => app.employerId === employer.id);
  }, [applications, employer.id]);

  // Split applicants: Perfect Match (เวลาตรงเป๊ะ) vs Overlapping (เวลาคาบเกี่ยว)
  const sortedApplicants = useMemo(() => {
    const perfects: JobApplication[] = [];
    const overlaps: JobApplication[] = [];

    employerApplications.forEach(app => {
      if (app.matchQuality === 'perfect') {
        perfects.push(app);
      } else {
        overlaps.push(app);
      }
    });

    return { perfects, overlaps };
  }, [employerApplications]);

  // Handle store Verification submit
  const handleVerifySubmit = () => {
    const updatedUser: User = {
      ...employer,
      companyName: compName,
      businessLicense: license,
      phone: empPhone,
      lineId: empLine,
      isVerified: true, // Auto-approve simulation for demo layout, keeping user happy
    };
    onUpdateEmployer(updatedUser);
    setActiveTab('listings');
  };

  // Handle post Job with Spam filters
  const handlePostJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDesc.trim()) return;

    // SCAM scan logic
    let flagTrig = false;
    let reason = '';
    
    SCAM_KEYWORDS.forEach(keyword => {
      if (jobTitle.includes(keyword) || jobDesc.includes(keyword)) {
        flagTrig = true;
        reason = `ตรวจพบคีย์เวิร์ดต้องสงสัย: "${keyword}" ซึ่งอาจก่อให้เกิดความเสี่ยงต่อสิทธิและสวัสดิการรวมของนักศึกษา`;
      }
    });

    const newJob: Job = {
      id: `job_${Date.now()}`,
      title: jobTitle,
      employerId: employer.id,
      employerName: compName || employer.name,
      description: jobDesc,
      category: jobCategory,
      tags: jobTags.length > 0 ? jobTags : ['ความรับผิดชอบ', 'ตรงเวลา'],
      salary: Number(jobSalary),
      salaryType,
      slotsRequired: Number(slotsNeeded),
      slotsFilled: 0,
      locationType,
      locationName: locationName || 'อาคารอเนกประสงค์ / มหาวิทยาลัยกรุงเทพ',
      dates: selectedDates,
      timeSlots: selectedTimeSlots,
      isApproved: !flagTrig, // flagTrig means needs manual Admin approval first!
      isFlagged: flagTrig,
      flagReason: reason,
      status: 'recruiting',
      createdAt: new Date().toISOString(),
    };

    onCreateJob(newJob);

    // Reset forms
    setJobTitle('');
    setJobDesc('');
    setJobTags([]);
    setLocationName('');
    setActiveTab('listings');

    if (flagTrig) {
      alert(`⚠️ ระบบตรวจสอบพบคีย์เวิร์ดต้องสงสัย: โพสต์มีความเสี่ยง จึงต้องผ่านการพิจารณาตรวจสอบโดยแอดมินก่อนแสดงผลสาธารณะค่ะ`);
    }
  };

  // Date toggle
  const toggleDate = (day: string) => {
    if (selectedDates.includes(day)) {
      if (selectedDates.length > 1) {
        setSelectedDates(selectedDates.filter(d => d !== day));
      }
    } else {
      setSelectedDates([...selectedDates, day]);
    }
  };

  // Slot toggle
  const toggleTimeSlot = (slot: string) => {
    if (selectedTimeSlots.includes(slot)) {
      if (selectedTimeSlots.length > 1) {
        setSelectedTimeSlots(selectedTimeSlots.filter(s => s !== slot));
      }
    } else {
      setSelectedTimeSlots([...selectedTimeSlots, slot]);
    }
  };

  // Tags adder
  const addTag = () => {
    if (tagInput.trim() && !jobTags.includes(tagInput.trim())) {
      setJobTags([...jobTags, tagInput.trim()]);
      setTagInput('');
    }
  };

  // Message Sender
  const handleEmployerSendMsg = () => {
    if (!chatInputValue.trim() || !activeChatAppId) return;
    onSendMessage(activeChatAppId, chatInputValue.trim(), 'text');
    setChatInputValue('');
  };

  const employerActiveChatApp = useMemo(() => {
    return applications.find(a => a.id === activeChatAppId);
  }, [applications, activeChatAppId]);

  const employerChatMessages = useMemo(() => {
    if (!activeChatAppId) return [];
    return chatMessages.filter(m => m.applicationId === activeChatAppId);
  }, [chatMessages, activeChatAppId]);

  // Rating Student
  const handleSaveStudentRating = () => {
    if (!evaluatingAppId) return;
    onRateStudent(evaluatingAppId, studentRatingStars, studentReviewComment);
    setEvaluatingAppId(null);
    setStudentReviewComment('');
  };

  return (
    <div className="space-y-6">

      {/* 🛡️ Verification Badge warning */}
      {!employer.isVerified && (
        <div className="bg-gradient-to-br from-[#ff8a71] to-[#ffbe98] p-5 rounded-[24px] flex items-center justify-between gap-4 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] text-slate-800 border border-white/20">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🛡️</span>
            <div>
              <h4 className="font-extrabold text-slate-800">โปรดลงทะเบียนยืนยันตัวตนร้านอาหาร / ผู้ประกอบการของคุณ</h4>
              <p className="text-xs text-slate-705 font-medium">นักศึกษาให้ความสำคัญต่อความปลอดภัยอย่างสูง ยืนยันใบขับขี่ บัตรประชาชน หรือ ทะเบียนพาณิชย์เพื่อปลดบล็อคการลงสมัครแบบอวตาร์ทันที!</p>
            </div>
          </div>
          <Button3D onClick={() => setActiveTab('verification')} colorKey="dark" className="text-xs">
            ส่งข้อมูลเอกสาร 🔗
          </Button3D>
        </div>
      )}

      {/* Switch panel buttons */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => setActiveTab('listings')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'listings' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          📂 โพสต์งานสะสม ({employerJobs.length})
        </button>
        <button
          onClick={() => setActiveTab('post_job')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'post_job' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          ➕ ลงประกาศงานพาร์ทไทม์ใหม่
        </button>
        <button
          onClick={() => setActiveTab('applicants')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 relative transition-all cursor-pointer ${activeTab === 'applicants' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          👥 คัดเลือกผู้สมัคร ({employerApplications.length})
          {employerApplications.filter(a => a.status === 'pending').length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold shadow-sm">
              {employerApplications.filter(a => a.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('verification')}
          className={`rounded-[16px] font-bold px-4 py-2.5 text-sm shadow-[4.5px_4.5px_10px_#d1d9e6,-2px_-2px_6px_#ffffff] active:scale-[0.97] border border-white/20 transition-all cursor-pointer ${activeTab === 'verification' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45'}`}
        >
          🏪 ข้อมูลร้านและหลักฐานยืนยัน
        </button>
      </div>

      {/* TAB CONTENT PAGES */}

      {/* PAGE 1: Active Listings */}
      {activeTab === 'listings' && (
        <div className="space-y-6">
          <div className="bg-[#f0f4f8] rounded-[24px] p-6 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40">
            <h3 className="font-extrabold text-slate-800 text-lg">รายการรับสมัครงานพาร์ทไทม์ของร้านคุณ</h3>
            <p className="text-xs text-slate-500 font-medium">จัดการสถานะ ปิดลงทะเบียน หรือปรับเปลี่ยนข้อความและผู้ปฏิบัติการ</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {employerJobs.length === 0 ? (
              <div className="col-span-full rounded-[24px] border border-dashed border-slate-300 p-12 text-center bg-[#f0f4f8] shadow-[inset_2.5px_2.5px_6px_#d1d9e6,inset_-2.5px_-2.5px_6px_#ffffff]">
                <p className="text-slate-500 font-bold mb-4">ยังไม่เคยลงประกาศงานใดเลยในระบบ</p>
                <Button3D onClick={() => setActiveTab('post_job')} colorKey="success" className="text-xs">
                  ประกาศงานชิ้นแรกเลย ✨
                </Button3D>
              </div>
            ) : (
              employerJobs.map((job) => {
                const totalApps = applications.filter(a => a.jobId === job.id);
                
                return (
                  <div key={job.id} className={`${CARD_STYLE} flex flex-col justify-between h-full relative`}>
                    {!job.isApproved && (
                      <div className="absolute top-3 right-3 bg-red-100 text-red-800 border-2 border-red-800 text-[9px] font-black rounded-lg px-2 py-0.5 z-10 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> รอตรวจสอบ (มีคีย์เวิร์ดแฝงสแปม)
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <Badge3D colorKey="indigo">{job.category}</Badge3D>
                        <span className="text-[10px] text-slate-400 font-mono">สร้างเมื่อ: {new Date(job.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h4 className="font-black text-slate-900 text-base pt-1">{job.title}</h4>
                      <p className="text-xs text-slate-600 line-clamp-3 bg-slate-50 p-2 border border-slate-200 rounded-lg">{job.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-700 font-bold">
                      <div className="flex justify-between">
                        <span>💰 เรตค่าตอบแทน:</span>
                        <span className="text-slate-900 font-extrabold">฿{job.salary} / {job.salaryType === 'hourly' ? 'ชั่วโมง' : 'วัน'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>🗓️ วัน-เวลาที่กำหนด:</span>
                        <span className="text-slate-900 font-extrabold">{job.dates.join(', ')} ({job.timeSlots.join('/')})</span>
                      </div>
                      <div className="flex justify-between">
                        <span>👥 ความคุ้มครองนักศึกษา:</span>
                        <span className="text-slate-800">ต้องการ {job.slotsRequired} คน | ยอมรับแล้ว {job.slotsFilled} คน</span>
                      </div>
                    </div>

                    {/* Controls Footer */}
                    <div className="mt-5 pt-3 border-t border-slate-350 flex justify-between items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-slate-600">สถานะงาน:</span>
                        <select
                          value={job.status}
                          onChange={(e) => onUpdateJobStatus(job.id, e.target.value as Job['status'])}
                          className="border border-slate-300 rounded-lg bg-white/50 text-[11px] font-semibold py-0.5 px-1 cursor-pointer outline-none focus:border-[#74ebd5]"
                        >
                          <option value="recruiting">⏳ เปิดรับสมัคร</option>
                          <option value="in_progress">⚙️ กำลังปฏิบัติงาน</option>
                          <option value="completed">✅ งานเสร็จสิ้นป้อนเงิน</option>
                          <option value="cancelled">🛑 เลิกจ้าง/ยกเลิก</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setActiveTab('applicants');
                          }}
                          className="p-1 px-2.5 text-slate-800 bg-gradient-to-br from-[#74ebd5] to-[#9faced] rounded-lg font-bold text-[10px] shadow-sm hover:opacity-90 cursor-pointer"
                        >
                          ดูผู้สมัคร ({totalApps.length})
                        </button>
                        <button
                          onClick={() => onDeleteJob(job.id)}
                          className="p-1.5 border border-slate-300/40 bg-[#f0f4f8] rounded-lg shadow-sm active:translate-y-[0.5px] cursor-pointer hover:bg-red-50 text-red-500"
                          title="ลบประกาศนี้"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PAGE 2: Post a job with security checking */}
      {activeTab === 'post_job' && (
        <div className="bg-[#f0f4f8] rounded-[28px] p-6 shadow-[10px_10px_20px_#d1d9e6,-10px_-10px_20px_#ffffff] border border-white/40 max-w-2xl mx-auto overflow-hidden">
          <h3 className="font-extrabold text-[#4a5568] bg-gradient-to-r from-[#74ebd5] to-[#9faced] -mx-6 -mt-6 p-4 text-base flex items-center gap-2 shadow-sm">
            <PlusCircle className="w-5 h-5 text-[#ff8a71]" /> 
            กรอกประกาศงานพาร์ทไทม์เพื่อดึงคิวตารางเวลาที่ว่าง
          </h3>

          <form onSubmit={handlePostJob} className="space-y-5 text-slate-800 text-xs font-bold pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5 col-span-full">
                <label>ชื่องานที่ต้องการ เช่น (พนักงานเสิร์ฟเครื่องดื่ม, ช่วยคีย์รับลงทะเบียน...)</label>
                <input
                  type="text"
                  placeholder="เช่น ทำกราฟิกสโมสร, คัดกรองหนังสือบาริสต้าตึก 9..."
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className={`${INPUT_3D_STYLE} py-2 text-xs`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label>หมวดหมู่สายงาน</label>
                <select
                  value={jobCategory}
                  onChange={(e) => setJobCategory(e.target.value)}
                  className={`${INPUT_3D_STYLE} py-1.5 text-xs`}
                >
                  <option value="บริการ/ร้านอาหาร">🍟 งานบริการ/ร้านอาหาร</option>
                  <option value="ธุรการ/คีย์ข้อมูล">📁 งานธุรการ/คีย์ข้อมูล</option>
                  <option value="งานติวเตอร์">📚 งานสอนพิเศษ/ติวเตอร์</option>
                  <option value="งานกราฟิก/ตัดต่อ">🎨 งานกราฟิก/ตัดต่อสื่อ</option>
                  <option value="ไอที">💻 งานไอที/ดูแลระบบ</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label>จำนวนเงินและรูปแบบการจ่าย</label>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="number"
                    min="1"
                    required
                    value={jobSalary}
                    onChange={(e) => setJobSalary(Number(e.target.value))}
                    className={`${INPUT_3D_STYLE} py-1.5 text-xs flex-1`}
                  />
                  <select
                    value={salaryType}
                    onChange={(e) => setSalaryType(e.target.value as any)}
                    className={`${INPUT_3D_STYLE} py-1.5 text-xs w-28`}
                  >
                    <option value="hourly">บาท/ชั่วโมง</option>
                    <option value="daily">บาท/วัน</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label>จำนวนนักศึกษาพาร์ตที่ต้องการ (คน)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={slotsNeeded}
                  onChange={(e) => setSlotsNeeded(Number(e.target.value))}
                  className={`${INPUT_3D_STYLE} py-2 text-xs`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label>ความเสถียรพื้นที่ปฏิบัติการ</label>
                <select
                  value={locationType}
                  onChange={(e) => setLocationType(e.target.value as any)}
                  className={`${INPUT_3D_STYLE} py-2 text-xs`}
                >
                  <option value="inside">🏫 ภายในรั้ว ม. (เดินไปทำได้)</option>
                  <option value="outside">🛵 บริเวณนอกหอ/รอบ ม. ไม่เกิน 5กม.</option>
                  <option value="online">💻 งานออนไลน์ WFH ทำคอมส่วนตัว</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label>จุดปักหมุดที่ตั้งอย่างเป็นทางการ</label>
              <input
                type="text"
                placeholder="เช่น ร้านเก่งเครื่องปั่น ตึกสิริวิทยา คณะนิเทศ หรือ ทำแถวเชียงราก"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className={`${INPUT_3D_STYLE} py-2 text-xs`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label>อธิบายกระบวนการ ขั้นตอนงาน สภาพแวดล้อมเพื่อคัดเลือกนักศึกษา</label>
              <textarea
                placeholder="อธิบายภาระหน้าที่สั้นๆ ห้ามเก็บค่ามัดจำหรือแนบเนื้อความขัดแย้งเชิงพาณิชย์ หรือชักชวนทำงานขายตรงค่ะ..."
                required
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                className="w-full h-20 bg-[#f0f4f8] rounded-[16px] p-3 font-medium outline-none shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] focus:ring-2 focus:ring-[#74ebd5]/50 transition-all text-[#4a5568] text-xs"
              />
            </div>

            {/* Select Dates and Hours */}
            <div className="bg-[#fff9c4]/40 border border-yellow-250/60 p-4.5 rounded-2xl space-y-3 shadow-inner">
              <h4 className="font-extrabold text-slate-800 text-xs">⏰ เลือกข้อกำหนด วันปฏิบัติงาน (จัดกลุ่มเวลาเพื่อนำไป matching)</h4>
              
              <div className="space-y-2">
                <label className="block text-[11px] text-slate-600 font-medium">วันที่ต้องเข้าทำงาน (เลือกได้มากกว่า 1 วัน):</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                    const isSelected = selectedDates.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => toggleDate(day)}
                        className={`text-[10px] font-bold py-1 px-2.5 rounded-xl transition-all shadow-sm cursor-pointer ${
                          isSelected ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-white text-slate-500 border border-slate-200/60 hover:bg-slate-50/50'
                        }`}
                      >
                        {day === 'Monday' ? 'จันทร์' : day === 'Tuesday' ? 'อังคาร' : day === 'Wednesday' ? 'พุธ' : day === 'Thursday' ? 'พฤหัส' : day === 'Friday' ? 'ศุกร์' : day === 'Saturday' ? 'เสาร์' : 'อาทิตย์'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-yellow-200/50">
                <label className="block text-[11px] text-slate-600 font-bold">ช่วงเวลาในแต่ละวัน:</label>
                <div className="flex gap-1.5">
                  {[
                    { id: 'morning', label: '☀️ เช้า (08-12)' },
                    { id: 'afternoon', label: '🌤️ บ่าย (12-17)' },
                    { id: 'evening', label: '🌙 เย็น (17-21)' }
                  ].map(slot => {
                    const isSelected = selectedTimeSlots.includes(slot.id);
                    return (
                      <button
                        type="button"
                        key={slot.id}
                        onClick={() => toggleTimeSlot(slot.id)}
                        className={`text-[10px] flex-1 font-bold py-1 px-1.5 rounded-xl transition-all shadow-sm cursor-pointer ${
                          isSelected ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 font-extrabold' : 'bg-white text-slate-500 border border-slate-200/60 hover:bg-slate-50/50'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tag attributes */}
            <div className="flex flex-col gap-2">
              <label>แท็กคุณสมบัติทักษะที่ต้องการเพิ่มเติม (Skills Preferred)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="เช่น Photoshop, Excel, มีใบขับขี่..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className={`${INPUT_3D_STYLE} py-2 text-xs flex-1`}
                />
                <button type="button" onClick={addTag} className="rounded-xl bg-slate-800 text-white font-bold p-1 px-4 cursor-pointer hover:bg-slate-700 active:scale-95 transition-all">เพิ่ม</button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {jobTags.map(tg => (
                  <span key={tg} className="bg-white border border-slate-200 shadow-sm rounded-lg px-2 py-0.5 text-[10px] font-bold text-slate-600 flex items-center">
                    #{tg}
                    <button type="button" onClick={() => setJobTags(jobTags.filter(item => item !== tg))} className="text-red-500 ml-1.5 font-bold cursor-pointer">x</button>
                  </span>
                ))}
              </div>
            </div>

            <Button3D type="submit" colorKey="success" className="w-full text-sm mt-2">
              🚀 กดเซฟจัดอันดับโพสต์งานพาร์ทไทม์
            </Button3D>
          </form>
        </div>
      )}

      {/* PAGE 3: Verification form for commerce license */}
      {activeTab === 'verification' && (
        <div className="bg-[#f0f4f8] rounded-[28px] p-6 shadow-[10px_10px_20px_#d1d9e6,-10px_-10px_20px_#ffffff] border border-white/40 max-w-lg mx-auto">
          <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2 mb-2">
            <Landmark className="w-6 h-6 text-indigo-500" />
            ลงทะเบียนแนบเอกสารธุรกิจและร้านรับซื้อ
          </h3>
          <p className="text-xs text-slate-500 leading-normal mb-5 pb-3 border-b border-dashed border-slate-300 font-medium">
            อัปโหลดใบทะเบียนพาณิชย์ หรือ รูปถ่ายหน้าร้าน, สำเนาสัญญาเช่า บมจ. หรือ บัตรประชาชนของแอดมินรับสมัคร เพื่อใช้ยืนยัน ป้องกันการแอบอ้างสโมสรนักศึกษา
          </p>

          <div className="space-y-4 text-xs font-bold text-slate-700">
            <div className="flex flex-col gap-1.5">
              <label>ชื่อสถานประกอบการ / ร้านค้าอย่างเป็นทางการ</label>
              <input
                type="text"
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                placeholder="เช่น บู คาเฟ่ ตึกสหายบริหาร คณะวิทยา"
                className={INPUT_3D_STYLE}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label>เลขอนุญาตจดทะเบียนพาณิชย์ / เลขบัตรประจำตัวประชาชน</label>
              <input
                type="text"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                placeholder="เช่น COMP-CAFE-99182/2569"
                className={`${INPUT_3D_STYLE} font-mono`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label>เบอร์โทรทางร้านนัดคิว</label>
                <input
                  type="text"
                  value={empPhone}
                  onChange={(e) => setEmpPhone(e.target.value)}
                  placeholder="08..."
                  className={INPUT_3D_STYLE}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label>ไลน์ไอดีติดต่อผู้ควบคุม</label>
                <input
                  type="text"
                  value={empLine}
                  onChange={(e) => setEmpLine(e.target.value)}
                  placeholder="kae_bu"
                  className={INPUT_3D_STYLE}
                />
              </div>
            </div>

            {/* Simulated file uploader */}
            <div className="border-4 border-dashed border-slate-900 rounded-2xl p-4 text-center bg-white">
              <ShieldCheck className="w-10 h-10 mx-auto text-slate-800 opacity-70 mb-2" />
              <span className="text-xs font-black block text-slate-900">อัปรูปถ่ายใบอนุญาต (Drag & Drop)</span>
              <p className="text-[10px] text-slate-400 mt-1">รองรับ JPEG / PNG หรือ PDF ไม่เกิน 8MB</p>
              <div className="mt-2.5 py-1 px-3 bg-slate-900 text-white rounded-lg text-[9px] w-fit mx-auto cursor-pointer">
                📂 เลือกไฟล์จำลอง
              </div>
            </div>

            <Button3D onClick={handleVerifySubmit} colorKey="success" className="w-full text-xs">
              💾 แนบหลักฐานประมวลผลการตรวจสอบ
            </Button3D>
          </div>
        </div>
      )}

      {/* PAGE 4: Applicants / Applicant Management with sorted matching */}
      {activeTab === 'applicants' && (
        <div className="space-y-6">
          <div className="bg-[#f0f4f8] rounded-[24px] p-6 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40">
            <h3 className="font-extrabold text-slate-800 text-lg">ประมวลผลจัดการคัดกรองใบสมัครนักศึกษา</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              ระบบจำลองการประเมินอัจฉริยะ คัดกรอกโดยดึงตารางเวลาเรียนของน้องเทียบกับระบบตารางงาน แตกต่างระหว่าง <strong className="text-[#ff8a71]">"เวลาตรงกัน 100% (Perfect Match)"</strong> กับ <strong className="text-amber-500">"เวลาเหลื่อมล้ำ/คาบเกี่ยว"</strong> เพื่อให้พี่ประกอบการเลือกสัมภาษณ์ได้อย่างตรงจุด
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Applicant Sorting Column */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Perfect matching list */}
              <div>
                <h4 className="font-black text-sm text-slate-800 border-b border-slate-300 pb-1.5 flex items-center gap-1.5">
                  <CheckCheck className="w-5 h-5 text-[#ff8a71] stroke-[2.5px]" />
                  กลุ่มนักศึกษาสมัครที่ "ตารางว่างตรงเป๊ะ" (Perfect Compatibility)
                </h4>
                
                <div className="mt-3.5 space-y-4">
                  {sortedApplicants.perfects.length === 0 ? (
                    <div className="rounded-[20px] border border-dashed border-slate-200 p-6.5 text-center bg-[#f0f4f8] shadow-inner">
                      <p className="text-xs font-bold text-slate-400">ยังไม่มีผู้สมัครที่เข้าเกณฑ์ตรงเป๊ะ 100% ณ ขณะนี้</p>
                    </div>
                  ) : (
                    sortedApplicants.perfects.map(app => {
                      const astJob = jobs.find(j => j.id === app.jobId);
                      
                      return (
                        <div key={app.id} className="bg-[#f0f4f8] rounded-[24px] p-4.5 shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] border border-white/40 space-y-3.5 relative">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="font-black text-slate-800 text-base flex items-center gap-1.5">
                                <UserCheck className="w-5 h-5 text-emerald-500" />
                                {app.studentName}
                              </h5>
                              <p className="text-[11px] text-indigo-700 font-extrabold">งาน: {app.jobTitle}</p>
                              <p className="text-[10px] text-slate-400">สมัครเมื่อ: {new Date(app.appliedAt).toLocaleDateString()}</p>
                            </div>
                            
                            <div>
                              <Badge3D colorKey="success" className="text-[9px]">⭐ ตารางว่าง 100%</Badge3D>
                            </div>
                          </div>

                          {/* Student Skills & info attributes */}
                          <div className="bg-[#74ebd5]/10 p-3 border border-[#74ebd5]/30 rounded-2xl text-xs space-y-1.5 text-slate-700">
                            <div>
                              <strong>ทักษะความสามารถติดกระเป๋า:</strong> {app.studentSkills.join(', ')}
                            </div>
                            <div>
                              <strong>เบอร์โทรติดต่อ:</strong> {app.studentPhone} | <strong>Line ID:</strong> {app.studentLineId}
                            </div>
                            {astJob && (
                              <div className="text-[10px] text-slate-650 italic">
                                * คิวงานของร้านค้า: {astJob.dates.join(', ')} ช่วง {astJob.timeSlots.join('/')} ตรงกับตารางที่น้องบันทึกใน Calendar!
                              </div>
                            )}
                          </div>

                          {/* Application status actions */}
                          <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-100">
                            <span className="text-xs font-black text-slate-550">
                              สถานะปัจจุบัน: 
                              <span className="text-slate-900 font-extrabold ml-1 leading-none">
                                {app.status === 'pending' ? '⏳ รอกดพิจารณา' : 
                                 app.status === 'interview' ? '💬 กำลังติว/สัมภาษณ์แชท' :
                                 app.status === 'accepted' ? '✅ ตกลงรับเข้าทำงานสำเร็จ' : '❌ ปฏิเสธการสมัคร'}
                              </span>
                            </span>

                            <div className="flex items-center gap-1.5">
                              {/* Open Chat Room */}
                              {app.status !== 'rejected' && (
                                <Button3D 
                                  onClick={() => {
                                    setActiveChatAppId(app.id);
                                  }} 
                                  colorKey="indigo" 
                                  className="text-[10px] py-1 px-2.5 flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" /> แชทคุยงาน
                                </Button3D>
                              )}

                              {app.status === 'pending' && (
                                <>
                                  <Button3D
                                    onClick={() => onUpdateApplicationStatus(app.id, 'interview')}
                                    colorKey="primary"
                                    className="text-[10px] py-1 px-2.5"
                                  >
                                    💬 สัมภาษณ์
                                  </Button3D>
                                  <Button3D
                                    onClick={() => onUpdateApplicationStatus(app.id, 'accepted')}
                                    colorKey="success"
                                    className="text-[10px] py-1 px-2.5"
                                  >
                                    ✅ ยอมรับร้าน
                                  </Button3D>
                                  <Button3D
                                    onClick={() => onUpdateApplicationStatus(app.id, 'rejected')}
                                    colorKey="danger"
                                    className="text-[10px] py-1 px-2.5"
                                  >
                                    ❌ ปฏิเสธ
                                  </Button3D>
                                </>
                              )}

                              {app.status === 'interview' && (
                                <>
                                  <Button3D
                                    onClick={() => onUpdateApplicationStatus(app.id, 'accepted')}
                                    colorKey="success"
                                    className="text-[10px] py-1 px-2.5"
                                  >
                                    ✅ รับเข้าสกัดกั้นงาน!
                                  </Button3D>
                                  <Button3D
                                    onClick={() => onUpdateApplicationStatus(app.id, 'rejected')}
                                    colorKey="danger"
                                    className="text-[10px] py-1 px-2.5"
                                  >
                                    ❌ ไม่เลือก
                                  </Button3D>
                                </>
                              )}

                              {/* If job completed, permit Rating Student */}
                              {astJob?.status === 'completed' && app.status === 'accepted' && (
                                <div>
                                  {!app.ratingGivenToStudent ? (
                                    <Button3D
                                      onClick={() => {
                                        setEvaluatingAppId(app.id);
                                        setStudentRatingStars(5);
                                      }}
                                      colorKey="yellow"
                                      className="text-[10px] py-1 px-2.5"
                                    >
                                      ⭐ ประเมินความแกร่งนักศึกษา
                                    </Button3D>
                                  ) : (
                                    <div className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-0.5">
                                      <CheckCircle2 className="w-4 h-4" /> ให้ {app.ratingGivenToStudent} ดาวเเล้ว
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Overlapping matching list */}
              <div>
                <h4 className="font-black text-sm text-slate-800 border-b border-slate-300 pb-1.5 flex items-center gap-1.5 pt-4">
                  <Clock className="w-5 h-5 text-amber-500" />
                  กลุ่มนักศึกษาสมัครที่ "ตารางคาบเกี่ยว / แย่งเวลาบางวัน" (Overlapping Match)
                </h4>

                <div className="mt-3.5 space-y-4">
                  {sortedApplicants.overlaps.length === 0 ? (
                    <div className="rounded-[20px] border border-dashed border-slate-200 p-6 text-center bg-[#f0f4f8] shadow-inner">
                      <p className="text-xs font-bold text-slate-400">ไม่มีผู้รับสมัครที่ตรงเวลาแบบคาบเกี่ยว คิวว่างสมบูรณ์แบบครองแทนหมดค่ะ!</p>
                    </div>
                  ) : (
                    sortedApplicants.overlaps.map(app => {
                      const astJob = jobs.find(j => j.id === app.jobId);
                      
                      return (
                        <div key={app.id} className="bg-[#f0f4f8] rounded-[24px] p-4.5 shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] border border-white/40 space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="font-black text-slate-800 text-sm flex items-center gap-1">{app.studentName}</h5>
                              <p className="text-[10px] text-slate-500 font-bold">ยื่นตกลงงาน: {app.jobTitle}</p>
                            </div>
                            
                            <div>
                              <Badge3D colorKey="warning" className="text-[9px]">⚠️ เวลาทับซ้อนบางคาบเรียน</Badge3D>
                            </div>
                          </div>

                          <div className="bg-amber-100/35 p-2.5 border border-amber-200/50 rounded-xl text-xs space-y-1">
                            <div><strong>ทักษะน้อง:</strong> {app.studentSkills.join(', ')}</div>
                            <div className="text-[10px] leading-tight text-amber-900">
                              * คำอธิบาย: ตารางเรียนวิชาบังคับของคุรุชนบางวันในสัปดาห์ทับกับตารางงานของร้าน แต่อาจสามารถเลือกตกลงนัดสัมภาษณ์แชทเพื่อสอบถามสลับกะทำแทนกันได้ค่ะ
                            </div>
                          </div>

                          <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-300">
                            <span className="text-[10px] text-slate-500 font-bold">สถานะ: {app.status}</span>
                            
                            <div className="flex items-center gap-1">
                              <Button3D
                                onClick={() => setActiveChatAppId(app.id)}
                                colorKey="indigo"
                                className="text-[9px] py-1 px-2.5"
                              >
                                คุยทางแชท 💬
                              </Button3D>

                              {app.status === 'pending' && (
                                <Button3D
                                  onClick={() => onUpdateApplicationStatus(app.id, 'accepted')}
                                  colorKey="success"
                                  className="text-[9px] py-1 px-2.5"
                                >
                                  รับเข้าทำงาน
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
            </div>

            {/* In-app live chat Room (Duplicated nicely from student for full reciprocity) */}
            <div className="bg-[#f0f4f8] rounded-[28px] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40 flex flex-col h-[520px] overflow-hidden col-span-1">
              <div className="bg-gradient-to-r from-[#74ebd5] to-[#9faced] p-4 text-slate-800 flex justify-between items-center shadow-sm">
                <div>
                  <h4 className="font-extrabold text-sm flex items-center gap-1.5 text-slate-800">
                    <MessageSquare className="w-4 h-4 text-slate-800" /> 
                    {employerActiveChatApp ? `สนทนา: เมมเบอร์ ${employerActiveChatApp.studentName.split(' ')[0]}` : 'ห้องส่งสารผู้ประกอบการ'}
                  </h4>
                  <p className="text-[10px] text-slate-600 font-medium">
                    {employerActiveChatApp ? `สายสุนทร: ${employerActiveChatApp.jobTitle}` : 'เลือกแอปนักศึกษาเพื่อพูดคุยสิทธิประโยชน์'}
                  </p>
                </div>
                {activeChatAppId && (
                  <button onClick={() => setActiveChatAppId(null)} className="text-slate-600 hover:text-slate-900 p-1 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex-1 p-3 overflow-y-auto space-y-3.5">
                {!activeChatAppId ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                    <HeartHandshake className="w-10 h-10 mb-2 opacity-40 text-slate-900" />
                    <p className="text-xs font-bold">คลิกที่ปุ่มแชทติดกับชื่อผู้สมัครเพื่อเริ่มส่งข้อความ</p>
                    <p className="text-[10px] text-slate-400 mt-1">คุณสามารถตกลงเงื่อนไข แบ่งกะทำงาน เช็คความตรงเวลา และส่งตำแหน่งจดจำร้านค้าได้ทันที</p>
                  </div>
                ) : employerChatMessages.length === 0 ? (
                  <div className="text-center text-[11px] text-slate-400 p-4">น้องรอสายคุยของคุณอยู่ค่ะ พิมพ์ทักทายน้อง เช่น "สวัสดีครับน้อง ยินดีต้อนรับเข้าสู่งานพาร์ทไทม์"</div>
                ) : (
                  employerChatMessages.map((m) => {
                    const isMe = m.senderId === employer.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div className="text-[9px] font-bold text-slate-400 mb-0.5">
                          {isMe ? 'คุณ (ร้านค้าผู้ว่าจ้าง)' : m.senderRole === 'admin' ? 'มหาวิทยาลัย' : m.senderRole}
                        </div>
                        <div className={`max-w-[85%] rounded-2xl p-2.5 text-xs font-medium border-2 border-slate-900 ${
                          isMe ? 'bg-[#C2E9FB] rounded-tr-none' : 'bg-white rounded-tl-none'
                        } shadow-[2px_2px_0px_0px_#0f172a]`}>
                          {m.type === 'location' ? (
                            <div className="space-y-1.5">
                              <span className="flex items-center gap-1.5 text-blue-600 font-extrabold underline">
                                📍 แผนที่ปักหมุดหน้าร้าน:
                              </span>
                              <p className="font-mono text-[9px] text-slate-800 bg-white p-1 border border-slate-300 rounded leading-tight">
                                {m.attachmentUrl}
                              </p>
                            </div>
                          ) : m.type === 'image' ? (
                            <div className="space-y-1.5">
                              <img src={m.attachmentUrl} alt="chat-pic" className="rounded-lg max-w-full border-2 border-[#1a1a1a]" />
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

              {activeChatAppId && (
                <div className="p-3 bg-[#f0f4f8] border-t border-slate-300 flex gap-2 rounded-b-[24px]">
                  <input
                    type="text"
                    placeholder="พิมพ์คุยกับน้อง ตกลงเวลานัดสัมภาษณ์..."
                    value={chatInputValue}
                    onChange={(e) => setChatInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleEmployerSendMsg()}
                    className={`${INPUT_3D_STYLE} flex-1 py-1 px-3 text-xs`}
                  />
                  <button
                    onClick={handleEmployerSendMsg}
                    className="bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-800 p-2 rounded-xl active:scale-95 cursor-pointer flex items-center justify-center shadow-sm"
                  >
                    <Send className="w-4 h-4 text-slate-800" />
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* Student Evaluation Overlay */}
          {evaluatingAppId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm">
              <div className="bg-[#f0f4f8] rounded-[28px] p-6 max-w-md w-full shadow-[20px_20px_40px_rgba(0,0,0,0.15)] border border-white/40 space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-extrabold text-[#4a5568] text-base">📊 ประเมินผลงานและทักษะความรับผิดชอบนักศึกษา</h4>
                  <button onClick={() => setEvaluatingAppId(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">ระดับความรับผิดชอบ และตรงต่อเวลา (1-5 ดาว)</label>
                    <div className="bg-[#f0f4f8] p-2 border border-slate-200/60 rounded-xl inline-block shadow-inner">
                      <StarRating rating={studentRatingStars} onRatingChange={setStudentRatingStars} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">เขียนรีวิวติชมพัฒนาการ (เช่น มาก่อนเวลา ขยัน ไม่เบี้ยวนัด)</label>
                    <textarea
                      value={studentReviewComment}
                      onChange={(e) => setStudentReviewComment(e.target.value)}
                      placeholder="เขียนสั้นๆ เช่น น้องกิตติภพตั้งใจมาก ยิ้มแย้มต้อนรับลูกค้า เรียนรู้งานคิดเงินโพสไว และไม่มีประวัติเบี้ยวนัดเลยค่ะ ขอบใจมากนะ"
                      className="w-full h-24 bg-[#f0f4f8] rounded-[16px] p-3 font-medium outline-none shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] focus:ring-2 focus:ring-[#74ebd5]/50 transition-all text-[#4a5568] text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2 text-xs">
                    <Button3D onClick={() => setEvaluatingAppId(null)} colorKey="light">ยกเลิก</Button3D>
                    <Button3D onClick={handleSaveStudentRating} colorKey="success">บันทึกรีวิวน้อง 🌟</Button3D>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
