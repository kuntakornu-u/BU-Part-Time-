/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Briefcase, GraduationCap, Building2, ShieldAlert, LogIn, Users, PlusCircle, 
  MapPin, Bell, Info, Moon, Sun, Sparkles, Heart, RefreshCw, XCircle, Ban
} from 'lucide-react';
import { User, Job, JobApplication, ChatMessage } from './types';
import { INITIAL_USERS, INITIAL_JOBS, INITIAL_APPLICATIONS, INITIAL_MESSAGES } from './mockData';
import { StudentPanel } from './components/StudentPanel';
import { EmployerPanel } from './components/EmployerPanel';
import { AdminPanel } from './components/AdminPanel';
import { Button3D, Badge3D, ToastNotification, Notification, COLORS, BUTTON_3D_STYLE } from './components/UIComponents';

// --- Firebase Imports ---
import { 
  collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, getDocFromServer, writeBatch 
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

export default function App() {
  // Global states load from local storage
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('pt_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [jobs, setJobs] = useState<Job[]>(() => {
    const saved = localStorage.getItem('pt_jobs');
    return saved ? JSON.parse(saved) : INITIAL_JOBS;
  });

  const [applications, setApplications] = useState<JobApplication[]>(() => {
    const saved = localStorage.getItem('pt_apps');
    return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('pt_chats');
    return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
  });

  const [isExamWeek, setIsExamWeek] = useState<boolean>(() => {
    const saved = localStorage.getItem('pt_exams_mod');
    return saved ? JSON.parse(saved) === 'true' : false;
  });

  // Current session roles manager
  const [currentUserId, setCurrentUserId] = useState<string>('student_1');
  const [notificationQueue, setNotificationQueue] = useState<Notification[]>([]);

  // Simulation signup forms
  const [showSignupSim, setShowSignupSim] = useState(false);
  const [newRole, setNewRole] = useState<'student' | 'employer'>('student');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [newPhone, setNewPhone] = useState('');

  // Firebase status variables
  const [isFirebaseSyncing, setIsFirebaseSyncing] = useState<boolean>(true);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  // Sync to local storage for caching
  useEffect(() => {
    localStorage.setItem('pt_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('pt_jobs', JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem('pt_apps', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem('pt_chats', JSON.stringify(chatMessages));
  }, [chatMessages]);

  useEffect(() => {
    localStorage.setItem('pt_exams_mod', isExamWeek ? 'true' : 'false');
  }, [isExamWeek]);

  // Toast notifier trigger
  const addToast = (title: string, message: string, type: Notification['type'] = 'info') => {
    const newToast: Notification = {
      id: `toast_${Date.now()}`,
      title,
      message,
      type,
      time: 'เมื่อสักครู่'
    };
    setNotificationQueue(prev => [newToast, ...prev]);
  };

  const handleCloseToast = (id: string) => {
    setNotificationQueue(prev => prev.filter(t => t.id !== id));
  };

  // Find active logged-in user obj
  const currentUser = users.find(u => u.id === currentUserId) || users[0];

  // --- Firebase Real-time Synchronization & Seeding ---
  useEffect(() => {
    async function initializeFirebase() {
      try {
        setIsFirebaseSyncing(true);
        // Test connection
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (e) {
          console.log("Firebase connection test complete.");
        }

        // 1. Sync & Seed Users
        const usersSnap = await getDocs(collection(db, 'users'));
        if (usersSnap.empty) {
          console.log("Seeding INITIAL_USERS to Firestore...");
          const batch = writeBatch(db);
          INITIAL_USERS.forEach((usr) => {
            batch.set(doc(db, 'users', usr.id), usr);
          });
          await batch.commit();
        }

        // 2. Sync & Seed Jobs
        const jobsSnap = await getDocs(collection(db, 'jobs'));
        if (jobsSnap.empty) {
          console.log("Seeding INITIAL_JOBS to Firestore...");
          const batch = writeBatch(db);
          INITIAL_JOBS.forEach((job) => {
            batch.set(doc(db, 'jobs', job.id), job);
          });
          await batch.commit();
        }

        // 3. Sync & Seed Applications
        const appsSnap = await getDocs(collection(db, 'applications'));
        if (appsSnap.empty) {
          console.log("Seeding INITIAL_APPLICATIONS to Firestore...");
          const batch = writeBatch(db);
          INITIAL_APPLICATIONS.forEach((app) => {
            batch.set(doc(db, 'applications', app.id), app);
          });
          await batch.commit();
        }

        // 4. Sync & Seed Messages
        const msgsSnap = await getDocs(collection(db, 'chatMessages'));
        if (msgsSnap.empty) {
          console.log("Seeding INITIAL_MESSAGES to Firestore...");
          const batch = writeBatch(db);
          INITIAL_MESSAGES.forEach((msg) => {
            batch.set(doc(db, 'chatMessages', msg.id), msg);
          });
          await batch.commit();
        }

        setIsFirebaseSyncing(false);
      } catch (err: any) {
        console.error("Error seeding Firebase:", err);
        setFirebaseError(err.message || String(err));
        setIsFirebaseSyncing(false);
      }
    }

    initializeFirebase();
  }, []);

  // Listen for real-time updates from Firestore
  useEffect(() => {
    // Users Listener
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list: User[] = [];
      snapshot.forEach(d => list.push(d.data() as User));
      if (list.length > 0) {
        setUsers(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'users');
    });

    // Jobs Listener
    const unsubJobs = onSnapshot(collection(db, 'jobs'), (snapshot) => {
      const list: Job[] = [];
      snapshot.forEach(d => list.push(d.data() as Job));
      if (list.length > 0) {
        setJobs(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'jobs');
    });

    // Applications Listener
    const unsubApps = onSnapshot(collection(db, 'applications'), (snapshot) => {
      const list: JobApplication[] = [];
      snapshot.forEach(d => list.push(d.data() as JobApplication));
      list.sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
      setApplications(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'applications');
    });

    // ChatMessages Listener
    const unsubChats = onSnapshot(collection(db, 'chatMessages'), (snapshot) => {
      const list: ChatMessage[] = [];
      snapshot.forEach(d => list.push(d.data() as ChatMessage));
      list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      setChatMessages(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'chatMessages');
    });

    return () => {
      unsubUsers();
      unsubJobs();
      unsubApps();
      unsubChats();
    };
  }, []);

  // Helper actions

  // 1. Student applies to a job
  const handleApplyJob = async (jobId: string, matchQuality: 'perfect' | 'overlapping') => {
    if (currentUser.isBanned) {
      alert('🔒 ขออภัย บัญชีของคุณถูกระงับสิทธิ์การใช้งานเนื่องจากการเบี้ยวนัด โปรดติดต่อสโมสรนักศึกษาเพื่อยื่นพิจารณาปลดบล็อกค่ะ');
      return;
    }
    const targetJob = jobs.find(j => j.id === jobId);
    if (!targetJob) return;

    // Check if duplicate
    const duplicate = applications.find(a => a.studentId === currentUser.id && a.jobId === jobId);
    if (duplicate) {
      alert('คุณเคยสมัครงานนี้ไปแล้วค่ะ ติดตามสถานะได้ที่เมนูกล่องงานได้เลย!');
      return;
    }

    const newApp: JobApplication = {
      id: `app_${Date.now()}`,
      jobId,
      jobTitle: targetJob.title,
      employerId: targetJob.employerId,
      employerName: targetJob.employerName,
      salary: targetJob.salary,
      salaryType: targetJob.salaryType,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentEmail: currentUser.email,
      studentPhone: currentUser.phone,
      studentLineId: currentUser.lineId,
      studentSkills: currentUser.skills || [],
      status: 'pending',
      appliedAt: new Date().toISOString(),
      matchQuality,
    };

    try {
      await setDoc(doc(db, 'applications', newApp.id), newApp);
      addToast(
        '🚀 ส่งใบสมัครจัดลําดับเวลาสำเร็จ!',
        `ใบสมัครงาน "${targetJob.title}" ได้ส่งตรงไปยังระบบนายจ้างแล้ว ตารางเรียนของคุณตรงกับวันงานพอดีค่ะ`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `applications/${newApp.id}`);
    }
  };

  // 2. Student cancels application
  const handleCancelApplication = async (appId: string) => {
    try {
      await deleteDoc(doc(db, 'applications', appId));
      addToast('🗑️ ยกเลิกใบสมัครแล้ว', 'ระบบได้ดึงข้อมูลใบสมัครงานพาร์ทไทม์ออกจากระบบนายจ้างเรียบร้อยค่ะ', 'warning');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `applications/${appId}`);
    }
  };

  // 3. Any user sends a message
  const handleSendMessage = async (appId: string, text: string, type: ChatMessage['type'] = 'text', attachmentUrl?: string) => {
    const targetApp = applications.find(a => a.id === appId);
    if (!targetApp) return;

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      applicationId: appId,
      senderId: currentUser.id,
      senderRole: currentUser.role,
      text,
      timestamp: new Date().toISOString(),
      type,
      attachmentUrl
    };

    try {
      await setDoc(doc(db, 'chatMessages', newMsg.id), newMsg);
      if (currentUser.role === 'student') {
        addToast(
          '💬 ส่งข้อความเรียบร้อย',
          `ข้อความนัดคิวของคุณส่งไปยังร้าน "${targetApp.employerName.split(' ')[0]}" แล้ว`,
          'info'
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chatMessages/${newMsg.id}`);
    }
  };

  // 4. Rate Employer
  const handleRateEmployer = async (appId: string, rating: number, comment: string) => {
    const updatedApps = applications.map(a => {
      if (a.id === appId) {
        return {
          ...a,
          ratingGivenToEmployer: rating,
          reviewGivenToEmployer: comment
        };
      }
      return a;
    });

    const targetApp = updatedApps.find(a => a.id === appId);
    if (targetApp) {
      try {
        await setDoc(doc(db, 'applications', appId), targetApp);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `applications/${appId}`);
      }

      // update employer rating stars
      const emp = users.find(u => u.id === targetApp.employerId);
      if (emp) {
        const currentRating = emp.rating || 4.5;
        const newRating = Number(((currentRating + rating) / 2).toFixed(1));
        const updatedEmp = {
          ...emp,
          rating: newRating
        };
        try {
          await setDoc(doc(db, 'users', emp.id), updatedEmp);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${emp.id}`);
        }
      }
      addToast('🌟 บันทึกความคิดเห็นและการรีวิวผู้ประกอบการสำเร็จ!', `ขอบคุณที่ช่วยแนะเเนวความปลอดภัยให้นักศึกษาร่วมสถาบันค่ะ`, 'success');
    }
  };

  // 5. Rate Student
  const handleRateStudent = async (appId: string, rating: number, comment: string) => {
    const targetApp = applications.find(a => a.id === appId);
    if (targetApp) {
      const updatedApp = {
        ...targetApp,
        ratingGivenToStudent: rating,
        reviewGivenToStudent: comment
      };
      try {
        await setDoc(doc(db, 'applications', appId), updatedApp);
        addToast('🎉 ให้คะแนนและประเมินนักศึกษาสำเร็จเรียบร้อย!', `ขอบคุณสำหรับรายงานสถิติ และรางวัลความน่าเชื่อถือค่ะ`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `applications/${appId}`);
      }
    }
  };

  // 6. Create Job post
  const handleCreateJob = async (newJob: Job) => {
    try {
      await setDoc(doc(db, 'jobs', newJob.id), newJob);
      if (newJob.isApproved) {
        addToast('📢 ประกาศโพสต์งานเรียบร้อย!', `งาน "${newJob.title}" เผยแพร่สู่นักศึกษาเพื่อจับคู่เวลาเรียนว่างแล้วค่ะ`, 'success');
      } else {
        addToast('⚠️ กรอกใบสมัครรอดำเนินงานตรวจสอบภัยทางเครือข่าย', `ระบบสกรีนตรวจเจอคำล่อลวง ใบโพสต์อยู่ในคิวดำพิจารณาของแอดมินวิทยาภรณ์เพื่อความปลอดภัย`, 'warning');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `jobs/${newJob.id}`);
    }
  };

  // 7. Delete Job post
  const handleDeleteJob = async (jobId: string) => {
    try {
      await deleteDoc(doc(db, 'jobs', jobId));
      addToast('🗑️ ลบประกาศงานพาร์ทไทม์เรียบร้อย', 'ระบบนำรายการประกาศออกจากบอร์ดถาวรเรียบร้อยค่ะ', 'warning');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `jobs/${jobId}`);
    }

    // and remove associated applications from Firestore
    const assocApps = applications.filter(a => a.jobId === jobId);
    for (const app of assocApps) {
      try {
        await deleteDoc(doc(db, 'applications', app.id));
      } catch (error) {
        console.error("Error deleting job application:", error);
      }
    }
  };

  // 8. Update Job process status
  const handleUpdateJobStatus = async (jobId: string, status: Job['status']) => {
    const targetJob = jobs.find(j => j.id === jobId);
    if (targetJob) {
      const updatedJob = { ...targetJob, status };
      try {
        await setDoc(doc(db, 'jobs', jobId), updatedJob);
        addToast('⚡ อัปเดตขั้นตอนงานพาร์ตแล้ว', `สถานะถูกเปลี่ยนเป็นขั้นปฏิบัติการคืบหน้าอย่างสมบูรณ์ค่ะ`, 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `jobs/${jobId}`);
      }

      // If job status becomes completed, simulate paycheck auto-transfer into student's wallet
      if (status === 'completed') {
        const jobApps = applications.filter(a => a.jobId === jobId && a.status === 'accepted');
        for (const app of jobApps) {
          const u = users.find(usr => usr.id === app.studentId);
          if (u) {
            const currentWallet = u.wallet || { balance: 0, transactions: [] };
            const payAmount = app.salary;
            const newTx = {
              id: `tx_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              jobId,
              jobTitle: app.jobTitle,
              employerName: app.employerName,
              amount: payAmount,
              date: new Date().toLocaleDateString('en-CA'),
              type: 'income' as const
            };
            const updatedUser = {
              ...u,
              wallet: {
                balance: currentWallet.balance + payAmount,
                transactions: [newTx, ...currentWallet.transactions]
              }
            };
            try {
              await setDoc(doc(db, 'users', u.id), updatedUser);
              addToast(
                '💸 ค่าตอบแทนโอนเรียบร้อย!',
                `ระบบได้ทำการโอนอัตโนมัติ ฿${app.salary} เข้าสู่กระเป๋าเงินจำลอง Wallet ของน้อง ${app.studentName} เรียบร้อยค่ะ`,
                'success'
              );
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `users/${u.id}`);
            }
          }
        }
      }
    }
  };

  // 9. Employer updates student application Status
  const handleUpdateApplicationStatus = async (appId: string, status: JobApplication['status']) => {
    const target = applications.find(a => a.id === appId);
    if (target) {
      const updatedApp = { ...target, status };
      try {
        await setDoc(doc(db, 'applications', appId), updatedApp);

        if (status === 'interview') {
          addToast(
            '💬 เรียกสัมภาษณ์เข้าแชท!',
            `ยินดีด้วย! ร้านค้า "${target.employerName.split(' ')[0]}" ได้เปิดกรอบสัมภาษณ์พูดคุยกับน้อง ${target.studentName} แล้ว คลิกแชทด่วน!`,
            'info'
          );
        } else if (status === 'accepted') {
          addToast(
            '✅ ตกลงรับเข้าปฏิบัติงานพาร์ทไทม์สำเร็จ!',
            `ยินดีด้วยแบบคู่ค้า! น้อง ${target.studentName} ได้รับคัดเลือกสแตนด์บายทำงานแล้ว สัญญาและการประเมินกำลังรอการเริ่มตารางงานค่ะ`,
            'success'
          );

          // increment filled counter inside jobs
          const jobObj = jobs.find(j => j.id === target.jobId);
          if (jobObj) {
            const updatedJob = {
              ...jobObj,
              slotsFilled: Math.min(jobObj.slotsRequired, jobObj.slotsFilled + 1)
            };
            try {
              await setDoc(doc(db, 'jobs', target.jobId), updatedJob);
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `jobs/${target.jobId}`);
            }
          }
        } else if (status === 'rejected') {
          addToast(
            '❌ จัดเก็บตกคัดกรองโปรไฟล์',
            `ปฏิเสธกระพริบใบสมัครของน้อง ${target.studentName} เรียบร้อยเพื่อความโปร่งใส`,
            'danger'
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `applications/${appId}`);
      }
    }
  };

  // 10. Update student object profile
  const handleUpdateStudent = async (updatedUser: User) => {
    try {
      await setDoc(doc(db, 'users', updatedUser.id), updatedUser);
      addToast('💾 บันทึกโปรไฟล์คุณสำเร็จแล้ว', 'ประวัติ ทักษะ และระบบตารางเรียน Calendar ประมวลปะทะเพื่อการจับคู่ที่ดียิ่งขึ้น!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${updatedUser.id}`);
    }
  };

  // 11. Admin bans/unbans a user
  const handleToggleUserBan = async (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser) {
      const updatedUser = {
        ...targetUser,
        isBanned: !targetUser.isBanned
      };
      try {
        await setDoc(doc(db, 'users', userId), updatedUser);
        addToast(
          '🛡️ รักษากฎระเบียบสังคมสำเร็จ',
          `สถานะสิทธิ์เข้าใช้งานของ "${targetUser.name}" ถูกสลับแบน/ระงับลิสต์เพื่อการเรียนที่ปลอดภัยเรียบร้อยค่ะ`,
          'info'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
      }
    }
  };

  // 12. Admin approves a shop as verified
  const handleVerifyShop = async (userId: string, isVerified: boolean) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser) {
      const updatedUser = {
        ...targetUser,
        isVerified
      };
      try {
        await setDoc(doc(db, 'users', userId), updatedUser);
        addToast(
          '🏪 จัดแต่งสถานะใบอนุญาตผู้ว่าจ้าง',
          `ร้านค้า "${targetUser.companyName || targetUser.name}" ได้สิทธิ์ตรวจสอบธุรกิจได้รับการรับรอง ${isVerified ? 'อนุมัติเรียบร้อย 🟢' : 'ถอนคืนเรียบร้อย ⚪'}`,
          'info'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
      }
    }
  };

  // 13. Admin approves a flagged job post
  const handleApproveJob = async (jobId: string) => {
    const targetJob = jobs.find(j => j.id === jobId);
    if (targetJob) {
      const updatedJob = {
        ...targetJob,
        isApproved: true,
        isFlagged: false
      };
      try {
        await setDoc(doc(db, 'jobs', jobId), updatedJob);
        addToast('✅ อนุมัติประกาศลงบอร์ดพาร์ทไทม์แล้ว', 'ประเมินแล้ว ข้อความไม่มีลักษณะต้มตุ๋นหรือกดราคาเกินจริง เผยแพร่สู่สาธารณะเรียบร้อยค่ะ', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `jobs/${jobId}`);
      }
    }
  };

  // 14. Simulation Registration SignUp
  const handleSignupSimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPhone.trim()) return;

    const newId = `${newRole}_${Date.now()}`;
    const newUserObj: User = {
      id: newId,
      role: newRole,
      name: newName,
      email: newEmail,
      phone: newPhone,
      lineId: `line_${newName.split(' ')[0]}`,
      isBanned: false,
      ...(newRole === 'student' ? {
        studentId: newStudentId || `16507${Math.floor(1000 + Math.random() * 9000)}`,
        faculty: 'เทคโนโลยีสารสนเทศและนวัตกรรม',
        major: 'วิทยาการคอมพิวเตอร์',
        year: 1,
        skills: ['ตรงต่อเวลา', 'ใช้คอมได้', 'Canva'],
        experience: 'นิสิตใหม่สนใจหารายได้แบ่งเบาภาระครอบครัว',
        bankAccount: { bankName: 'กสิกรไทย', accountNumber: '111-2-22222-3', promptPay: newPhone },
        availability: {
          'Saturday': ['morning', 'afternoon', 'evening'],
          'Sunday': ['morning', 'afternoon', 'evening'],
        },
        wallet: { balance: 0, transactions: [] }
      } : {
        companyName: `${newName} พาร์เนอร์ช็อป`,
        businessLicense: `RETAIL-${Math.floor(10000 + Math.random() * 90000)}`,
        isVerified: false,
        rating: 5.0
      })
    };

    try {
      await setDoc(doc(db, 'users', newUserObj.id), newUserObj);
      setCurrentUserId(newId);
      setShowSignupSim(false);
      
      // reset forms
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewStudentId('');

      addToast(
        '🎉 ยินดีต้อนรับสู่สังคมพาร์ทไทม์สำเร็จ!',
        `บัญชี ${newRole === 'student' ? 'นักศึกษาใหม่' : 'ผู้ว่าจ้างใหม่'} ของคุณถูกสมัครสแกนและล็อกอินเข้าพอร์ตปฏิบัติการเรียบร้อยค่ะ`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${newUserObj.id}`);
    }
  };

  // Helper resetting DB back to default mock
  const handleResetDatabase = async () => {
    if (confirm('⚠️ คุณต้องการล้างความจำบอร์ดประวัติในเบราว์เซอร์ และคืนค่าเริ่มต้นของมหาวิทยาลัยกรุงเทพใช่หรือไม่?')) {
      localStorage.clear();
      setIsExamWeek(false);
      setCurrentUserId('student_1');

      try {
        const batch = writeBatch(db);
        INITIAL_USERS.forEach((usr) => {
          batch.set(doc(db, 'users', usr.id), usr);
        });
        INITIAL_JOBS.forEach((job) => {
          batch.set(doc(db, 'jobs', job.id), job);
        });
        INITIAL_APPLICATIONS.forEach((app) => {
          batch.set(doc(db, 'applications', app.id), app);
        });
        INITIAL_MESSAGES.forEach((msg) => {
          batch.set(doc(db, 'chatMessages', msg.id), msg);
        });
        await batch.commit();
        alert('คืนค่าเริ่มต้นข้อมูลความร่วมมือสโมสรมหาวิทยาลัยเรียบร้อยค่ะ! 👍');
      } catch (error) {
        console.error("Error resetting Firestore database:", error);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f8] bg-gradient-to-br from-[#f0f4f8] via-[#e2ebf0] to-[#f0f4f8] text-slate-700 pb-12 antialiased">
      
      {/* Dynamic Toast Notifications Overlay Container */}
      <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-3 max-w-sm pointer-events-auto">
        {notificationQueue.map((toast) => (
          <ToastNotification
            key={toast.id}
            notification={toast}
            onClose={handleCloseToast}
          />
        ))}
      </div>

      {/* Primary tacticle Soft 3D Navbar */}
      <header className="max-w-7xl mx-auto px-4 pt-6 pb-2">
        <div className="bg-[#f0f4f8] rounded-[24px] p-5 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo brand & metadata banner */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#f0f4f8] rounded-full shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] border border-white/40 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#74ebd5] to-[#9faced] flex items-center justify-center shadow-sm">
                <Briefcase className="w-4.5 h-4.5 text-white stroke-[2.5px]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight leading-none font-sans">BU Part-Time <span className="text-[#ff8a71]">Job Hub</span></h1>
                <span className="bg-[#ff8a71] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-[1px_1px_4px_#d1d9e6]">v2.1</span>
              </div>
              <p className="text-xs text-slate-450 font-bold font-sans mt-1">แพลตฟอร์มจับคู่และคัดกรองความปลอดภัยงานพาร์ทไทม์เพื่อนักศึกษา</p>
            </div>
          </div>

          {/* SIMULATION ROLE SELECTOR PORTALS */}
          <div className="flex flex-wrap items-center gap-2.5 bg-[#f0f4f8] p-2 shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] border border-white/30 rounded-2xl w-full md:w-auto">
            <span className="text-[10px] uppercase font-bold text-slate-500 px-1.5 block md:inline">สลับสิทธิ์ทดสอบจำลอง:</span>
            
            <div className="grid grid-cols-2 md:flex flex-wrap gap-1.5 w-full md:w-auto">
              
              <button
                onClick={() => {
                  setCurrentUserId('student_1');
                  addToast('🎓 ล็อกอินจำลอง: กิตติภพ (นักศึกษาปี 3)', 'สวิตช์หน้าปัดของคุณเข้าใช้งานประวัติตารางเรียนว่างสมบูรณ์แล้ว', 'success');
                }}
                className={`py-1.5 px-3 rounded-xl font-bold text-xs transition-with-transform flex items-center justify-center gap-1.5 cursor-pointer shadow-[2.5px_2.5px_6px_#d1d9e6] active:scale-[0.98] ${currentUser.role === 'student' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-850' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45 border border-white/10'}`}
              >
                <GraduationCap className="w-4 h-4" /> ฝั่งนักศึกษา
              </button>

              <button
                onClick={() => {
                  setCurrentUserId('employer_1');
                  addToast('☕ ล็อกอินจำลอง: พี่เก๋ BU Cafe (ร้านตึก 9)', 'สวิตช์หน้าปัดของคุณเข้าใช้งานระบบคิวรับสมัครและตรวจเช็คตารางน้องแบบคัดแยกสมบูรณ์', 'info');
                }}
                className={`py-1.5 px-3 rounded-xl font-bold text-xs transition-with-transform flex items-center justify-center gap-1.5 cursor-pointer shadow-[2.5px_2.5px_6px_#d1d9e6] active:scale-[0.98] ${currentUser.role === 'employer' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-850' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45 border border-white/10'}`}
              >
                <Building2 className="w-4 h-4" /> ฝั่งผู้ประกอบการ
              </button>

              <button
                onClick={() => {
                  setCurrentUserId('admin_1');
                  addToast('🛡️ ล็อกอินจำลอง: แอดมินสภามหาลัย BU', 'สวิตช์หน้าปัดสู้ศูนย์ข้อมูลสถิติ แบล็กลิสต์ และสกรีนสแปมภัยร้าย', 'warning');
                }}
                className={`py-1.5 px-3 rounded-xl font-bold text-xs transition-with-transform flex items-center justify-center gap-1.5 col-span-2 md:col-span-1 cursor-pointer shadow-[2.5px_2.5px_6px_#d1d9e6] active:scale-[0.98] ${currentUser.role === 'admin' ? 'bg-[#ff8a71] text-white' : 'bg-[#f0f4f8] text-slate-500 hover:bg-white/45 border border-white/10'}`}
              >
                <ShieldAlert className="w-4 h-4" /> ฝั่งแอดมิน / มหาลัย
              </button>

            </div>
          </div>

        </div>
      </header>

      {/* Master body wrapper container */}
      <main className="max-w-7xl mx-auto px-4 py-4 space-y-6">
        
        {/* Active user state box & Register tools */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#f0f4f8] rounded-[24px] p-4 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] border border-white/40">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold font-sans">
            <span className="text-slate-500">🟢 บัญชีใช้งานปัจจุบัน: </span>
            <span className="text-slate-800 font-extrabold py-1 px-2.5 rounded-lg bg-[#f0f4f8] shadow-[inset_2px_2px_5px_#d1d9e6,inset_-2px_-2px_5px_#ffffff] border border-slate-200/45">
              {currentUser.name} 
              {currentUser.role === 'student' && ` (รหัส ${currentUser.studentId})`}
              {currentUser.role === 'employer' && ` (${currentUser.companyName})`}
              {currentUser.role === 'admin' && ' (ผู้ดูแลสภามหาวิทยาลัย)'}
            </span>

            {currentUser.isBanned && (
              <Badge3D colorKey="danger">🔒 ระงับการรับงานชั่วคราว (Banned)</Badge3D>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            {/* Create brand new simulation student / employer */}
            <button
              onClick={() => setShowSignupSim(true)}
              className="text-slate-600 hover:text-[#ff8a71] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-[#74ebd5]" /> หรือเปิดแบบสมัครทดสอบใหม่? Click
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={handleResetDatabase}
              className="text-slate-400 font-bold flex items-center gap-1 hover:text-rose-500 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> คืนค่าข้อมูลจำจำ ม.
            </button>
          </div>
        </div>

        {/* CONTAINER SWITCHER INJECTING PANELS BASED ON CURRENT USER ROLE */}
        
        {currentUser.role === 'student' && (
          <StudentPanel
            student={currentUser}
            onUpdateStudent={handleUpdateStudent}
            jobs={jobs}
            applications={applications}
            onApply={handleApplyJob}
            onCancelApplication={handleCancelApplication}
            chatMessages={chatMessages}
            onSendMessage={handleSendMessage}
            onRateEmployer={handleRateEmployer}
            isExamWeek={isExamWeek}
            setIsExamWeek={setIsExamWeek}
          />
        )}

        {currentUser.role === 'employer' && (
          <EmployerPanel
            employer={currentUser}
            onUpdateEmployer={handleUpdateStudent} // shared handler
            jobs={jobs}
            onCreateJob={handleCreateJob}
            onDeleteJob={handleDeleteJob}
            onUpdateJobStatus={handleUpdateJobStatus}
            applications={applications}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            chatMessages={chatMessages}
            onSendMessage={handleSendMessage}
            onRateStudent={handleRateStudent}
          />
        )}

        {currentUser.role === 'admin' && (
          <AdminPanel
            users={users}
            onToggleUserBan={handleToggleUserBan}
            onVerifyShop={handleVerifyShop}
            jobs={jobs}
            onApproveJob={handleApproveJob}
            onDeleteJob={handleDeleteJob}
            applications={applications}
          />
        )}

      </main>

      {/* 📝 Simulation signup modal popup */}
      {showSignupSim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-[#f0f4f8] rounded-[24px] p-6 max-w-md w-full shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
              <h4 className="font-bold text-slate-800 text-lg flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-[#ff8a71] fill-[#ff8a71]" />
                สมัครสมาชิกจำลองเพื่อทดสอบ
              </h4>
              <button onClick={() => setShowSignupSim(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSignupSimSubmit} className="space-y-4 text-xs font-bold text-slate-700">
              <div className="flex flex-col gap-1.5">
                <label>เลือกบทบาทสมาชิกที่คุณต้องการทดสอบ</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewRole('student')}
                    className={`py-2 px-3 rounded-xl font-bold transition-all shadow-[2px_2px_5px_#d1d9e6] active:scale-[0.97] ${newRole === 'student' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-850' : 'bg-[#f0f4f8] text-slate-500 border border-white/40'}`}
                  >
                    🎓 ฉันคือนักศึกษา
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRole('employer')}
                    className={`py-2 px-3 rounded-xl font-bold transition-all shadow-[2px_2px_5px_#d1d9e6] active:scale-[0.97] ${newRole === 'employer' ? 'bg-gradient-to-br from-[#74ebd5] to-[#9faced] text-slate-850' : 'bg-[#f0f4f8] text-slate-500 border border-white/40'}`}
                  >
                    🏪 ฉันคือร้านค้าผู้ประกอบการ
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label>ชื่อ - นามสกุลจริง (ไทย หรือ อังกฤษ)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น มธุสร สุวรรณฉาย"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="bg-[#f0f4f8] rounded-xl px-2.5 py-2 border border-slate-200/50 shadow-[inset_1.5px_1.5px_3px_#d1d9e6,inset_-1.5px_-1.5px_3px_#ffffff] font-medium outline-none focus:ring-1 focus:ring-[#74ebd5]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label>ช่องทางอีเมลสมัครงาน ({newRole === 'student' ? 'แนะนำอีเมลมหาลัย' : 'อีเมลติดต่อร้านค้ารอบ ม.'})</label>
                <input
                  type="email"
                  required
                  placeholder="เช่น mathusorn.s@bu.ac.th"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="bg-[#f0f4f8] rounded-xl px-2.5 py-2 border border-slate-200/50 shadow-[inset_1.5px_1.5px_3px_#d1d9e6,inset_-1.5px_-1.5px_3px_#ffffff] font-medium font-mono outline-none focus:ring-1 focus:ring-[#74ebd5]"
                />
              </div>

              {newRole === 'student' && (
                <div className="flex flex-col gap-1.5">
                  <label>รหัสนักศึกษาปัจจุบัน (10 หลัก)</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="เช่น 1650701234"
                    value={newStudentId}
                    onChange={(e) => setNewStudentId(e.target.value)}
                    className="bg-[#f0f4f8] rounded-xl px-2.5 py-2 border border-slate-200/50 shadow-[inset_1.5px_1.5px_3px_#d1d9e6,inset_-1.5px_-1.5px_3px_#ffffff] font-medium font-mono outline-none focus:ring-1 focus:ring-[#74ebd5]"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label>เบอร์โทรศัพท์สำหรับจัดสโมสรนัดด่วน</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น 089xxxxxxx"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="bg-[#f0f4f8] rounded-xl px-2.5 py-2 border border-slate-200/50 shadow-[inset_1.5px_1.5px_3px_#d1d9e6,inset_-1.5px_-1.5px_3px_#ffffff] font-medium outline-none focus:ring-1 focus:ring-[#74ebd5]"
                />
              </div>

              <div className="pt-2">
                <Button3D type="submit" colorKey="success" className="w-full text-xs">
                  ✨ สมัครและยืนยันประวัติการเรียนว่างทันที
                </Button3D>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Crafted footer disclaimer info */}
      <footer className="max-w-7xl mx-auto px-4 mt-8 text-center text-xs text-slate-450 font-bold space-y-1 bg-[#f0f4f8] p-4 rounded-2xl w-fit mx-auto shadow-[3px_3px_8px_#d1d9e6,-3px_-3px_8px_#ffffff] border border-white/40">
        <div>BU Part-Time Job Hub — แพลตฟอร์มช่วยเหลือแบ่งเบาภาระค่าใช้จ่ายและยกระดับ Soft Skills ระหว่างเรียน</div>
        <div className="font-normal font-sans text-[10px] text-slate-405 flex items-center justify-center gap-1.5">
          <span>พิกัดการจ้างงานโดยความร่วมมือระหว่าง สภานักศึกษา มหาวิทยาลัยกรุงเทพ และผู้ประกอบการย่านรังสิต</span>
          <span className="text-[#ff8a71]">💖</span>
        </div>
      </footer>

    </div>
  );
}
