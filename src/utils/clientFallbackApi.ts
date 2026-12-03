import initialDbData from '../../data/elbayan_elearning_db.json';
import {
  AcademicGrade,
  AcademicYear,
  Announcement,
  Assignment,
  AttendanceRecord,
  ForumThread,
  LearningMaterial,
  Major,
  NotificationItem,
  OnlineExam,
  ScheduleItem,
  SchoolClass,
  SchoolSettings,
  StudentData,
  Subject,
  TeacherData,
  UserAccount,
  UserRole,
  AcademicCalendarEvent,
  DigitalBook,
  ActivityLogEntry,
  BackupSnapshotMeta,
} from '../types.ts';
import { comprehensiveMaterials } from '../data/learningMaterialsData.ts';
import {
  initialCalendarEvents,
  initialDigitalBooks,
  initialActivityLogs,
  initialBackupHistory,
} from '../data/extendedFeaturesData.ts';

const STORAGE_KEY = 'elbayan_client_db_v1';
const TOKEN_KEY = 'elbayan_client_auth_token';
const localFailedLogins = new Map<string, { count: number; lockedUntil: number }>();
const localRevokedTokens = new Set<string>();

interface ClientDatabase {
  settings: SchoolSettings;
  users: (UserAccount & { passwordHash?: string; salt?: string })[];
  academicYears: AcademicYear[];
  majors: Major[];
  classes: SchoolClass[];
  subjects: Subject[];
  teachers: TeacherData[];
  students: StudentData[];
  materials: LearningMaterial[];
  assignments: Assignment[];
  exams: OnlineExam[];
  attendance: AttendanceRecord[];
  grades: AcademicGrade[];
  schedules: ScheduleItem[];
  forums: ForumThread[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  calendarEvents: AcademicCalendarEvent[];
  libraryBooks: DigitalBook[];
  activityLogs: ActivityLogEntry[];
  backupHistory: BackupSnapshotMeta[];
  activityChart: {
    '7d': any[];
    '30d': any[];
    'semester': any[];
  };
}

function getStoredDb(): ClientDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Ensure headmaster name and logo are updated
      if (parsed.settings) {
        parsed.settings.headmasterName = 'Hj. Faiqoh Subky, S.H., M.Pd.';
        parsed.settings.logoUrl = '/assets/aistudio/images_be5eb3cc.jpeg';
        if (!parsed.settings.bannerBuildingUrl || parsed.settings.bannerBuildingUrl.includes('Modern_Islamic_E-Learning_Dashboard_3dfd0007.png')) {
          parsed.settings.bannerBuildingUrl = '/assets/aistudio/image_332d94df.png';
        }
      }
      if (Array.isArray(parsed.materials)) {
        for (const compMat of comprehensiveMaterials) {
          const idx = parsed.materials.findIndex((m: any) => m.id === compMat.id);
          if (idx !== -1) {
            parsed.materials[idx] = { ...parsed.materials[idx], ...compMat };
          } else {
            parsed.materials.push(compMat);
          }
        }
      } else {
        parsed.materials = comprehensiveMaterials;
      }
      if (!Array.isArray(parsed.calendarEvents) || parsed.calendarEvents.length === 0) {
        parsed.calendarEvents = initialCalendarEvents;
      }
      if (!Array.isArray(parsed.libraryBooks) || parsed.libraryBooks.length === 0) {
        parsed.libraryBooks = initialDigitalBooks;
      }
      if (!Array.isArray(parsed.activityLogs)) {
        parsed.activityLogs = initialActivityLogs;
      }
      if (!Array.isArray(parsed.backupHistory)) {
        parsed.backupHistory = initialBackupHistory;
      }
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to load local DB, using initial data', e);
  }
  const cloned = JSON.parse(JSON.stringify(initialDbData)) as ClientDatabase;
  if (cloned.settings) {
    cloned.settings.headmasterName = 'Hj. Faiqoh Subky, S.H., M.Pd.';
    cloned.settings.logoUrl = '/assets/aistudio/images_be5eb3cc.jpeg';
    cloned.settings.bannerBuildingUrl = '/assets/aistudio/image_332d94df.png';
  }
  cloned.materials = comprehensiveMaterials;
  cloned.calendarEvents = initialCalendarEvents;
  cloned.libraryBooks = initialDigitalBooks;
  cloned.activityLogs = initialActivityLogs;
  cloned.backupHistory = initialBackupHistory;
  saveStoredDb(cloned);
  return cloned;
}

function getAuthUserFromInit(db: ClientDatabase, init?: RequestInit): UserAccount | null {
  const authHeader =
    init?.headers && typeof (init.headers as any).get === 'function'
      ? (init.headers as any).get('Authorization')
      : (init?.headers as any)?.['Authorization'];
  const tk = authHeader ? String(authHeader).replace('Bearer ', '') : localStorage.getItem(TOKEN_KEY) || '';
  if (!tk) return null;
  if (tk.includes('usr-admin') || tk.includes('admin')) return sanitizeUser(db.users.find((u) => u.role === 'admin') || db.users[0]);
  if (tk.includes('usr-guru') || tk.includes('guru')) return sanitizeUser(db.users.find((u) => u.role === 'guru') || db.users[0]);
  if (tk.includes('usr-siswa') || tk.includes('siswa')) return sanitizeUser(db.users.find((u) => u.role === 'siswa') || db.users[0]);
  return sanitizeUser(db.users.find((u) => u.role === 'kepsek') || db.users[0]);
}

function appendLocalLog(
  db: ClientDatabase,
  user: Pick<UserAccount, 'id' | 'name' | 'role'>,
  action: string,
  category: ActivityLogEntry['category'],
  target: string,
  status: ActivityLogEntry['status'] = 'Berhasil'
) {
  if (!Array.isArray(db.activityLogs)) db.activityLogs = [];
  db.activityLogs.unshift({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    action,
    category,
    target,
    timestamp: new Date().toLocaleString('id-ID') + ' WIB',
    status,
  });
  db.activityLogs = db.activityLogs.slice(0, 200);
}

function saveStoredDb(db: ClientDatabase) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('LocalStorage save failed', e);
  }
}

function sanitizeUser(u: any): UserAccount {
  const { passwordHash, salt, ...safe } = u;
  return safe;
}

function makeJsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parseBody(init?: RequestInit): any {
  if (!init || !init.body) return {};
  if (typeof init.body === 'string') {
    try {
      return JSON.parse(init.body);
    } catch {
      return {};
    }
  }
  return {};
}

export async function handleClientFallback(url: string, init?: RequestInit): Promise<Response> {
  const urlObj = new URL(url, window.location.origin);
  const pathname = urlObj.pathname;
  const method = (init?.method || 'GET').toUpperCase();
  const db = getStoredDb();

  console.info(`[Client Fallback] Handling ${method} ${pathname}`);

  // 1. GET /api/public/overview
  if (pathname === '/api/public/overview' && method === 'GET') {
    return makeJsonResponse({
      settings: db.settings,
      stats: {
        studentCount: db.students.length,
        teacherCount: db.teachers.length,
        subjectCount: db.subjects.length,
        classCount: db.classes.length,
      },
      majors: db.majors,
      subjects: db.subjects.slice(0, 12),
      announcements: db.announcements.slice(0, 4),
      schedules: db.schedules.slice(0, 6),
    });
  }

  // 2. GET /api/auth/me
  if (pathname === '/api/auth/me' && method === 'GET') {
    const authHeader =
      init?.headers && typeof (init.headers as any).get === 'function'
        ? (init.headers as any).get('Authorization')
        : (init?.headers as any)?.['Authorization'];
    const storedToken = authHeader ? authHeader.replace('Bearer ', '') : localStorage.getItem(TOKEN_KEY);

    if (storedToken && localRevokedTokens.has(storedToken)) {
      return makeJsonResponse({ error: 'Sesi telah berakhir. Silakan login kembali.' }, 401);
    }

    let user: any = null;
    if (storedToken) {
      if (storedToken.includes('usr-admin') || storedToken.includes('admin')) {
        user = db.users.find((u) => u.role === 'admin');
      } else if (storedToken.includes('usr-guru') || storedToken.includes('guru')) {
        user = db.users.find((u) => u.role === 'guru');
      } else if (storedToken.includes('usr-siswa') || storedToken.includes('siswa')) {
        user = db.users.find((u) => u.role === 'siswa');
      } else {
        user = db.users.find((u) => u.role === 'kepsek');
      }
    }
    if (!user) {
      user = db.users.find((u) => u.role === 'kepsek') || db.users[0];
    }
    if (user.status && user.status !== 'Aktif') {
      return makeJsonResponse({ error: 'Akun Anda sedang dinonaktifkan.' }, 401);
    }
    return makeJsonResponse({
      user: sanitizeUser(user),
      settings: db.settings,
    });
  }

  // 2b. PUT /api/auth/profile
  if (pathname === '/api/auth/profile' && method === 'PUT') {
    const actor = getAuthUserFromInit(db, init);
    if (!actor) return makeJsonResponse({ error: 'Sesi tidak valid.' }, 401);
    const body = parseBody(init);
    const idx = db.users.findIndex((u) => u.id === actor.id);
    if (idx !== -1) {
      if (body.name) db.users[idx].name = String(body.name).trim();
      if (body.email) db.users[idx].email = String(body.email).trim();
      if (body.phone !== undefined) db.users[idx].phone = String(body.phone).trim();
      if (body.nipOrNisn) db.users[idx].nipOrNisn = String(body.nipOrNisn).trim();
      if (body.subjectSpecialty !== undefined) db.users[idx].subjectSpecialty = String(body.subjectSpecialty).trim();
      if (body.avatarUrl !== undefined) db.users[idx].avatarUrl = body.avatarUrl;
      if (body.newPassword && String(body.newPassword).trim().length >= 6) {
        (db.users[idx] as any).plainPassword = String(body.newPassword).trim();
      }
      if (db.users[idx].role === 'kepsek') {
        if (body.name) db.settings.headmasterName = db.users[idx].name;
        if (body.nipOrNisn) db.settings.headmasterNip = db.users[idx].nipOrNisn;
      }
      appendLocalLog(db, db.users[idx], 'Memperbarui profil akun pribadi', 'Sistem & Keamanan', db.users[idx].name);
      saveStoredDb(db);
      return makeJsonResponse({ user: sanitizeUser(db.users[idx]), settings: db.settings });
    }
    return makeJsonResponse({ error: 'Pengguna tidak ditemukan.' }, 404);
  }

  // 3. POST /api/auth/login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = parseBody(init);
    const id = String(body.identifier || body.username || body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!id || !password) {
      return makeJsonResponse({ error: 'Harap masukkan Email/Username/NIP/NISN dan Password.' }, 400);
    }

    const tracker = localFailedLogins.get(id);
    if (tracker && tracker.lockedUntil > Date.now()) {
      const waitSec = Math.ceil((tracker.lockedUntil - Date.now()) / 1000);
      return makeJsonResponse(
        { error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${waitSec} detik.` },
        429
      );
    }

    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === id ||
        u.email.toLowerCase() === id ||
        u.nipOrNisn.toLowerCase() === id ||
        (id === 'admin' && u.role === 'admin') ||
        (id === 'kepsek' && u.role === 'kepsek') ||
        (id === 'guru' && u.role === 'guru') ||
        (id === 'siswa' && u.role === 'siswa')
    );

    if (!user) {
      return makeJsonResponse({ error: 'Akun tidak ditemukan. Silakan periksa kembali.' }, 401);
    }

    if (user.status && user.status !== 'Aktif') {
      appendLocalLog(db, user, 'Percobaan login pada akun nonaktif', 'Autentikasi', 'Portal Login', 'Ditolak');
      saveStoredDb(db);
      return makeJsonResponse({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' }, 403);
    }

    const expectedPw = (user as any).plainPassword || 'password123';
    if (password !== expectedPw) {
      const nextCount = (tracker?.count || 0) + 1;
      localFailedLogins.set(id, {
        count: nextCount,
        lockedUntil: nextCount >= 5 ? Date.now() + 180_000 : 0,
      });
      appendLocalLog(db, user, 'Percobaan login dengan password salah', 'Autentikasi', 'Portal Login', 'Ditolak');
      saveStoredDb(db);
      return makeJsonResponse({ error: 'Password yang Anda masukkan salah.' }, 401);
    }

    localFailedLogins.delete(id);
    const token = `elbayan-token-${user.id}-${Date.now()}`;
    localStorage.setItem(TOKEN_KEY, token);
    appendLocalLog(db, user, `Login berhasil ke portal (${user.roleLabel})`, 'Autentikasi', 'Portal E-Learning');
    saveStoredDb(db);

    return makeJsonResponse({
      token,
      user: sanitizeUser(user),
      settings: db.settings,
    });
  }

  // 4. POST /api/auth/quick-login
  if (pathname === '/api/auth/quick-login' && method === 'POST') {
    const body = parseBody(init);
    const role = (body.role || 'kepsek') as UserRole;
    const user = db.users.find((u) => u.role === role) || db.users[0];
    if (user.status && user.status !== 'Aktif') {
      return makeJsonResponse({ error: 'Akun sedang dinonaktifkan oleh Administrator.' }, 403);
    }
    const token = `elbayan-token-${user.id}-${Date.now()}`;
    localStorage.setItem(TOKEN_KEY, token);
    appendLocalLog(db, user, `Masuk dengan peran ${user.roleLabel}`, 'Autentikasi', 'Portal E-Learning');
    saveStoredDb(db);

    return makeJsonResponse({
      token,
      user: sanitizeUser(user),
      settings: db.settings,
    });
  }

  // 4b. POST /api/auth/logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const authHeader =
      init?.headers && typeof (init.headers as any).get === 'function'
        ? (init.headers as any).get('Authorization')
        : (init?.headers as any)?.['Authorization'];
    const tk = authHeader ? String(authHeader).replace('Bearer ', '') : localStorage.getItem(TOKEN_KEY) || '';
    if (tk) localRevokedTokens.add(tk);
    const actor = getAuthUserFromInit(db, init);
    if (actor) {
      appendLocalLog(db, actor, 'Logout keluar dari sistem', 'Autentikasi', 'Portal E-Learning');
      saveStoredDb(db);
    }
    localStorage.removeItem(TOKEN_KEY);
    return makeJsonResponse({ success: true });
  }

  // 5. GET /api/state/all
  if (pathname === '/api/state/all' && method === 'GET') {
    const actor = getAuthUserFromInit(db, init);
    const isExecutive = !actor || actor.role === 'admin' || actor.role === 'kepsek';
    return makeJsonResponse({
      settings: db.settings,
      users: isExecutive ? db.users.map(sanitizeUser) : [actor],
      academicYears: db.academicYears,
      majors: db.majors,
      classes: db.classes,
      subjects: db.subjects,
      teachers: db.teachers,
      students: db.students,
      materials: db.materials,
      assignments: db.assignments,
      exams: db.exams,
      attendance: db.attendance,
      grades: db.grades,
      schedules: db.schedules,
      forums: db.forums,
      announcements: db.announcements,
      notifications: db.notifications,
      calendarEvents: db.calendarEvents || [],
      libraryBooks: db.libraryBooks || [],
      activityLogs: isExecutive
        ? db.activityLogs || []
        : (db.activityLogs || []).filter((l) => l.userId === actor?.id),
      backupHistory: isExecutive ? db.backupHistory || [] : [],
      activityChart: db.activityChart,
    });
  }

  // 6. Settings routes
  if (pathname === '/api/settings') {
    if (method === 'GET') return makeJsonResponse(db.settings);
    if (method === 'PUT') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      db.settings = { ...db.settings, ...body };
      if (actor) appendLocalLog(db, actor, 'Memperbarui pengaturan identitas madrasah', 'Sistem & Keamanan', 'Pengaturan Sekolah');
      saveStoredDb(db);
      return makeJsonResponse(db.settings);
    }
  }

  // 7. Materials routes
  if (pathname === '/api/materials') {
    if (method === 'GET') return makeJsonResponse(db.materials);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newMat: LearningMaterial = {
        id: `mat-${Date.now()}`,
        title: body.title || 'Materi Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherName: body.teacherName || actor?.name || 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
        category: body.category || 'Modul PDF',
        description: body.description || '',
        contentSummary: body.contentSummary || '',
        fileName: body.fileName || 'Materi_Elearning.pdf',
        fileSize: body.fileSize || '2.0 MB',
        downloads: 0,
        views: 1,
        createdAt: new Date().toISOString().split('T')[0],
      };
      db.materials.unshift(newMat);
      if (actor) appendLocalLog(db, actor, `Mengunggah materi belajar: ${newMat.title}`, 'Pembelajaran', newMat.subjectName);
      saveStoredDb(db);
      return makeJsonResponse(newMat);
    }
  }

  if (pathname.startsWith('/api/materials/')) {
    const parts = pathname.split('/');
    const matId = parts[3];
    if (parts[4] === 'download' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const mat = db.materials.find((m) => m.id === matId);
      if (mat) {
        mat.downloads = (mat.downloads || 0) + 1;
        mat.views = (mat.views || 0) + 1;
        if (actor) appendLocalLog(db, actor, `Membaca/mengakses materi: ${mat.title}`, 'Pembelajaran', mat.subjectName);
      }
      saveStoredDb(db);
      return makeJsonResponse(mat || { success: true });
    }
    if (method === 'DELETE') {
      const actor = getAuthUserFromInit(db, init);
      const target = db.materials.find((m) => m.id === matId);
      db.materials = db.materials.filter((m) => m.id !== matId);
      if (actor) appendLocalLog(db, actor, `Menghapus materi: ${target?.title || matId}`, 'Pembelajaran', 'Materi Belajar');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 8. Assignments routes
  if (pathname === '/api/assignments') {
    if (method === 'GET') return makeJsonResponse(db.assignments);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newAsg: Assignment = {
        id: `asg-${Date.now()}`,
        title: body.title || 'Tugas Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherName: body.teacherName || actor?.name || 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
        dueDate: body.dueDate || new Date().toISOString().split('T')[0],
        description: body.description || '',
        maxScore: body.maxScore || 100,
        attachmentName: body.attachmentName || '',
        createdAt: new Date().toISOString().split('T')[0],
        submissions: [],
      };
      db.assignments.unshift(newAsg);
      if (actor) appendLocalLog(db, actor, `Membuat tugas baru: ${newAsg.title}`, 'Pembelajaran', newAsg.className);
      saveStoredDb(db);
      return makeJsonResponse(newAsg);
    }
  }

  if (pathname.startsWith('/api/assignments/')) {
    const parts = pathname.split('/');
    const asgId = parts[3];
    if (parts[4] === 'submit' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const asg = db.assignments.find((a) => a.id === asgId);
      if (asg) {
        asg.submissions.push({
          id: `subm-${Date.now()}`,
          assignmentId: asgId,
          studentId: actor?.id || body.studentId || 'std-1',
          studentName: actor?.name || body.studentName || 'Nabila Azzahra Putri',
          studentNisn: actor?.nipOrNisn || body.studentNisn || '0084921034',
          className: actor?.className || body.className || 'Kelas X-A',
          submittedAt: new Date().toLocaleString('id-ID') + ' WIB',
          answerText: body.answerText || '',
          fileName: body.fileName || '',
          score: null,
          feedback: '',
          status: 'Terkumpul',
        });
        if (actor) appendLocalLog(db, actor, `Mengumpulkan jawaban tugas: ${asg.title}`, 'Pembelajaran', asg.subjectName);
        saveStoredDb(db);
      }
      return makeJsonResponse({ success: true, assignment: asg });
    }
    if (parts[4] === 'grade' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const asg = db.assignments.find((a) => a.id === asgId);
      if (asg) {
        const sub = asg.submissions.find((s) => s.id === body.submissionId);
        if (sub) {
          sub.score = Number(body.score);
          sub.feedback = body.feedback || '';
          sub.status = 'Dinilai';
          if (actor) appendLocalLog(db, actor, `Menilai tugas ${asg.title} milik ${sub.studentName} (${sub.score})`, 'Pembelajaran', asg.subjectName);
          saveStoredDb(db);
        }
      }
      return makeJsonResponse({ success: true, assignment: asg });
    }
    if (method === 'DELETE') {
      const actor = getAuthUserFromInit(db, init);
      const target = db.assignments.find((a) => a.id === asgId);
      db.assignments = db.assignments.filter((a) => a.id !== asgId);
      if (actor) appendLocalLog(db, actor, `Menghapus tugas: ${target?.title || asgId}`, 'Pembelajaran', 'Tugas Siswa');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 9. Exams routes
  if (pathname === '/api/exams') {
    if (method === 'GET') return makeJsonResponse(db.exams);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newExam: OnlineExam = {
        id: `exm-${Date.now()}`,
        title: body.title || 'Ujian Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherName: body.teacherName || actor?.name || 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
        examType: body.examType || 'Ulangan Harian',
        durationMinutes: body.durationMinutes || 60,
        date: body.date || new Date().toISOString().split('T')[0],
        startTime: body.startTime || '08:00 WIB',
        passingScore: body.passingScore || 75,
        status: 'Aktif',
        questions: Array.isArray(body.questions) ? body.questions : [],
        attempts: [],
      };
      db.exams.unshift(newExam);
      if (actor) appendLocalLog(db, actor, `Membuat ujian CBT: ${newExam.title}`, 'Pembelajaran', newExam.className);
      saveStoredDb(db);
      return makeJsonResponse(newExam);
    }
  }

  if (pathname.startsWith('/api/exams/')) {
    const parts = pathname.split('/');
    const examId = parts[3];
    if (parts[4] === 'submit' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const exam = db.exams.find((e) => e.id === examId);
      if (exam) {
        const attempt = {
          id: `att-${Date.now()}`,
          examId,
          studentId: actor?.id || body.studentId || 'std-1',
          studentName: actor?.name || body.studentName || 'Nabila Azzahra Putri',
          className: actor?.className || body.className || 'Kelas X-A',
          startedAt: new Date().toLocaleTimeString('id-ID'),
          submittedAt: new Date().toLocaleTimeString('id-ID'),
          pgScore: 85,
          essayScore: null,
          totalScore: 85,
          answers: body.answers || {},
          status: 'Selesai Dinilai',
        };
        exam.attempts.unshift(attempt as any);
        if (actor) appendLocalLog(db, actor, `Menyelesaikan ujian CBT: ${exam.title} (Nilai: ${attempt.totalScore})`, 'Pembelajaran', exam.subjectName);
        saveStoredDb(db);
        return makeJsonResponse({ success: true, exam, attempt });
      }
      return makeJsonResponse({ success: true, exam });
    }
    if (method === 'DELETE') {
      const actor = getAuthUserFromInit(db, init);
      const target = db.exams.find((e) => e.id === examId);
      db.exams = db.exams.filter((e) => e.id !== examId);
      if (actor) appendLocalLog(db, actor, `Menghapus ujian CBT: ${target?.title || examId}`, 'Pembelajaran', 'Ujian Online');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 10. Announcements
  if (pathname === '/api/announcements') {
    if (method === 'GET') return makeJsonResponse(db.announcements);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newAnn: Announcement = {
        id: `ann-${Date.now()}`,
        title: body.title || 'Pengumuman Baru',
        content: body.content || '',
        category: body.category || 'Akademik',
        authorName: actor?.name || body.authorName || 'Hj. Faiqoh Subky, S.H., M.Pd.',
        targetRole: body.targetRole || 'Semua',
        relativeTime: 'Baru saja',
        date: new Date().toISOString().split('T')[0],
        colorDot: body.colorDot || 'emerald',
      };
      db.announcements.unshift(newAnn);
      if (actor) appendLocalLog(db, actor, `Menerbitkan pengumuman: ${newAnn.title}`, 'Akademik', newAnn.category);
      saveStoredDb(db);
      return makeJsonResponse(newAnn);
    }
  }

  if (pathname.startsWith('/api/announcements/') && method === 'DELETE') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    const target = db.announcements.find((a) => a.id === id);
    db.announcements = db.announcements.filter((a) => a.id !== id);
    if (actor) appendLocalLog(db, actor, `Menghapus pengumuman: ${target?.title || id}`, 'Akademik', 'Pengumuman');
    saveStoredDb(db);
    return makeJsonResponse({ success: true });
  }

  // 11. Schedules
  if (pathname === '/api/schedules') {
    if (method === 'GET') return makeJsonResponse(db.schedules);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newSch: ScheduleItem = {
        id: `sch-${Date.now()}`,
        day: body.day || 'Senin',
        startTime: body.startTime || '07:00',
        endTime: body.endTime || '08:40',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherName: body.teacherName || 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
        room: body.room || 'R.101',
        colorDot: body.colorDot || 'emerald',
      };
      db.schedules.push(newSch);
      if (actor) appendLocalLog(db, actor, `Menambahkan jadwal ${newSch.subjectName} (${newSch.className})`, 'Akademik', newSch.day);
      saveStoredDb(db);
      return makeJsonResponse(newSch);
    }
  }

  if (pathname.startsWith('/api/schedules/') && method === 'DELETE') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    db.schedules = db.schedules.filter((s) => s.id !== id);
    if (actor) appendLocalLog(db, actor, `Menghapus jadwal pelajaran (${id})`, 'Akademik', 'Jadwal Pelajaran');
    saveStoredDb(db);
    return makeJsonResponse({ success: true });
  }

  // 12. Forums
  if (pathname === '/api/forums') {
    if (method === 'GET') return makeJsonResponse(db.forums);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newForum: ForumThread = {
        id: `frm-${Date.now()}`,
        title: body.title || 'Diskusi Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        authorName: actor?.name || body.authorName || 'Hj. Faiqoh Subky, S.H., M.Pd.',
        authorRole: actor?.role || body.authorRole || 'guru',
        content: body.content || '',
        createdAt: 'Baru saja',
        likes: 1,
        isPinned: false,
        replies: [],
      };
      db.forums.unshift(newForum);
      if (actor) appendLocalLog(db, actor, `Membuat topik forum: ${newForum.title}`, 'Forum', newForum.subjectName);
      saveStoredDb(db);
      return makeJsonResponse(newForum);
    }
  }

  if (pathname.startsWith('/api/forums/')) {
    const parts = pathname.split('/');
    const forumId = parts[3];
    if (parts[4] === 'reply' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const th = db.forums.find((f) => f.id === forumId);
      if (th) {
        th.replies.push({
          id: `rep-${Date.now()}`,
          authorName: actor?.name || body.authorName || 'Siswa El-Bayan',
          authorRole: actor?.role || body.authorRole || 'siswa',
          content: body.content || '',
          createdAt: 'Baru saja',
        });
        if (actor) appendLocalLog(db, actor, `Membalas diskusi: ${th.title}`, 'Forum', th.subjectName);
        saveStoredDb(db);
      }
      return makeJsonResponse(th || { success: true });
    }
    if (parts[4] === 'like' && method === 'POST') {
      const th = db.forums.find((f) => f.id === forumId);
      if (th) {
        th.likes = (th.likes || 0) + 1;
        saveStoredDb(db);
      }
      return makeJsonResponse(th || { success: true, likes: 0 });
    }
    if (method === 'DELETE') {
      const actor = getAuthUserFromInit(db, init);
      const target = db.forums.find((f) => f.id === forumId);
      db.forums = db.forums.filter((f) => f.id !== forumId);
      if (actor) appendLocalLog(db, actor, `Menghapus topik forum: ${target?.title || forumId}`, 'Forum', 'Forum Diskusi');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 13. Attendance
  if (pathname === '/api/attendance') {
    if (method === 'GET') return makeJsonResponse(db.attendance);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const newAtt: AttendanceRecord = {
        id: `attd-${Date.now()}`,
        date: body.date || new Date().toISOString().split('T')[0],
        className: body.className || 'Kelas X-A',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        teacherName: actor?.name || body.teacherName || 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
        topic: body.topic || 'Pertemuan Pembelajaran',
        entries: body.entries || [],
      };
      db.attendance.unshift(newAtt);
      if (actor) appendLocalLog(db, actor, `Mencatat absensi ${newAtt.className} (${newAtt.subjectName})`, 'Akademik', newAtt.date);
      saveStoredDb(db);
      return makeJsonResponse(newAtt);
    }
  }

  // 14. Grades
  if (pathname === '/api/grades') {
    if (method === 'GET') return makeJsonResponse(db.grades);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const body = parseBody(init);
      const t = Number(body.tugasScore) || 85;
      const uh = Number(body.uhScore) || 85;
      const uts = Number(body.utsScore) || 85;
      const uas = Number(body.uasScore) || 85;
      const finalScore = Number(body.finalScore) || Math.round(((t + uh + uts + uas) / 4) * 10) / 10;
      const predicate: 'A' | 'B' | 'C' | 'D' =
        finalScore >= 90 ? 'A' : finalScore >= 80 ? 'B' : finalScore >= 75 ? 'C' : 'D';
      const newGrd: AcademicGrade = {
        id: `grd-${Date.now()}`,
        studentId: body.studentId || 'std-1',
        nisn: body.nisn || '0084921034',
        studentName: body.studentName || 'Nabila Azzahra Putri',
        className: body.className || 'Kelas X-A',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        semester: body.semester || `${db.settings.activeSemester} ${db.settings.activeAcademicYear}`,
        tugasScore: t,
        uhScore: uh,
        utsScore: uts,
        uasScore: uas,
        finalScore,
        predicate,
        description: body.description || 'Capaian kompetensi akademik tuntas dengan sangat baik.',
      };
      db.grades.unshift(newGrd);
      if (actor) appendLocalLog(db, actor, `Menginput nilai ${newGrd.studentName} (${newGrd.subjectName}: ${newGrd.finalScore})`, 'Akademik', newGrd.className);
      saveStoredDb(db);
      return makeJsonResponse(newGrd);
    }
  }

  if (pathname.startsWith('/api/grades/') && method === 'PUT') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    const idx = db.grades.findIndex((g) => g.id === id);
    if (idx !== -1) {
      const body = parseBody(init);
      const updated = { ...db.grades[idx], ...body };
      const t = Number(updated.tugasScore) || 0;
      const uh = Number(updated.uhScore) || 0;
      const uts = Number(updated.utsScore) || 0;
      const uas = Number(updated.uasScore) || 0;
      updated.finalScore = Math.round(((t + uh + uts + uas) / 4) * 10) / 10;
      updated.predicate = updated.finalScore >= 90 ? 'A' : updated.finalScore >= 80 ? 'B' : updated.finalScore >= 75 ? 'C' : 'D';
      db.grades[idx] = updated;
      if (actor) appendLocalLog(db, actor, `Memperbarui nilai ${updated.studentName} (${updated.subjectName}: ${updated.finalScore})`, 'Akademik', updated.className);
      saveStoredDb(db);
      return makeJsonResponse(updated);
    }
  }

  // 15. Master CRUD
  if (pathname.startsWith('/api/master/')) {
    const actor = getAuthUserFromInit(db, init);
    const entity = pathname.split('/')[3];
    const id = pathname.split('/')[4];

    if (entity === 'students') {
      if (method === 'GET') return makeJsonResponse(db.students);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: StudentData = { id: `std-${Date.now()}`, ...body };
        db.students.unshift(item);
        if (actor) appendLocalLog(db, actor, `Menambahkan data siswa: ${item.name}`, 'Akademik', item.className || 'Data Master Siswa');
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'DELETE' && id) {
        const target = db.students.find((s) => s.id === id);
        db.students = db.students.filter((s) => s.id !== id);
        if (actor) appendLocalLog(db, actor, `Menghapus data siswa: ${target?.name || id}`, 'Akademik', 'Data Master Siswa');
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'teachers') {
      if (method === 'GET') return makeJsonResponse(db.teachers);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: TeacherData = { id: `tchr-${Date.now()}`, ...body };
        db.teachers.unshift(item);
        if (actor) appendLocalLog(db, actor, `Menambahkan data guru: ${item.name}`, 'Akademik', item.subject || 'Data Master Guru');
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'DELETE' && id) {
        const target = db.teachers.find((t) => t.id === id);
        db.teachers = db.teachers.filter((t) => t.id !== id);
        if (actor) appendLocalLog(db, actor, `Menghapus data guru: ${target?.name || id}`, 'Akademik', 'Data Master Guru');
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'classes') {
      if (method === 'GET') return makeJsonResponse(db.classes);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: SchoolClass = { id: `cls-${Date.now()}`, ...body };
        db.classes.unshift(item);
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'DELETE' && id) {
        db.classes = db.classes.filter((c) => c.id !== id);
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'majors') {
      if (method === 'GET') return makeJsonResponse(db.majors);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: Major = { id: `mjr-${Date.now()}`, ...body };
        db.majors.unshift(item);
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'DELETE' && id) {
        db.majors = db.majors.filter((m) => m.id !== id);
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'subjects') {
      if (method === 'GET') return makeJsonResponse(db.subjects);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: Subject = { id: `sub-${Date.now()}`, ...body };
        db.subjects.unshift(item);
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'DELETE' && id) {
        db.subjects = db.subjects.filter((s) => s.id !== id);
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'users') {
      if (method === 'GET') return makeJsonResponse(db.users.map(sanitizeUser));
      if (method === 'POST') {
        const body = parseBody(init);
        const item: any = { id: `usr-${Date.now()}`, status: 'Aktif', ...body };
        if (body.password) item.plainPassword = String(body.password);
        db.users.unshift(item);
        if (actor) appendLocalLog(db, actor, `Membuat akun pengguna baru: ${item.username}`, 'Sistem & Keamanan', 'Manajemen Akun');
        saveStoredDb(db);
        return makeJsonResponse(sanitizeUser(item));
      }
      if (method === 'PUT' && id) {
        const idx = db.users.findIndex((u) => u.id === id);
        if (idx !== -1) {
          const body = parseBody(init);
          db.users[idx] = { ...db.users[idx], ...body };
          if (body.password) (db.users[idx] as any).plainPassword = String(body.password);
          if (actor) appendLocalLog(db, actor, `Memperbarui akun pengguna: ${db.users[idx].username}`, 'Sistem & Keamanan', 'Manajemen Akun');
          saveStoredDb(db);
          return makeJsonResponse(sanitizeUser(db.users[idx]));
        }
      }
      if (method === 'DELETE' && id) {
        const target = db.users.find((u) => u.id === id);
        db.users = db.users.filter((u) => u.id !== id);
        if (actor) appendLocalLog(db, actor, `Menghapus akun pengguna: ${target?.username || id}`, 'Sistem & Keamanan', 'Manajemen Akun');
        saveStoredDb(db);
        return makeJsonResponse({ success: true });
      }
    }

    if (entity === 'academic-years') {
      if (method === 'GET') return makeJsonResponse(db.academicYears);
      if (method === 'POST') {
        const body = parseBody(init);
        const item: AcademicYear = { id: `ay-${Date.now()}`, ...body };
        db.academicYears.unshift(item);
        if (actor) appendLocalLog(db, actor, `Menambahkan tahun ajaran: ${item.year} (${item.semester})`, 'Akademik', 'Tahun Ajaran');
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (id && pathname.endsWith('/activate')) {
        db.academicYears.forEach((a) => {
          a.isActive = a.id === id;
          if (a.isActive) {
            db.settings.activeAcademicYear = a.year;
            db.settings.activeSemester = a.semester;
          }
        });
        if (actor) appendLocalLog(db, actor, `Mengaktifkan tahun ajaran ${db.settings.activeAcademicYear} (${db.settings.activeSemester})`, 'Akademik', 'Tahun Ajaran');
        saveStoredDb(db);
        return makeJsonResponse({ academicYears: db.academicYears, settings: db.settings });
      }
    }
  }

  // 16. Notifications read all
  if (pathname === '/api/notifications/read-all' && method === 'POST') {
    db.notifications.forEach((n) => (n.isRead = true));
    saveStoredDb(db);
    return makeJsonResponse(db.notifications);
  }

  // 17. Kalender Akademik
  if (pathname === '/api/calendar') {
    if (method === 'GET') return makeJsonResponse(db.calendarEvents || []);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak: Hanya Admin/Kepala Madrasah/Guru.' }, 403);
      }
      const body = parseBody(init);
      const newEv: AcademicCalendarEvent = {
        id: `cal-${Date.now()}`,
        title: body.title || 'Agenda Baru',
        date: body.date || '2025-12-20',
        endDate: body.endDate || undefined,
        category: body.category || 'Akademik',
        location: body.location || 'Madrasah Aliyah EL-BAYAN',
        organizer: body.organizer || actor.name,
        description: body.description || '',
        isImportant: Boolean(body.isImportant),
      };
      db.calendarEvents.push(newEv);
      db.calendarEvents.sort((a, b) => a.date.localeCompare(b.date));
      appendLocalLog(db, actor, `Menambahkan agenda kalender: ${newEv.title}`, 'Akademik', newEv.date);
      saveStoredDb(db);
      return makeJsonResponse(newEv);
    }
  }

  if (pathname.startsWith('/api/calendar/') && method === 'DELETE') {
    const actor = getAuthUserFromInit(db, init);
    if (!actor || !['admin', 'kepsek'].includes(actor.role)) {
      return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
    }
    const id = pathname.split('/')[3];
    db.calendarEvents = db.calendarEvents.filter((e) => e.id !== id);
    appendLocalLog(db, actor, `Menghapus agenda kalender (${id})`, 'Akademik', 'Kalender Akademik');
    saveStoredDb(db);
    return makeJsonResponse({ success: true });
  }

  // 18. Perpustakaan Digital
  if (pathname === '/api/library') {
    if (method === 'GET') return makeJsonResponse(db.libraryBooks || []);
    if (method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      const newBook: DigitalBook = {
        id: `lib-${Date.now()}`,
        title: body.title || 'E-Book Baru',
        author: body.author || actor.name,
        publisher: body.publisher || 'Pustaka MA EL-BAYAN',
        year: body.year || '2025',
        category: body.category || 'Buku Pelajaran',
        pages: Number(body.pages) || 120,
        isbn: body.isbn || '978-623-8104-99-0',
        coverTone: body.coverTone || 'emerald',
        summary: body.summary || '',
        chapters: [
          {
            title: body.chapterTitle || 'Bab 1: Pengantar',
            content: body.chapterContent || body.summary || '',
          },
        ],
        readsCount: 1,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.libraryBooks.unshift(newBook);
      appendLocalLog(db, actor, `Menambahkan e-book: ${newBook.title}`, 'Pembelajaran', 'Perpustakaan Digital');
      saveStoredDb(db);
      return makeJsonResponse(newBook);
    }
  }

  if (pathname.startsWith('/api/library/')) {
    const parts = pathname.split('/');
    const bookId = parts[3];
    if (parts[4] === 'read' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const book = db.libraryBooks.find((b) => b.id === bookId);
      if (book) {
        book.readsCount = (book.readsCount || 0) + 1;
        if (actor) {
          appendLocalLog(db, actor, `Membaca e-book: ${book.title}`, 'Pembelajaran', 'Perpustakaan Digital');
        }
        saveStoredDb(db);
      }
      return makeJsonResponse(book || { success: true });
    }
    if (method === 'DELETE') {
      const actor = getAuthUserFromInit(db, init);
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      db.libraryBooks = db.libraryBooks.filter((b) => b.id !== bookId);
      appendLocalLog(db, actor, `Menghapus koleksi e-book (${bookId})`, 'Pembelajaran', 'Perpustakaan Digital');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 19. Activity Logs
  if (pathname === '/api/activity-logs') {
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      const isExecutive = !actor || actor.role === 'admin' || actor.role === 'kepsek';
      return makeJsonResponse(
        isExecutive ? db.activityLogs || [] : (db.activityLogs || []).filter((l) => l.userId === actor?.id)
      );
    }
    if (method === 'POST' && actor) {
      const body = parseBody(init);
      appendLocalLog(db, actor, body.action || 'Aktivitas Sistem', body.category || 'Pembelajaran', body.target || 'Portal');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 20. Backup & Restore
  if (pathname === '/api/admin/backup' && method === 'GET') {
    const actor = getAuthUserFromInit(db, init);
    if (!actor || !['admin', 'kepsek'].includes(actor.role)) {
      return makeJsonResponse({ error: 'Akses ditolak: Khusus Admin & Kepala Madrasah.' }, 403);
    }
    const payloadObj = {
      meta: {
        system: 'E-Learning MA EL-BAYAN',
        exportedAt: new Date().toLocaleString('id-ID') + ' WIB',
        exportedBy: actor.name,
        academicYear: db.settings.activeAcademicYear,
        semester: db.settings.activeSemester,
      },
      data: db,
    };
    const fileName = `Backup_MA_ElBayan_${new Date().toISOString().slice(0, 10)}.json`;
    const snapshot: BackupSnapshotMeta = {
      id: `bkp-${Date.now()}`,
      fileName,
      createdAt: new Date().toLocaleString('id-ID') + ' WIB',
      createdBy: actor.name,
      totalRecords: db.students.length + db.teachers.length + db.grades.length + db.materials.length,
      sizeLabel: `${Math.max(1, Math.round(JSON.stringify(payloadObj).length / 1024))} KB`,
      checksum: `LOCAL:${Date.now().toString(16).slice(-8)}`,
    };
    db.backupHistory.unshift(snapshot);
    appendLocalLog(db, actor, `Mengunduh backup database (${fileName})`, 'Sistem & Keamanan', 'Backup Database');
    saveStoredDb(db);
    return makeJsonResponse({ snapshot, backup: payloadObj });
  }

  if (pathname === '/api/admin/restore' && method === 'POST') {
    const actor = getAuthUserFromInit(db, init);
    if (!actor || actor.role !== 'admin') {
      return makeJsonResponse({ error: 'Akses ditolak: Pemulihan database hanya untuk Administrator.' }, 403);
    }
    const body = parseBody(init);
    const data = body.backup?.data || body.backup;
    if (!data || !Array.isArray(data.students) || !Array.isArray(data.teachers)) {
      return makeJsonResponse({ error: 'Format file backup tidak valid.' }, 400);
    }
    Object.assign(db, data);
    appendLocalLog(db, actor, 'Memulihkan database dari file backup JSON', 'Sistem & Keamanan', 'Backup & Restore');
    saveStoredDb(db);
    return makeJsonResponse({ success: true, message: 'Database berhasil dipulihkan.' });
  }

  // Default fallback for any unhandled /api
  return makeJsonResponse({ message: 'OK', success: true });
}
