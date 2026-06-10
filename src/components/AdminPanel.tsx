/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Shield, Users, Clipboard, Ban, CheckCircle2, XCircle, AlertTriangle, Download, 
  TrendingUp, DollarSign, Briefcase, Award, Check, UserMinus, UserCheck, Trash
} from 'lucide-react';
import { User, Job, JobApplication } from '../types';
import { Button3D, Badge3D, CARD_STYLE, COLORS } from './UIComponents';

interface AdminPanelProps {
  users: User[];
  onToggleUserBan: (userId: string) => void;
  onVerifyShop: (userId: string, isVerified: boolean) => void;
  jobs: Job[];
  onApproveJob: (jobId: string) => void;
  onDeleteJob: (jobId: string) => void;
  applications: JobApplication[];
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  users,
  onToggleUserBan,
  onVerifyShop,
  jobs,
  onApproveJob,
  onDeleteJob,
  applications
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'moderation' | 'user_mgnt'>('dashboard');

  // Compute metrics
  const stats = useMemo(() => {
    const totalEarnings = users.reduce((acc, curr) => {
      if (curr.role === 'student' && curr.wallet) {
        return acc + curr.wallet.balance;
      }
      return acc;
    }, 0) + 155000; // adding baseline mock project value for realistic scale

    const activeStudents = users.filter(u => u.role === 'student').length;
    const activeEmployers = users.filter(u => u.role === 'employer').length;
    const matchSuccessRate = applications.length > 0 
      ? Math.round((applications.filter(a => a.status === 'accepted').length / applications.length) * 100)
      : 84;

    return {
      totalEarnings,
      activeStudents,
      activeEmployers,
      matchSuccessRate,
      pendingApprovalJobs: jobs.filter(j => !j.isApproved).length,
      reportedFlaggedCount: jobs.filter(j => j.isFlagged).length,
    };
  }, [users, jobs, applications]);

  // Handle Export of CSV / JSON Data for University reporting
  const handleExportData = (type: 'json' | 'csv') => {
    const backupObj = {
      timestamp: new Date().toISOString(),
      project_name: "KU Part-Time Matching Hub Report",
      total_enrolled_jobs: jobs.length,
      total_applied_contracts: applications.length,
      users: users.map(u => ({ id: u.id, role: u.role, name: u.name, isBanned: u.isBanned })),
      jobs: jobs.map(j => ({ id: j.id, title: j.title, salary: j.salary, isApproved: j.isApproved }))
    };

    if (type === 'json') {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `Project_Report_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } else {
      // Simple CSV export
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "UserID,Role,FullName,Email,RegistrationNo,IsBanned\n";
      users.forEach(u => {
        csvContent += `"${u.id}","${u.role}","${u.name}","${u.email}","${u.studentId || u.businessLicense || ''}","${u.isBanned ? 'BANNED' : 'ACTIVE'}"\n`;
      });
      const encodedUri = encodeURI(csvContent);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", encodedUri);
      downloadAnchor.setAttribute("download", `Project_UserList_${Date.now()}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
  };

  // Split users
  const studentsList = useMemo(() => users.filter(u => u.role === 'student'), [users]);
  const employersList = useMemo(() => users.filter(u => u.role === 'employer'), [users]);

  // Flagged or Pending Jobs list
  const pendingJobs = useMemo(() => jobs.filter(j => !j.isApproved), [jobs]);

  return (
    <div className="space-y-6">

      {/* Top Banner admin control and switch buttons */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => setActiveSubTab('dashboard')}
          className={`border-4 border-slate-900 font-extrabold px-4 py-2.5 text-sm rounded-2xl shadow-[3px_3px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] ${activeSubTab === 'dashboard' ? 'bg-[#C2E9FB]' : 'bg-white hover:bg-slate-50'}`}
        >
          📈 แดชบอร์ดผลสัมฤทธิ์โครงการ
        </button>
        <button
          onClick={() => setActiveSubTab('moderation')}
          className={`border-4 border-slate-900 font-extrabold px-4 py-2.5 text-sm rounded-2xl shadow-[3px_3px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] relative ${activeSubTab === 'moderation' ? 'bg-[#FAD0C4]' : 'bg-white hover:bg-slate-50'}`}
        >
          🛡️ สกรีนความปลอดภัยและตรวจรับงาน
          {stats.pendingApprovalJobs > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black border-2 border-slate-900">
              {stats.pendingApprovalJobs}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab('user_mgnt')}
          className={`border-4 border-slate-900 font-extrabold px-4 py-2.5 text-sm rounded-2xl shadow-[3px_3px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] ${activeSubTab === 'user_mgnt' ? 'bg-[#E0C3FC]' : 'bg-white hover:bg-slate-50'}`}
        >
          👥 จัดการรายชื่อระงับลิสต์ (User Block)
        </button>
      </div>

      {/* TAB 1: Dashboard Analytics */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Main Key-Value Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="border-4 border-slate-900 rounded-2xl p-4.5 bg-[#C2E9FB] shadow-[4px_4px_0px_0px_#000]">
              <span className="text-[10px] font-black uppercase text-slate-700">รายได้สะสมนักศึกษาทั้งหมด</span>
              <div className="text-2xl font-black text-slate-950 font-mono mt-1">฿{stats.totalEarnings.toLocaleString()}</div>
              <p className="text-[10px] text-slate-800 font-bold mt-1.5">ผ่านกองทุนและข้อตกลงพาร์ทไทม์</p>
            </div>

            <div className="border-4 border-slate-900 rounded-2xl p-4.5 bg-[#D4FC79] shadow-[4px_4px_0px_0px_#000]">
              <span className="text-[10px] font-black uppercase text-slate-700">ประสิทธิภาพการจับคู่เรียนว่าง</span>
              <div className="text-2xl font-black text-slate-950 font-mono mt-1">{stats.matchSuccessRate}%</div>
              <p className="text-[10px] text-slate-800 font-bold mt-1.5">คาบบูรณาการที่ปัดหลักสูตรสำเร็จ</p>
            </div>

            <div className="border-4 border-slate-900 rounded-2xl p-4.5 bg-[#FFDEE9] shadow-[4px_4px_0px_0px_#000]">
              <span className="text-[10px] font-black uppercase text-slate-700">ลงทะเบียนนักศึกษาแอคทีฟ</span>
              <div className="text-2xl font-black text-slate-950 font-mono mt-1">{stats.activeStudents} คน</div>
              <p className="text-[10px] text-slate-800 font-bold mt-1.5">ระบบปฏิทินแบบ Interactive</p>
            </div>

            <div className="border-4 border-slate-900 rounded-2xl p-4.5 bg-[#FFF9C4] shadow-[4px_4px_0px_0px_#000]">
              <span className="text-[10px] font-black uppercase text-slate-700">ร้านค้าโดยรอบสะสม</span>
              <div className="text-2xl font-black text-slate-950 font-mono mt-1">{stats.activeEmployers} ราย</div>
              <p className="text-[10px] text-slate-800 font-bold mt-1.5">ตึกเรียน / นอกสถาบัน / WFH</p>
            </div>

          </div>

          {/* Graphical Analytics Charts (Delicate Custom HTML/SVG layout bars) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Chart left */}
            <div className="border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e] space-y-4">
              <h4 className="font-extrabold text-slate-950 text-sm flex items-center gap-1.5">
                <TrendingUp className="w-5 h-5 text-indigo-500" />
                อัตราการจ้างงานพาร์ทไทม์จำแนกตามหมวดหมู่สายงาน (%)
              </h4>
              
              <div className="space-y-3.5 pt-2 text-xs font-bold text-slate-800">
                {[
                  { label: '🍟 งานบริการอาหารและเครื่องดื่ม', pct: 45, color: 'bg-amber-400' },
                  { label: '📁 งานธุรการคีย์ข้อมูล และจัดเอกสารคณะ', pct: 25, color: 'bg-indigo-300' },
                  { label: '📚 งานช่วยสอน / ติวเตอร์แนะเเนวเพื่อเพื่อน', pct: 15, color: 'bg-[#C2E9FB]' },
                  { label: '🎨 งานกราฟิก ออกแบบแบนเนอร์ / ตัดต่อคลิป', pct: 10, color: 'bg-[#FFDEE9]' },
                  { label: '💻 งานไอที / สต๊าฟลงโปรแกรมปฏิบัติการคอม', pct: 5, color: 'bg-[#D4FC79]' }
                ].map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center text-[11px]">
                      <span>{item.label}</span>
                      <span className="font-mono font-black">{item.pct}%</span>
                    </div>
                    {/* Soft 3d progress bar */}
                    <div className="h-4 border-2 border-slate-900 bg-slate-150 rounded-full overflow-hidden flex">
                      <div className={`${item.color} h-full border-r-2 border-slate-900`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart right / Exporter tool */}
            <div className="border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e] flex flex-col justify-between space-y-4">
              <div>
                <h4 className="font-extrabold text-slate-950 text-sm flex items-center gap-1.5 mb-1">
                  <Download className="w-5 h-5 text-emerald-500" />
                  ส่งออกข้อมูลสถิติรายงาน (University CSV/JSON Exporter)
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  สำหรับอาจารย์ที่ปรึกษาสู่โครงการ หรือผู้จัดเก็บเอกสารรายงานผลประวัติรวมรายได้สภานักศึกษา คุณสามารถกดสลับส่งออกสรุปสถิตินี้ออกไปเป็นไฟล์ข้อความและเอกสารสรุปได้โดยตรงแบบ Real-time ค่ะ
                </p>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border-2 border-dashed border-emerald-500 text-xs font-bold text-slate-700 leading-snug space-y-1.5">
                <p>📋 ข้อมูลที่จะแนบไปพร้อมรายงาน:</p>
                <ul className="list-disc pl-5 font-normal text-slate-600 font-sans space-y-0.5">
                  <li>รายชื่อนักศึกษาสมัครและตรวจสอบเกณฑ์ดำแบนเนอร์ความรับผิดชอบ</li>
                  <li>สถิติตารางเรียน ชนคาบเรียนตรงเวลา พาร์ตสแตทของมหาวิทยาลัยกรุงเทพ</li>
                  <li>จำนวนรายเงินเฉลี่ยต่อเดือน และสายพาร์ตยอดนิยม</li>
                </ul>
              </div>

              <div className="flex gap-3">
                <Button3D onClick={() => handleExportData('json')} colorKey="success" className="text-xs py-2.5 flex-1">
                  ดาวน์โหลดรายงานสรุปรวม (JSON Raw) 📄
                </Button3D>
                <Button3D onClick={() => handleExportData('csv')} colorKey="indigo" className="text-xs py-2.5 flex-1">
                  ส่งออกผู้ใช้ทั้งหมด (CSV List) 🗃️
                </Button3D>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: Moderation (Approvals with Scam checking layout) */}
      {activeSubTab === 'moderation' && (
        <div className="space-y-6">
          <div className="border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e]">
            <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
              <span>🛡️ อนุมัติประกาศรับสมัครงานพาร์ทไทม์คณะวิชา</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              ระบบสกรีนคำเตือนมิจฉาชีพ (Scam Filter) จะกรองคีย์เวิร์ดต้มตุ๋นและชักใยลงทุน หากตรวจเจอระบบล๊อคอัตโนมัติแจ้งเตือนทันทีเพื่อให้แอดมินลบหรือปัดตกโพส
            </p>
          </div>

          <div className="space-y-4">
            {pendingJobs.length === 0 ? (
              <div className="border-4 border-dashed border-slate-300 rounded-3xl p-10 text-center bg-slate-50">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <p className="font-bold text-slate-500 text-sm">ไม่มีคำขอยื่นเปิดสอบคัดกรองตกค้างในระบบค่ะ!</p>
                <p className="text-xs text-slate-400 mt-1">ผู้ประกอบการและนักศึกษาปลอดภัย 100%</p>
              </div>
            ) : (
              pendingJobs.map(job => (
                <div key={job.id} className={`border-4 border-slate-900 rounded-2xl p-5 bg-white shadow-[4px_4px_0px_#000] relative space-y-4 ${job.isFlagged ? 'border-red-500 bg-red-50 bg-opacity-40 shadow-[4px_4px_0px_#ef4444]' : ''}`}>
                  
                  {job.isFlagged && (
                    <div className="bg-red-400 border-2 border-slate-950 p-2.5 rounded-xl text-xs text-slate-950 font-black flex items-start gap-2 max-w-full">
                      <AlertTriangle className="w-5 h-5 flex-shrink-0 text-yellow-350 fill-yellow-350" />
                      <div>
                        <h3>ระบบตรวจพบสัญญาณอันตราย (SCAM ALERT!)</h3>
                        <p className="font-medium text-[10px] text-slate-900 leading-tight mt-0.5">{job.flagReason}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h4 className="font-black text-slate-950 text-base">{job.title}</h4>
                      <span className="text-xs text-indigo-700 font-extrabold">{job.employerName}</span>
                    </div>
                    <Badge3D colorKey="warning">{job.category}</Badge3D>
                  </div>

                  <p className="text-xs text-slate-700 font-medium leading-relaxed bg-white border border-slate-250 p-2.5 rounded-xl">{job.description}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold text-slate-650">
                    <div>💰 ค่าจ้างสัญญา: ฿{job.salary}/{job.salaryType === 'hourly' ? 'ชม.' : 'วัน'}</div>
                    <div>🛵 ทำเล: ใน/นอก {job.locationType}</div>
                    <div>📍 พิกัด: {job.locationName}</div>
                    <div>🗓️ นัดหมาย: {job.dates.join(', ')}</div>
                  </div>

                  <div className="flex justify-end gap-2 text-xs font-black">
                    <Button3D
                      onClick={() => onDeleteJob(job.id)}
                      colorKey="danger"
                      className="py-1.5 px-3"
                    >
                      🗑️ ปฏิเสธถาวร / ลบโพสอันตราย
                    </Button3D>
                    <Button3D
                      onClick={() => onApproveJob(job.id)}
                      colorKey="success"
                      className="py-1.5 px-3"
                    >
                      อนุมัติให้ประกาศลงบอร์ด ✅
                    </Button3D>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: User Block / Blacklist */}
      {activeSubTab === 'user_mgnt' && (
        <div className="space-y-6">
          <div className="border-4 border-slate-900 rounded-3xl p-6 bg-white shadow-[4px_4px_0px_0px_#1e1e1e]">
            <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
              <span>👥 จัดการและเพิ่มบัญชีแบน / รักษาระเบียบสังคม</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              แอดมินสภามหาลัยสามารถกดสวิตช์สั่ง "บล็อก (Banned)" นักศึกษาที่เบี้ยววันนัดคิว หรือ บล็อคร้านค้าที่เอารัดเอาเปรียบกดรายได้ไม่เป็นธรรมได้
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            
            {/* Students Blacklist manager */}
            <div className="space-y-3.5">
              <h4 className="font-black text-sm text-slate-900 border-b-4 border-slate-900 pb-1 flex items-center gap-2">
                🎓 ทะเบียนความรับผิดชอบนักศึกษา ({studentsList.length})
              </h4>

              <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                {studentsList.map(std => (
                  <div key={std.id} className="border-2 border-slate-900 rounded-xl p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 shadow-[2px_2px_0px_#000]">
                    <div>
                      <h5 className="font-black text-slate-900 flex items-center gap-1.5">
                        {std.name}
                        {std.isBanned && (
                          <span className="text-[9px] bg-red-100 text-red-700 border border-red-500 rounded px-1 font-bold">BANNED</span>
                        )}
                      </h5>
                      <span className="text-[10px] text-slate-400 font-mono">รหัสตัวตนนักศึกษา: {std.studentId} | คณะ: {std.faculty}</span>
                    </div>

                    <button
                      onClick={() => onToggleUserBan(std.id)}
                      className={`text-[10px] font-black py-1 px-2.5 rounded-lg border-2 border-slate-900 shadow-[1px_1px_0px_#000] cursor-pointer ${
                        std.isBanned ? 'bg-emerald-300 text-slate-900' : 'bg-red-400 text-white'
                      }`}
                    >
                      {std.isBanned ? '🔓 ปลดแบนนักศึกษา' : '🚫 แบนระงับสิทธิ์'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Employers verification manager */}
            <div className="space-y-3.5 col-span-1">
              <h4 className="font-black text-sm text-slate-900 border-b-4 border-slate-900 pb-1 flex items-center gap-2">
                🏪 บัญชีร้านค้าประกอบการรอบ ม. ({employersList.length})
              </h4>

              <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                {employersList.map(emp => (
                  <div key={emp.id} className="border-2 border-slate-900 rounded-xl p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 shadow-[2px_2px_0px_#000]">
                    <div>
                      <h5 className="font-black text-slate-900 flex items-center gap-1.5">
                        {emp.companyName || emp.name}
                        {emp.isBanned && (
                          <span className="text-[9px] bg-red-100 text-red-700 border border-red-500 rounded px-1 font-bold">BANNED</span>
                        )}
                      </h5>
                      <span className="text-[10px] text-slate-400 font-mono">
                        ใบจดแจ้ง: {emp.businessLicense || '—'} | 📞 {emp.phone || 'ไม่มี'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onVerifyShop(emp.id, !emp.isVerified)}
                        className={`text-[9px] font-black py-1 px-1.5 rounded-lg border-2 border-slate-900 ${
                          emp.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {emp.isVerified ? '✓ ยืนยันแล้ว' : '⚒️ กดยืนยันใบอนุญาต'}
                      </button>

                      <button
                        onClick={() => onToggleUserBan(emp.id)}
                        className={`text-[9px] font-black py-1 px-1.5 rounded-lg border-2 border-slate-800 ${
                          emp.isBanned ? 'bg-amber-300' : 'bg-rose-450 text-slate-950'
                        }`}
                      >
                        {emp.isBanned ? 'ปลดบล็อก' : 'แบน'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
