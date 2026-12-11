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
let activeMemoryToken = '';
const localFailedLogins = new Map<string, { count: number; lockedUntil: number }>();
const localRevokedTokens = new Set<string>();

interface ClientDatabase {
  settings: SchoolSettings;
  users: (UserAccount & {
    passwordHash?: string;
    salt?: string;
    sessionVersion?: number;
    plainPassword?: string;
  })[];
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
      mergeMultiClassSeeds(parsed);
      migrateLocalStudentUsers(parsed);
      syncLocalTeacherUsers(parsed);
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
  mergeMultiClassSeeds(cloned);
  migrateLocalStudentUsers(cloned);
  syncLocalTeacherUsers(cloned);
  saveStoredDb(cloned);
  return cloned;
}

function migrateLocalStudentUsers(db: ClientDatabase): void {
  if (Array.isArray(db.students)) {
    const seen = new Set<string>();
    const midsL = ['Arif', 'Bagus', 'Cahya', 'Dharma', 'Faris', 'Ghalib', 'Hanif', 'Ihsan', 'Jauhar', 'Kamil'];
    const midsP = ['Amalia', 'Balqis', 'Dahlia', 'Farhana', 'Ghina', 'Hana', 'Inayah', 'Jihan', 'Kamila', 'Luthfiyah'];
    db.students.forEach((st, idx) => {
      st.name = st.name.replace('Adنان', 'Adnan');
      if (seen.has(st.name.toLowerCase())) {
        const parts = st.name.split(' ');
        const mids = st.gender === 'L' ? midsL : midsP;
        let step = 0;
        let cand = st.name;
        while (seen.has(cand.toLowerCase())) {
          cand = parts.length >= 2 && step < mids.length
            ? `${parts[0]} ${mids[(idx + step) % mids.length]} ${parts.slice(1).join(' ')}`
            : `${st.name} ${step + 2}`;
          step++;
        }
        st.name = cand;
      }
      seen.add(st.name.toLowerCase());
    });
  }
  if (Array.isArray(db.teachers)) {
    const seenTeachers = new Set<string>();
    db.teachers.forEach((t, idx) => {
      if (t.name.startsWith('taufik ')) {
        t.name = t.name.replace(/^taufik /, 'Taufik ');
      }
      if (seenTeachers.has(t.name.toLowerCase())) {
        t.name = `${t.name} (${idx + 1})`;
      }
      seenTeachers.add(t.name.toLowerCase());
    });
  }
  if (Array.isArray(db.users)) {
    for (const u of db.users as any[]) {
      if (u.role === 'siswa') {
        if (u.username === 'siswa' || /^\d+$/.test(String(u.username || ''))) {
          u.username = u.name;
        }
        if (!u.plainPassword || u.plainPassword === 'password123') {
          u.plainPassword = '1234';
        }
      }
    }
  }
}

function deriveLocalTeacherUsername(
  teacher: Pick<TeacherData, 'id' | 'name' | 'email' | 'username'>,
  usedUsernames: Set<string>
): string {
  if (teacher.id === 'tchr-1') {
    usedUsernames.add('guru');
    return 'guru';
  }
  const emailPrefix = String(teacher.email || '')
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  const slugName = String(teacher.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 24);
  const rawPreferred = String(teacher.username || '').trim();
  const base = (rawPreferred && !rawPreferred.includes(' ') ? rawPreferred.toLowerCase() : '') || emailPrefix || slugName || teacher.id;

  let candidate = base;
  let counter = 2;
  while (usedUsernames.has(candidate.toLowerCase())) {
    candidate = `${base}${counter}`;
    counter++;
  }
  usedUsernames.add(candidate.toLowerCase());
  return candidate;
}

function syncLocalTeacherUsers(db: ClientDatabase): void {
  if (!Array.isArray(db.teachers)) return;
  if (!Array.isArray(db.users)) db.users = [];

  const usedUsernames = new Set<string>(
    db.users
      .filter((u) => u.role !== 'guru')
      .map((u) => String(u.username || '').trim().toLowerCase())
      .filter(Boolean)
  );
  for (const u of db.users) {
    if (u.role === 'guru' && u.username) {
      if (u.id === 'usr-guru' || (u.username !== u.name && !u.username.includes(' '))) {
        usedUsernames.add(u.username.toLowerCase());
      }
    }
  }

  for (const teacher of db.teachers) {
    const targetId = teacher.id === 'tchr-1' ? 'usr-guru' : `usr-${teacher.id}`;
    const existing = db.users.find(
      (u) =>
        u.id === targetId ||
        (u.role === 'guru' &&
          (u.nipOrNisn === teacher.nip ||
            (teacher.email && u.email.toLowerCase() === teacher.email.toLowerCase())))
    );
    if (existing) {
      existing.status = teacher.active === false ? 'Nonaktif' : 'Aktif';
      if (!existing.sessionVersion) existing.sessionVersion = 1;
      if (existing.id !== 'usr-guru' && (!existing.username || existing.username === existing.name)) {
        const nextUname = deriveLocalTeacherUsername(teacher, usedUsernames);
        existing.username = nextUname;
        teacher.username = nextUname;
      } else if (teacher.username !== existing.username) {
        teacher.username = existing.username;
      }
      if (!existing.subjectSpecialty && teacher.subject) existing.subjectSpecialty = teacher.subject;
      if (!existing.avatarUrl && teacher.avatarUrl) existing.avatarUrl = teacher.avatarUrl;
      else if (!teacher.avatarUrl && existing.avatarUrl) teacher.avatarUrl = existing.avatarUrl;
    } else {
      const username = deriveLocalTeacherUsername(teacher, usedUsernames);
      teacher.username = username;
      db.users.push({
        id: targetId,
        name: teacher.name,
        username,
        email: teacher.email || `${username}@maelbayan.sch.id`,
        role: 'guru',
        roleLabel: 'Guru',
        nipOrNisn: teacher.nip,
        subjectSpecialty: teacher.subject,
        phone: teacher.phone || '0812-0000-0000',
        avatarUrl: teacher.avatarUrl,
        status: teacher.active === false ? 'Nonaktif' : 'Aktif',
        createdAt: new Date().toISOString().slice(0, 10),
        plainPassword: teacher.id === 'tchr-1' ? 'password123' : '1234',
        sessionVersion: 1,
      });
    }
  }

  // Clean up any legacy operator accounts if stored in local fallback DB
  db.users = db.users.filter((u) => (u.role as string) !== 'operator' && u.id !== 'usr-operator');

  if (Array.isArray(db.grades) && Array.isArray(db.subjects)) {
    for (const grd of db.grades) {
      if (!grd.teacherName) {
        const matchedSub = db.subjects.find(
          (s) => s.name.toLowerCase() === grd.subjectName.toLowerCase()
        );
        if (matchedSub?.teacherName) {
          grd.teacherName = matchedSub.teacherName;
        }
      }
    }
  }
}

function mergeMultiClassSeeds(db: ClientDatabase): void {
  if (Array.isArray(db.grades) && !db.grades.some((g) => g.id === 'grd-11')) {
    const extraGrades: AcademicGrade[] = [
      { id: 'grd-11', studentId: 'std-9', nisn: '0084921042', studentName: 'Zahra Amalia Fitri', className: 'Kelas X-B', subjectName: 'Fisika', semester: 'Ganjil 2025/2026', tugasScore: 92, uhScore: 90, utsScore: 89, uasScore: 93, finalScore: 91.0, predicate: 'A', description: 'Unggul dalam analisis eksperimen kinematika dan dinamika gerak.' },
      { id: 'grd-12', studentId: 'std-9', nisn: '0084921042', studentName: 'Zahra Amalia Fitri', className: 'Kelas X-B', subjectName: 'Kimia', semester: 'Ganjil 2025/2026', tugasScore: 90, uhScore: 88, utsScore: 91, uasScore: 92, finalScore: 90.3, predicate: 'A', description: 'Sangat baik dalam stoikiometri dan ikatan kimia dasar.' },
      { id: 'grd-13', studentId: 'std-10', nisn: '0084921043', studentName: 'Ilham Nur Wahid', className: 'Kelas X-B', subjectName: 'Informatika', semester: 'Ganjil 2025/2026', tugasScore: 95, uhScore: 92, utsScore: 93, uasScore: 96, finalScore: 94.0, predicate: 'A', description: 'Sangat mahir dalam algoritma pemrograman terstruktur.' },
      { id: 'grd-14', studentId: 'std-11', nisn: '0074921044', studentName: 'Rania Salsabila Putri', className: 'Kelas XI-MIPA 1', subjectName: 'Biologi', semester: 'Ganjil 2025/2026', tugasScore: 93, uhScore: 91, utsScore: 92, uasScore: 94, finalScore: 92.5, predicate: 'A', description: 'Sangat baik dalam memahami struktur sel, jaringan, dan sistem organ.' },
      { id: 'grd-15', studentId: 'std-11', nisn: '0074921044', studentName: 'Rania Salsabila Putri', className: 'Kelas XI-MIPA 1', subjectName: 'Matematika Peminatan', semester: 'Ganjil 2025/2026', tugasScore: 90, uhScore: 88, utsScore: 89, uasScore: 91, finalScore: 89.5, predicate: 'B', description: 'Terampil menyelesaikan persamaan trigonometri dan polinomial.' },
      { id: 'grd-16', studentId: 'std-12', nisn: '0074921045', studentName: 'Muhammad Hafidz Qurani', className: 'Kelas XI-Keagamaan', subjectName: 'Ushul Fikih', semester: 'Ganjil 2025/2026', tugasScore: 96, uhScore: 95, utsScore: 94, uasScore: 97, finalScore: 95.5, predicate: 'A', description: 'Penguasaan kaidah ushuliyyah dan istinbath hukum sangat mendalam.' },
      { id: 'grd-17', studentId: 'std-12', nisn: '0074921045', studentName: 'Muhammad Hafidz Qurani', className: 'Kelas XI-Keagamaan', subjectName: 'Ilmu Tafsir', semester: 'Ganjil 2025/2026', tugasScore: 95, uhScore: 93, utsScore: 94, uasScore: 96, finalScore: 94.5, predicate: 'A', description: "Mampu membedakan manhaj tafsir bil ma'tsur dan bir ra'yi secara akurat." },
      { id: 'grd-18', studentId: 'std-13', nisn: '0064921046', studentName: 'Aulia Rahman Siddiq', className: 'Kelas XII-MIPA 1', subjectName: 'Fisika', semester: 'Ganjil 2025/2026', tugasScore: 91, uhScore: 89, utsScore: 92, uasScore: 94, finalScore: 91.5, predicate: 'A', description: 'Sangat baik dalam rangkaian listrik arus bolak-balik dan induksi elektromagnetik.' },
      { id: 'grd-19', studentId: 'std-14', nisn: '0064921047', studentName: 'Najwa Shihab Al-Bayan', className: 'Kelas XII-IPS 1', subjectName: 'Ekonomi', semester: 'Ganjil 2025/2026', tugasScore: 94, uhScore: 92, utsScore: 93, uasScore: 95, finalScore: 93.5, predicate: 'A', description: 'Sangat kompeten dalam akuntansi perusahaan jasa, dagang, dan ekonomi syariah.' },
      { id: 'grd-20', studentId: 'std-14', nisn: '0064921047', studentName: 'Najwa Shihab Al-Bayan', className: 'Kelas XII-IPS 1', subjectName: 'Sosiologi', semester: 'Ganjil 2025/2026', tugasScore: 91, uhScore: 90, utsScore: 90, uasScore: 92, finalScore: 90.8, predicate: 'A', description: 'Kritis dan objektif dalam menganalisis perubahan sosial masyarakat.' },
    ];
    db.grades.push(...extraGrades);
  }
  if (Array.isArray(db.schedules) && !db.schedules.some((s) => s.id === 'sch-15')) {
    const extraSchedules: ScheduleItem[] = [
      { id: 'sch-15', day: 'Senin', startTime: '07:00', endTime: '08:40', subjectName: 'Fisika', className: 'Kelas X-B', teacherName: 'Bambang Suryono, S.Si., M.Pd', room: 'R.102', colorDot: 'emerald' },
      { id: 'sch-16', day: 'Senin', startTime: '08:50', endTime: '10:30', subjectName: 'Informatika', className: 'Kelas X-B', teacherName: 'Ilham Maulana, S.Kom', room: 'Lab Komputer', colorDot: 'blue' },
      { id: 'sch-17', day: 'Selasa', startTime: '07:00', endTime: '08:40', subjectName: 'Ekonomi', className: 'Kelas X-C', teacherName: 'Taufik Hidayat, S.E., M.M.', room: 'R.103', colorDot: 'amber' },
      { id: 'sch-18', day: 'Senin', startTime: '07:00', endTime: '08:40', subjectName: 'Biologi', className: 'Kelas XI-MIPA 1', teacherName: 'Dr. Rina Wulandari, M.Pd', room: 'Lab Biologi', colorDot: 'emerald' },
      { id: 'sch-19', day: 'Senin', startTime: '08:50', endTime: '10:30', subjectName: 'Matematika Peminatan', className: 'Kelas XI-MIPA 1', teacherName: 'Hendra Kusuma, S.Pd., M.Si', room: 'R.201', colorDot: 'purple' },
      { id: 'sch-20', day: 'Senin', startTime: '07:00', endTime: '08:40', subjectName: 'Ilmu Tafsir', className: 'Kelas XI-Keagamaan', teacherName: 'Ustadz H. Muhammad Ridwan, Lc., M.Ag', room: 'R.204', colorDot: 'emerald' },
      { id: 'sch-21', day: 'Senin', startTime: '07:00', endTime: '08:40', subjectName: 'Fisika', className: 'Kelas XII-MIPA 1', teacherName: 'Bambang Suryono, S.Si., M.Pd', room: 'R.301', colorDot: 'blue' },
      { id: 'sch-22', day: 'Senin', startTime: '08:50', endTime: '10:30', subjectName: 'Ekonomi', className: 'Kelas XII-IPS 1', teacherName: 'Taufik Hidayat, S.E., M.M.', room: 'R.303', colorDot: 'amber' },
    ];
    db.schedules.push(...extraSchedules);
  }
  if (Array.isArray(db.attendance) && !db.attendance.some((a) => a.id === 'attd-3')) {
    db.attendance.push(
      {
        id: 'attd-3',
        date: '2025-12-08',
        className: 'Kelas X-B',
        subjectName: 'Fisika',
        teacherName: 'Bambang Suryono, S.Si., M.Pd',
        topic: 'Pertemuan 14: Hukum Kekekalan Energi Mekanik',
        entries: [
          { studentId: 'std-9', nisn: '0084921042', studentName: 'Zahra Amalia Fitri', status: 'Hadir', note: 'Aktif praktikum' },
          { studentId: 'std-10', nisn: '0084921043', studentName: 'Ilham Nur Wahid', status: 'Hadir', note: 'Hadir tepat waktu' },
        ],
      },
      {
        id: 'attd-4',
        date: '2025-12-08',
        className: 'Kelas XI-Keagamaan',
        subjectName: 'Ushul Fikih',
        teacherName: 'Ustadz H. Zainuddin, Lc.',
        topic: 'Pertemuan 12: Qiyas & Maslahah Mursalah dalam Konteks Modern',
        entries: [
          { studentId: 'std-12', nisn: '0074921045', studentName: 'Muhammad Hafidz Qurani', status: 'Hadir', note: 'Presentasi kelompok sangat baik' },
        ],
      },
      {
        id: 'attd-5',
        date: '2025-12-08',
        className: 'Kelas XII-MIPA 1',
        subjectName: 'Biologi',
        teacherName: 'Dr. Rina Wulandari, M.Pd',
        topic: 'Pertemuan 15: Genetika & Sintesis Protein',
        entries: [
          { studentId: 'std-13', nisn: '0064921046', studentName: 'Aulia Rahman Siddiq', status: 'Hadir', note: 'Tepat waktu' },
        ],
      }
    );
  }
}

function ensureLocalStudentUser(db: ClientDatabase, student: StudentData): any {
  const targetId = student.id === 'std-1' ? 'usr-siswa' : `usr-${student.id}`;
  let existing = db.users.find(
    (u) =>
      u.id === targetId ||
      (u.role === 'siswa' &&
        (u.nipOrNisn === student.nisn ||
          u.name.toLowerCase() === student.name.toLowerCase() ||
          u.email.toLowerCase() === student.email.toLowerCase()))
  );
  if (existing) {
    if (existing.username === 'siswa' || /^\d+$/.test(existing.username)) {
      existing.username = student.name;
      saveStoredDb(db);
    }
    return existing;
  }
  const created: any = {
    id: targetId,
    name: student.name,
    username: student.name,
    email: student.email || `siswa.${student.nisn}@maelbayan.sch.id`,
    role: 'siswa',
    roleLabel: 'Siswa',
    nipOrNisn: student.nisn,
    className: student.className,
    majorName: student.major,
    phone: '0857-0000-0000',
    status: student.status === 'Aktif' ? 'Aktif' : 'Nonaktif',
    createdAt: new Date().toISOString().slice(0, 10),
    plainPassword: '1234',
  };
  db.users.push(created);
  saveStoredDb(db);
  return created;
}

function findLocalTeacherForUser(db: ClientDatabase, user: Pick<UserAccount, 'id' | 'name' | 'email' | 'nipOrNisn'>) {
  const tId = user.id === 'usr-guru' ? 'tchr-1' : user.id.startsWith('usr-tchr-') ? user.id.replace(/^usr-/, '') : undefined;
  return db.teachers.find(
    (t) =>
      (tId && t.id === tId) ||
      (user.nipOrNisn && user.nipOrNisn !== '-' && t.nip === user.nipOrNisn) ||
      (user.email && t.email.toLowerCase() === user.email.toLowerCase()) ||
      t.name.toLowerCase() === user.name.toLowerCase()
  );
}

function findLocalUserForTeacher(db: ClientDatabase, teacher: TeacherData) {
  const targetId = teacher.id === 'tchr-1' ? 'usr-guru' : `usr-${teacher.id}`;
  return db.users.find(
    (u) =>
      u.id === targetId ||
      (u.role === 'guru' &&
        ((teacher.nip && u.nipOrNisn === teacher.nip) ||
          (teacher.email && u.email.toLowerCase() === teacher.email.toLowerCase()) ||
          u.name.toLowerCase() === teacher.name.toLowerCase()))
  );
}

interface LocalTeacherScope {
  teacher: TeacherData | undefined;
  userId: string;
  userName: string;
  taughtSubjects: Set<string>;
  taughtClasses: Set<string>;
}

function getLocalTeacherScope(db: ClientDatabase, user: UserAccount): LocalTeacherScope {
  const teacher = findLocalTeacherForUser(db, user);
  const names = new Set<string>();
  if (user.name) names.add(user.name.trim().toLowerCase());
  if (teacher?.name) names.add(teacher.name.trim().toLowerCase());

  const taughtSubjects = new Set<string>();
  if (user.subjectSpecialty) {
    user.subjectSpecialty.split(/[,;&]+/).map((s) => s.trim().toLowerCase()).filter(Boolean).forEach((s) => taughtSubjects.add(s));
  }
  if (teacher?.subject) {
    teacher.subject.split(/[,;&]+/).map((s) => s.trim().toLowerCase()).filter(Boolean).forEach((s) => taughtSubjects.add(s));
  }
  for (const sub of db.subjects || []) {
    if (sub.teacherName && names.has(sub.teacherName.trim().toLowerCase())) {
      taughtSubjects.add(sub.name.trim().toLowerCase());
    }
  }

  const taughtClasses = new Set<string>();
  for (const sch of db.schedules || []) {
    const schTeacher = String(sch.teacherName || '').trim().toLowerCase();
    const schSubject = String(sch.subjectName || '').trim().toLowerCase();
    if (names.has(schTeacher) || (schTeacher === '' && taughtSubjects.has(schSubject))) {
      taughtClasses.add(sch.className);
    }
  }

  return { teacher, userId: user.id, userName: user.name, taughtSubjects, taughtClasses };
}

function canLocalTeacherAccessRecord(
  scope: LocalTeacherScope,
  record: { id?: string; teacherId?: string; teacherName?: string; subjectName?: string },
  allowCuratedCurriculum = false
): boolean {
  if (record.teacherId) {
    return record.teacherId === scope.userId || Boolean(scope.teacher && record.teacherId === scope.teacher.id);
  }
  const ownerName = String(record.teacherName || '').trim().toLowerCase();
  const matchName =
    ownerName === scope.userName.trim().toLowerCase() ||
    (scope.teacher ? ownerName === scope.teacher.name.trim().toLowerCase() : false);
  if (ownerName) {
    if (matchName) return true;
    if (
      allowCuratedCurriculum &&
      record.id &&
      /^mat-\d+$/i.test(record.id) &&
      record.subjectName &&
      scope.taughtSubjects.has(record.subjectName.trim().toLowerCase())
    ) {
      return true;
    }
    return false;
  }
  return Boolean(record.subjectName && scope.taughtSubjects.has(record.subjectName.trim().toLowerCase()));
}

function getLocalScopedSubjectsForTeacher(db: ClientDatabase, scope: LocalTeacherScope): Subject[] {
  const matched = db.subjects.filter(
    (s) =>
      scope.taughtSubjects.has(s.name.trim().toLowerCase()) ||
      s.teacherName.trim().toLowerCase() === scope.userName.trim().toLowerCase() ||
      (scope.teacher && s.teacherName.trim().toLowerCase() === scope.teacher.name.trim().toLowerCase())
  );
  if (matched.length > 0) return matched;
  const fallbackName = scope.teacher?.subject || Array.from(scope.taughtSubjects)[0];
  if (fallbackName) {
    return [
      {
        id: `sub-custom-${scope.userId}`,
        code: 'MP-GURU',
        name: fallbackName,
        category: 'Umum (Wajib)',
        gradeLevels: 'X, XI, XII',
        teacherName: scope.teacher?.name || scope.userName,
        hoursPerWeek: 4,
        kkm: 75,
      },
    ];
  }
  return db.subjects;
}

function ensureLocalTeacherUser(db: ClientDatabase, teacher: TeacherData): any {
  const targetId = teacher.id === 'tchr-1' ? 'usr-guru' : `usr-${teacher.id}`;
  const existing = findLocalUserForTeacher(db, teacher);
  if (existing) {
    const desiredStatus: UserAccount['status'] = teacher.active === false ? 'Nonaktif' : 'Aktif';
    if (existing.status !== desiredStatus) {
      existing.status = desiredStatus;
      saveStoredDb(db);
    }
    return existing;
  }
  const usedUsernames = new Set(db.users.map((u) => String(u.username || '').trim().toLowerCase()).filter(Boolean));
  const username = deriveLocalTeacherUsername(teacher, usedUsernames);
  teacher.username = username;
  const created: any = {
    id: targetId,
    name: teacher.name,
    username,
    email: teacher.email || `${username}@maelbayan.sch.id`,
    role: 'guru',
    roleLabel: 'Guru',
    nipOrNisn: teacher.nip,
    subjectSpecialty: teacher.subject,
    phone: teacher.phone || '0812-0000-0000',
    avatarUrl: teacher.avatarUrl,
    status: teacher.active === false ? 'Nonaktif' : 'Aktif',
    createdAt: new Date().toISOString().slice(0, 10),
    plainPassword: teacher.id === 'tchr-1' ? 'password123' : '1234',
    sessionVersion: 1,
  };
  db.users.push(created);
  saveStoredDb(db);
  return created;
}

function getAuthUserFromInit(db: ClientDatabase, init?: RequestInit): UserAccount | null {
  const authHeader =
    init?.headers && typeof (init.headers as any).get === 'function'
      ? (init.headers as any).get('Authorization')
      : (init?.headers as any)?.['Authorization'];
  const tk = authHeader ? String(authHeader).replace('Bearer ', '') : activeMemoryToken;
  if (!tk || localRevokedTokens.has(tk)) return null;
  if (tk.startsWith('elbayan-token-')) {
    const vMatch = tk.match(/^elbayan-token-(.+)-v(\d+)-[a-z0-9]+$/i);
    let user: any = null;
    let tokenVersion: number | null = null;
    if (vMatch) {
      tokenVersion = Number(vMatch[2]);
      user = db.users.find((u) => u.id === vMatch[1]);
    } else {
      const raw = tk.replace('elbayan-token-', '');
      user = db.users.find((u) => raw === u.id || raw.startsWith(`${u.id}-`));
      if (!user && raw.startsWith('usr-std-')) {
        const stdId = raw.replace('usr-', '').replace(/-[^-]+$/, '');
        const st = db.students.find((s) => s.id === stdId);
        if (st) user = ensureLocalStudentUser(db, st);
      }
      if (!user && raw.startsWith('usr-tchr-')) {
        const tchrId = raw.replace('usr-', '').replace(/-[^-]+$/, '');
        const tchr = db.teachers.find((t) => t.id === tchrId);
        if (tchr) user = ensureLocalTeacherUser(db, tchr);
      }
    }
    if (!user || user.status !== 'Aktif') return null;
    if (tokenVersion !== null && (user.sessionVersion || 1) !== tokenVersion) return null;
    if (user.role === 'guru') {
      const tchr = findLocalTeacherForUser(db, user);
      if (tchr && tchr.active === false) return null;
    }
    return sanitizeUser(user);
  }
  return null;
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
  const { passwordHash, salt, sessionVersion, plainPassword, ...safe } = u;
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
      classes: db.classes,
      subjects: db.subjects.slice(0, 12),
      announcements: db.announcements.slice(0, 4),
      schedules: db.schedules.slice(0, 6),
      sampleStudents: db.students.slice(0, 24),
    });
  }

  // 2. GET /api/auth/me
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = getAuthUserFromInit(db, init);
    if (!user) {
      return makeJsonResponse({ error: 'Sesi tidak valid. Silakan login kembali.' }, 401);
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
      const trimmedNewPw = body.newPassword !== undefined ? String(body.newPassword).trim() : '';
      if (trimmedNewPw.length > 0 && trimmedNewPw.length < 4) {
        return makeJsonResponse({ error: 'Password baru minimal 4 karakter.' }, 400);
      }
      const existingPw =
        db.users[idx].plainPassword ||
        (db.users[idx].role === 'siswa' || (db.users[idx].role === 'guru' && db.users[idx].id !== 'usr-guru') ? '1234' : 'password123');
      if (trimmedNewPw.length > 0) {
        if (!body.currentPassword || !String(body.currentPassword).trim()) {
          return makeJsonResponse({ error: 'Password saat ini wajib diisi untuk mengganti password.' }, 400);
        }
        if (String(body.currentPassword) !== existingPw) {
          return makeJsonResponse({ error: 'Password saat ini tidak sesuai.' }, 401);
        }
      }
      const oldName = db.users[idx].name;
      const newName = body.name ? String(body.name).trim() : oldName;
      if (body.name && newName) {
        db.users[idx].name = newName;
        if (db.users[idx].role === 'siswa') {
          db.users[idx].username = newName;
        } else if (db.users[idx].role === 'guru' && db.users[idx].username === oldName) {
          db.users[idx].username = newName;
        }
      }
      if (body.email) db.users[idx].email = String(body.email).trim();
      if (body.phone !== undefined) db.users[idx].phone = String(body.phone).trim();
      if (body.nipOrNisn) db.users[idx].nipOrNisn = String(body.nipOrNisn).trim();
      if (body.subjectSpecialty !== undefined && (actor.role === 'admin' || actor.role === 'kepsek')) {
        db.users[idx].subjectSpecialty = String(body.subjectSpecialty).trim();
      }
      if (body.avatarUrl !== undefined) db.users[idx].avatarUrl = body.avatarUrl;
      let nextToken: string | undefined;
      if (trimmedNewPw.length >= 4) {
        db.users[idx].plainPassword = trimmedNewPw;
        db.users[idx].sessionVersion = (db.users[idx].sessionVersion || 1) + 1;
        nextToken = `elbayan-token-${db.users[idx].id}-v${db.users[idx].sessionVersion}-${Date.now().toString(16)}`;
        activeMemoryToken = nextToken;
      }
      if (db.users[idx].role === 'guru') {
        const tchr = findLocalTeacherForUser(db, db.users[idx]);
        if (tchr) {
          tchr.name = db.users[idx].name;
          tchr.email = db.users[idx].email;
          tchr.phone = db.users[idx].phone || tchr.phone;
          tchr.nip = db.users[idx].nipOrNisn || tchr.nip;
          if (body.avatarUrl !== undefined) tchr.avatarUrl = body.avatarUrl;
        }
      } else if (db.users[idx].role === 'kepsek') {
        if (body.name) db.settings.headmasterName = db.users[idx].name;
        if (body.nipOrNisn) db.settings.headmasterNip = db.users[idx].nipOrNisn;
      }
      appendLocalLog(
        db,
        db.users[idx],
        trimmedNewPw.length >= 4 ? 'Mengubah password & profil akun pribadi' : 'Memperbarui profil akun pribadi',
        'Sistem & Keamanan',
        db.users[idx].name
      );
      saveStoredDb(db);
      return makeJsonResponse({ user: sanitizeUser(db.users[idx]), settings: db.settings, ...(nextToken ? { token: nextToken } : {}) });
    }
    return makeJsonResponse({ error: 'Pengguna tidak ditemukan.' }, 404);
  }

  // 3. POST /api/auth/login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = parseBody(init);
    const id = String(body.identifier || body.username || body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const validRoles: UserRole[] = ['siswa', 'guru', 'admin', 'kepsek'];
    const requestedRole: UserRole | undefined = validRoles.includes(body.selectedRole)
      ? (body.selectedRole as UserRole)
      : body.loginScope === 'guru'
        ? 'guru'
        : undefined;
    const roleLabels: Record<UserRole, string> = {
      siswa: 'Siswa',
      guru: 'Guru',
      admin: 'Admin',
      kepsek: 'Kepala Sekolah',
    };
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

    let user: any;
    if (requestedRole === 'guru') {
      user = db.users.find(
        (u) =>
          u.role === 'guru' &&
          (u.username.toLowerCase() === id ||
            u.email.toLowerCase() === id ||
            u.nipOrNisn.toLowerCase() === id ||
            u.name.toLowerCase() === id)
      );
      if (!user) {
        const matchedTeacher = db.teachers.find(
          (t) =>
            (t.username && t.username.toLowerCase() === id) ||
            t.nip.toLowerCase() === id ||
            t.email.toLowerCase() === id ||
            t.name.toLowerCase() === id
        );
        if (matchedTeacher) {
          user = ensureLocalTeacherUser(db, matchedTeacher);
        }
      }
    } else if (requestedRole === 'siswa') {
      user = db.users.find(
        (u) =>
          u.role === 'siswa' &&
          (u.username.toLowerCase() === id ||
            u.email.toLowerCase() === id ||
            u.nipOrNisn.toLowerCase() === id ||
            u.name.toLowerCase() === id)
      );
      if (!user) {
        const matchedStudent = db.students.find(
          (s) => s.name.toLowerCase() === id || s.nisn.toLowerCase() === id || s.nis.toLowerCase() === id || s.email.toLowerCase() === id
        );
        if (matchedStudent) {
          user = ensureLocalStudentUser(db, matchedStudent);
        }
      }
    } else if (requestedRole) {
      user = db.users.find(
        (u) =>
          u.role === requestedRole &&
          (u.username.toLowerCase() === id ||
            u.email.toLowerCase() === id ||
            u.nipOrNisn.toLowerCase() === id ||
            u.name.toLowerCase() === id)
      );
    } else {
      user = db.users.find((u) => u.username.toLowerCase() === id);
      if (!user) {
        const matchedTeacher = db.teachers.find(
          (t) =>
            (t.username && t.username.toLowerCase() === id) ||
            t.nip.toLowerCase() === id ||
            t.email.toLowerCase() === id ||
            t.name.toLowerCase() === id
        );
        if (matchedTeacher) {
          user = ensureLocalTeacherUser(db, matchedTeacher);
        }
      }
      if (!user) {
        const matchedStudent = db.students.find(
          (s) => s.name.toLowerCase() === id || s.nisn.toLowerCase() === id || s.nis.toLowerCase() === id || s.email.toLowerCase() === id
        );
        if (matchedStudent) {
          user = ensureLocalStudentUser(db, matchedStudent);
        }
      }
      if (!user) {
        user = db.users.find((u) => u.email.toLowerCase() === id || u.name.toLowerCase() === id || u.nipOrNisn.toLowerCase() === id);
      }
    }

    if (!user && requestedRole) {
      const otherUser = db.users.find(
        (u) =>
          u.role !== requestedRole &&
          (u.username.toLowerCase() === id || u.email.toLowerCase() === id || u.nipOrNisn.toLowerCase() === id || u.name.toLowerCase() === id)
      );
      const otherTeacher =
        requestedRole !== 'guru'
          ? db.teachers.find(
              (t) => (t.username && t.username.toLowerCase() === id) || t.nip.toLowerCase() === id || t.email.toLowerCase() === id || t.name.toLowerCase() === id
            )
          : undefined;
      const otherStudent =
        requestedRole !== 'siswa'
          ? db.students.find((s) => s.name.toLowerCase() === id || s.nisn.toLowerCase() === id || s.nis.toLowerCase() === id || s.email.toLowerCase() === id)
          : undefined;
      if (otherUser || otherTeacher || otherStudent) {
        const actualLabel = otherUser ? roleLabels[otherUser.role] : otherTeacher ? 'Guru' : 'Siswa';
        return makeJsonResponse(
          { error: `Akun ini terdaftar sebagai ${actualLabel}. Silakan pilih jenis akun ${actualLabel} pada halaman login.` },
          403
        );
      }
    }

    if (!user) {
      return makeJsonResponse(
        {
          error: requestedRole
            ? `Akun ${roleLabels[requestedRole]} tidak ditemukan. Periksa Username/Email/Password Anda.`
            : 'Akun tidak ditemukan. Silakan periksa kembali.',
        },
        401
      );
    }

    const linkedTeacher = user.role === 'guru' ? findLocalTeacherForUser(db, user) : undefined;
    if ((user.status && user.status !== 'Aktif') || linkedTeacher?.active === false) {
      appendLocalLog(db, user, 'Percobaan login pada akun nonaktif', 'Autentikasi', 'Portal Login', 'Ditolak');
      saveStoredDb(db);
      return makeJsonResponse({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' }, 403);
    }

    const expectedPw =
      user.plainPassword ||
      (user.role === 'siswa' || (user.role === 'guru' && user.id !== 'usr-guru') ? '1234' : 'password123');
    if (password !== expectedPw) {
      const nextCount = (tracker?.count || 0) + 1;
      localFailedLogins.set(id, { count: nextCount, lockedUntil: nextCount >= 5 ? Date.now() + 180_000 : 0 });
      appendLocalLog(db, user, 'Percobaan login dengan password salah', 'Autentikasi', 'Portal Login', 'Ditolak');
      saveStoredDb(db);
      return makeJsonResponse({ error: 'Password yang Anda masukkan salah.' }, 401);
    }

    localFailedLogins.delete(id);
    const sv = user.sessionVersion || 1;
    const token = `elbayan-token-${user.id}-v${sv}-${Date.now().toString(16)}`;
    activeMemoryToken = token;
    appendLocalLog(db, user, `Login berhasil ke portal (${user.roleLabel})`, 'Autentikasi', 'Portal E-Learning');
    saveStoredDb(db);

    return makeJsonResponse({
      token,
      user: sanitizeUser(user),
      settings: db.settings,
    });
  }

  // 4. POST /api/auth/quick-login & /api/auth/switch-student (Disabled)
  if (pathname === '/api/auth/quick-login' && method === 'POST') {
    return makeJsonResponse(
      { error: 'Masuk instan dinonaktifkan. Silakan login menggunakan username dan password masing-masing.' },
      403
    );
  }

  if (pathname === '/api/auth/switch-student' && method === 'POST') {
    return makeJsonResponse(
      { error: 'Perpindahan akun langsung dinonaktifkan. Setiap siswa harus login dengan username dan password sendiri.' },
      403
    );
  }

  // 4b. POST /api/auth/logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const authHeader =
      init?.headers && typeof (init.headers as any).get === 'function'
        ? (init.headers as any).get('Authorization')
        : (init?.headers as any)?.['Authorization'];
    const tk = authHeader ? String(authHeader).replace('Bearer ', '') : activeMemoryToken;
    if (tk) localRevokedTokens.add(tk);
    const actor = getAuthUserFromInit(db, init);
    if (actor) {
      appendLocalLog(db, actor, 'Logout keluar dari sistem', 'Autentikasi', 'Portal E-Learning');
      saveStoredDb(db);
    }
    activeMemoryToken = '';
    return makeJsonResponse({ success: true });
  }

  // 5. GET /api/state/all
  if (pathname === '/api/state/all' && method === 'GET') {
    const actor = getAuthUserFromInit(db, init);
    const isExecutive = !actor || actor.role === 'admin' || actor.role === 'kepsek';
    const isPrivileged = isExecutive;
    const scope = actor?.role === 'guru' ? getLocalTeacherScope(db, actor) : null;
    return makeJsonResponse({
      settings: db.settings,
      users: isPrivileged ? db.users.map(sanitizeUser) : [actor],
      academicYears: db.academicYears,
      majors: db.majors,
      classes: db.classes,
      subjects: scope ? getLocalScopedSubjectsForTeacher(db, scope) : db.subjects,
      teachers: scope ? (scope.teacher ? [scope.teacher] : []) : db.teachers,
      students: scope && scope.taughtClasses.size > 0 ? db.students.filter((s) => scope.taughtClasses.has(s.className)) : db.students,
      materials: scope ? db.materials.filter((m) => canLocalTeacherAccessRecord(scope, m, true)) : db.materials,
      assignments: scope ? db.assignments.filter((a) => canLocalTeacherAccessRecord(scope, a)) : db.assignments,
      exams: scope ? db.exams.filter((e) => canLocalTeacherAccessRecord(scope, e)) : db.exams,
      attendance: scope ? db.attendance.filter((a) => canLocalTeacherAccessRecord(scope, a)) : db.attendance,
      grades: scope ? db.grades.filter((g) => canLocalTeacherAccessRecord(scope, g)) : db.grades,
      schedules: scope ? db.schedules.filter((s) => canLocalTeacherAccessRecord(scope, s)) : db.schedules,
      forums: db.forums,
      announcements: db.announcements,
      notifications: db.notifications,
      calendarEvents: db.calendarEvents || [],
      libraryBooks: db.libraryBooks || [],
      activityLogs: isPrivileged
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
      if (actor && actor.role !== 'admin') {
        return makeJsonResponse({ error: 'Akses ditolak: Pengaturan sistem dikelola oleh Admin.' }, 403);
      }
      const body = parseBody(init);
      db.settings = { ...db.settings, ...body };
      if (actor) appendLocalLog(db, actor, 'Memperbarui pengaturan identitas madrasah', 'Sistem & Keamanan', 'Pengaturan Sekolah');
      saveStoredDb(db);
      return makeJsonResponse(db.settings);
    }
  }

  // 7. Materials routes
  if (pathname === '/api/materials') {
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        return makeJsonResponse(db.materials.filter((m) => canLocalTeacherAccessRecord(scope, m, true)));
      }
      return makeJsonResponse(db.materials);
    }
    if (method === 'POST') {
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      if (actor.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (scope.taughtSubjects.size > 0 && !scope.taughtSubjects.has(String(body.subjectName || '').trim().toLowerCase())) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang mengelola mata pelajaran Anda.' }, 403);
        }
      }
      const newMat: LearningMaterial = {
        id: `mat-${Date.now()}`,
        title: body.title || 'Materi Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherId: actor.id,
        teacherName: actor.name,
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
      appendLocalLog(db, actor, `Mengunggah materi belajar: ${newMat.title}`, 'Pembelajaran', newMat.subjectName);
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
      if (actor?.role === 'guru' && target) {
        const scope = getLocalTeacherScope(db, actor);
        if (!canLocalTeacherAccessRecord(scope, target, false)) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menghapus materi milik Anda sendiri.' }, 403);
        }
      }
      db.materials = db.materials.filter((m) => m.id !== matId);
      if (actor) appendLocalLog(db, actor, `Menghapus materi: ${target?.title || matId}`, 'Pembelajaran', 'Materi Belajar');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 8. Assignments routes
  if (pathname === '/api/assignments') {
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        return makeJsonResponse(db.assignments.filter((a) => canLocalTeacherAccessRecord(scope, a)));
      }
      return makeJsonResponse(db.assignments);
    }
    if (method === 'POST') {
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      if (actor.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (scope.taughtSubjects.size > 0 && !scope.taughtSubjects.has(String(body.subjectName || '').trim().toLowerCase())) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang membuat tugas pada mata pelajaran Anda.' }, 403);
        }
      }
      const newAsg: Assignment = {
        id: `asg-${Date.now()}`,
        title: body.title || 'Tugas Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherId: actor.id,
        teacherName: actor.name,
        dueDate: body.dueDate || new Date().toISOString().split('T')[0],
        description: body.description || '',
        maxScore: body.maxScore || 100,
        attachmentName: body.attachmentName || '',
        createdAt: new Date().toISOString().split('T')[0],
        submissions: [],
      };
      db.assignments.unshift(newAsg);
      appendLocalLog(db, actor, `Membuat tugas baru: ${newAsg.title}`, 'Pembelajaran', newAsg.className);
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
        if (actor?.role === 'guru') {
          const scope = getLocalTeacherScope(db, actor);
          if (!canLocalTeacherAccessRecord(scope, asg)) {
            return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menilai tugas milik Anda sendiri.' }, 403);
          }
        }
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
      if (actor?.role === 'guru' && target) {
        const scope = getLocalTeacherScope(db, actor);
        if (!canLocalTeacherAccessRecord(scope, target)) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menghapus tugas milik Anda sendiri.' }, 403);
        }
      }
      db.assignments = db.assignments.filter((a) => a.id !== asgId);
      if (actor) appendLocalLog(db, actor, `Menghapus tugas: ${target?.title || asgId}`, 'Pembelajaran', 'Tugas Siswa');
      saveStoredDb(db);
      return makeJsonResponse({ success: true });
    }
  }

  // 9. Exams routes
  if (pathname === '/api/exams') {
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        return makeJsonResponse(db.exams.filter((e) => canLocalTeacherAccessRecord(scope, e)));
      }
      return makeJsonResponse(db.exams);
    }
    if (method === 'POST') {
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      if (actor.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (scope.taughtSubjects.size > 0 && !scope.taughtSubjects.has(String(body.subjectName || '').trim().toLowerCase())) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang membuat ujian pada mata pelajaran Anda.' }, 403);
        }
      }
      const newExam: OnlineExam = {
        id: `exm-${Date.now()}`,
        title: body.title || 'Ujian Baru',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        className: body.className || 'Kelas X-A',
        teacherId: actor.id,
        teacherName: actor.name,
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
      appendLocalLog(db, actor, `Membuat ujian CBT: ${newExam.title}`, 'Pembelajaran', newExam.className);
      saveStoredDb(db);
      return makeJsonResponse(newExam);
    }
  }

  if (pathname.startsWith('/api/exams/')) {
    const parts = pathname.split('/');
    const examId = parts[3];
    if (parts[4] === 'questions' && method === 'POST') {
      const actor = getAuthUserFromInit(db, init);
      const exam = db.exams.find((e) => e.id === examId);
      if (exam) {
        if (actor?.role === 'guru') {
          const scope = getLocalTeacherScope(db, actor);
          if (!canLocalTeacherAccessRecord(scope, exam)) {
            return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang mengelola soal ujian milik Anda sendiri.' }, 403);
          }
        }
        const body = parseBody(init);
        exam.questions.push({
          id: `q-${Date.now()}`,
          type: body.type === 'essay' ? 'essay' : 'pg',
          questionText: String(body.questionText || '').trim(),
          arabicText: body.arabicText ? String(body.arabicText).trim() : undefined,
          options: body.type === 'pg' ? body.options : undefined,
          correctOption: body.type === 'pg' ? body.correctOption : undefined,
          points: Number(body.points) || 20,
        });
        saveStoredDb(db);
      }
      return makeJsonResponse(exam || { success: true });
    }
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
      if (actor?.role === 'guru' && target) {
        const scope = getLocalTeacherScope(db, actor);
        if (!canLocalTeacherAccessRecord(scope, target)) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menghapus ujian milik Anda sendiri.' }, 403);
        }
      }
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
      if (actor && actor.role !== 'admin') {
        return makeJsonResponse({ error: 'Akses ditolak: Jadwal pelajaran dikelola oleh Admin.' }, 403);
      }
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
    if (actor && actor.role !== 'admin') {
      return makeJsonResponse({ error: 'Akses ditolak: Jadwal pelajaran dikelola oleh Admin.' }, 403);
    }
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
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        return makeJsonResponse(db.attendance.filter((a) => canLocalTeacherAccessRecord(scope, a)));
      }
      return makeJsonResponse(db.attendance);
    }
    if (method === 'POST') {
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      if (actor.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (scope.taughtSubjects.size > 0 && !scope.taughtSubjects.has(String(body.subjectName || '').trim().toLowerCase())) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang mencatat absensi pada mata pelajaran Anda.' }, 403);
        }
      }
      const newAtt: AttendanceRecord = {
        id: `attd-${Date.now()}`,
        date: body.date || new Date().toISOString().split('T')[0],
        className: body.className || 'Kelas X-A',
        subjectName: body.subjectName || "Al-Qur'an Hadis",
        teacherId: actor.id,
        teacherName: actor.name,
        topic: body.topic || 'Pertemuan Pembelajaran',
        entries: body.entries || [],
      };
      db.attendance.unshift(newAtt);
      appendLocalLog(db, actor, `Mencatat absensi ${newAtt.className} (${newAtt.subjectName})`, 'Akademik', newAtt.date);
      saveStoredDb(db);
      return makeJsonResponse(newAtt);
    }
  }

  if (pathname.startsWith('/api/attendance/') && method === 'DELETE') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    const target = db.attendance.find((a) => a.id === id);
    if (actor?.role === 'guru' && target) {
      const scope = getLocalTeacherScope(db, actor);
      if (!canLocalTeacherAccessRecord(scope, target)) {
        return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menghapus absensi yang Anda catat.' }, 403);
      }
    }
    db.attendance = db.attendance.filter((a) => a.id !== id);
    if (actor) appendLocalLog(db, actor, `Menghapus absensi ${target?.className || id}`, 'Akademik', 'Absensi');
    saveStoredDb(db);
    return makeJsonResponse({ success: true });
  }

  // 14. Grades
  if (pathname === '/api/grades') {
    const actor = getAuthUserFromInit(db, init);
    if (method === 'GET') {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        return makeJsonResponse(db.grades.filter((g) => canLocalTeacherAccessRecord(scope, g)));
      }
      return makeJsonResponse(db.grades);
    }
    if (method === 'POST') {
      if (!actor || !['admin', 'kepsek', 'guru'].includes(actor.role)) {
        return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
      }
      const body = parseBody(init);
      if (actor.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (scope.taughtSubjects.size > 0 && !scope.taughtSubjects.has(String(body.subjectName || '').trim().toLowerCase())) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang menginput nilai pada mata pelajaran Anda.' }, 403);
        }
      }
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
        teacherId: actor.id,
        teacherName: actor.name,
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
      appendLocalLog(db, actor, `Menginput nilai ${newGrd.studentName} (${newGrd.subjectName}: ${newGrd.finalScore})`, 'Akademik', newGrd.className);
      saveStoredDb(db);
      return makeJsonResponse(newGrd);
    }
  }

  if (pathname.startsWith('/api/grades/') && method === 'PUT') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    const idx = db.grades.findIndex((g) => g.id === id);
    if (idx !== -1) {
      if (actor?.role === 'guru') {
        const scope = getLocalTeacherScope(db, actor);
        if (!canLocalTeacherAccessRecord(scope, db.grades[idx])) {
          return makeJsonResponse({ error: 'Akses ditolak: Anda hanya berwenang mengubah nilai milik Anda.' }, 403);
        }
      }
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

  if (pathname.startsWith('/api/grades/') && method === 'DELETE') {
    const actor = getAuthUserFromInit(db, init);
    const id = pathname.split('/')[3];
    const target = db.grades.find((g) => g.id === id);
    if (actor?.role === 'guru' && target) {
      const scope = getLocalTeacherScope(db, actor);
      if (!canLocalTeacherAccessRecord(scope, target)) {
        return makeJsonResponse({ error: 'Akses ditolak: Anda hanya dapat menghapus data nilai milik Anda.' }, 403);
      }
    }
    db.grades = db.grades.filter((g) => g.id !== id);
    if (actor) appendLocalLog(db, actor, `Menghapus nilai ${target?.studentName || id}`, 'Akademik', 'Nilai Akademik');
    saveStoredDb(db);
    return makeJsonResponse({ success: true });
  }

  // 15. Master CRUD
  if (pathname.startsWith('/api/master/')) {
    const actor = getAuthUserFromInit(db, init);
    const entity = pathname.split('/')[3];
    const id = pathname.split('/')[4];
    if (method !== 'GET' && actor && actor.role !== 'admin') {
      return makeJsonResponse({ error: 'Akses ditolak: Hanya Admin yang berwenang mengelola data master dan akun.' }, 403);
    }

    if (entity === 'students') {
      if (method === 'GET') {
        if (actor?.role === 'guru') {
          const scope = getLocalTeacherScope(db, actor);
          return makeJsonResponse(
            scope.taughtClasses.size > 0 ? db.students.filter((s) => scope.taughtClasses.has(s.className)) : db.students
          );
        }
        return makeJsonResponse(db.students);
      }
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
      if (method === 'GET') {
        if (actor?.role === 'guru') {
          const scope = getLocalTeacherScope(db, actor);
          return makeJsonResponse(scope.teacher ? [scope.teacher] : []);
        }
        return makeJsonResponse(db.teachers);
      }
      if (method === 'POST') {
        const body = parseBody(init);
        const cleanNip = String(body.nip || '').trim();
        const cleanName = String(body.name || '').trim();
        const cleanSubject = String(body.subject || '').trim();
        const rawPw = body.password !== undefined ? String(body.password).trim() : '';
        if (!cleanNip || !cleanName || !cleanSubject) {
          return makeJsonResponse({ error: 'NIP, Nama Guru, dan Mata Pelajaran wajib diisi.' }, 400);
        }
        if (rawPw.length > 0 && rawPw.length < 4) {
          return makeJsonResponse({ error: 'Password guru minimal 4 karakter.' }, 400);
        }
        if (db.teachers.some((t) => t.nip.trim().toLowerCase() === cleanNip.toLowerCase())) {
          return makeJsonResponse({ error: `NIP ${cleanNip} sudah terdaftar pada guru lain.` }, 400);
        }
        const usedUsernames = new Set(db.users.map((u) => String(u.username || '').trim().toLowerCase()).filter(Boolean));
        const newId = `tchr-${Date.now()}`;
        const cleanEmail = String(body.email || `${newId}@maelbayan.sch.id`).trim();
        const finalUsername = body.username
          ? String(body.username).trim()
          : deriveLocalTeacherUsername({ id: newId, name: cleanName, email: cleanEmail }, usedUsernames);
        if (usedUsernames.has(finalUsername.toLowerCase())) {
          return makeJsonResponse({ error: `Username "${finalUsername}" sudah digunakan akun lain.` }, 400);
        }
        const isActive = body.active !== false;
        const item: TeacherData = {
          id: newId,
          nip: cleanNip,
          name: cleanName,
          username: finalUsername,
          email: cleanEmail,
          phone: String(body.phone || '08120000000').trim(),
          subject: cleanSubject,
          education: String(body.education || 'S1 Pendidikan').trim(),
          status: (body.status || 'GTY') as 'PNS' | 'GTY' | 'Honorer',
          avatarUrl: body.avatarUrl,
          active: isActive,
        };
        db.teachers.unshift(item);
        db.users.push({
          id: `usr-${newId}`,
          name: item.name,
          username: finalUsername,
          email: item.email,
          role: 'guru',
          roleLabel: 'Guru',
          nipOrNisn: item.nip,
          subjectSpecialty: item.subject,
          phone: item.phone,
          avatarUrl: item.avatarUrl,
          status: isActive ? 'Aktif' : 'Nonaktif',
          createdAt: new Date().toISOString().slice(0, 10),
          plainPassword: rawPw || '1234',
          sessionVersion: 1,
        });
        if (actor) appendLocalLog(db, actor, `Menambahkan guru & akun login: ${item.name} (@${finalUsername})`, 'Akademik', item.subject);
        saveStoredDb(db);
        return makeJsonResponse(item);
      }
      if (method === 'PUT' && id) {
        const idx = db.teachers.findIndex((t) => t.id === id);
        if (idx === -1) return makeJsonResponse({ error: 'Data guru tidak ditemukan.' }, 404);
        const body = parseBody(init);
        const oldTeacher = db.teachers[idx];
        const linkedUser = findLocalUserForTeacher(db, oldTeacher);
        const cleanNip = body.nip !== undefined ? String(body.nip).trim() : oldTeacher.nip;
        const cleanUsername = body.username !== undefined ? String(body.username).trim() : (linkedUser?.username || oldTeacher.username || '');
        const trimmedPw = body.password !== undefined ? String(body.password).trim() : '';
        if (trimmedPw.length > 0 && trimmedPw.length < 4) {
          return makeJsonResponse({ error: 'Password baru minimal 4 karakter.' }, 400);
        }
        if (db.teachers.some((t, i) => i !== idx && t.nip.trim().toLowerCase() === cleanNip.toLowerCase())) {
          return makeJsonResponse({ error: `NIP ${cleanNip} sudah digunakan guru lain.` }, 400);
        }
        if (cleanUsername && db.users.some((u) => u.id !== linkedUser?.id && u.username.toLowerCase() === cleanUsername.toLowerCase())) {
          return makeJsonResponse({ error: `Username "${cleanUsername}" sudah digunakan.` }, 400);
        }
        const nextActive = body.active !== undefined ? Boolean(body.active) : oldTeacher.active !== false;
        db.teachers[idx] = { ...oldTeacher, ...body, nip: cleanNip, username: cleanUsername || oldTeacher.username, active: nextActive };
        if (linkedUser) {
          linkedUser.name = db.teachers[idx].name;
          if (cleanUsername) linkedUser.username = cleanUsername;
          linkedUser.email = db.teachers[idx].email;
          linkedUser.nipOrNisn = db.teachers[idx].nip;
          linkedUser.subjectSpecialty = db.teachers[idx].subject;
          linkedUser.phone = db.teachers[idx].phone;
          linkedUser.status = nextActive ? 'Aktif' : 'Nonaktif';
          if (trimmedPw.length >= 4) {
            linkedUser.plainPassword = trimmedPw;
            linkedUser.sessionVersion = (linkedUser.sessionVersion || 1) + 1;
          } else if (!nextActive) {
            linkedUser.sessionVersion = (linkedUser.sessionVersion || 1) + 1;
          }
        }
        if (actor) appendLocalLog(db, actor, `Memperbarui data guru: ${db.teachers[idx].name}`, 'Akademik', 'Data Master Guru');
        saveStoredDb(db);
        return makeJsonResponse(db.teachers[idx]);
      }
      if (method === 'DELETE' && id) {
        const target = db.teachers.find((t) => t.id === id);
        if (target) {
          const linkedUser = findLocalUserForTeacher(db, target);
          if (linkedUser) db.users = db.users.filter((u) => u.id !== linkedUser.id);
        }
        db.teachers = db.teachers.filter((t) => t.id !== id);
        if (actor) appendLocalLog(db, actor, `Menghapus guru & akun login: ${target?.name || id}`, 'Akademik', 'Data Master Guru');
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
      if (method === 'GET') {
        if (actor?.role === 'guru') {
          const scope = getLocalTeacherScope(db, actor);
          return makeJsonResponse(getLocalScopedSubjectsForTeacher(db, scope));
        }
        return makeJsonResponse(db.subjects);
      }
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
      if (method === 'GET') {
        if (actor && !['admin', 'kepsek'].includes(actor.role)) {
          return makeJsonResponse({ error: 'Akses ditolak.' }, 403);
        }
        return makeJsonResponse(db.users.map(sanitizeUser));
      }
      if (method === 'POST') {
        const body = parseBody(init);
        if (!['admin', 'kepsek', 'guru', 'siswa'].includes(String(body.role))) {
          return makeJsonResponse({ error: 'Role tidak valid. Pilihan resmi hanya Admin, Kepala Sekolah, Guru, atau Siswa.' }, 400);
        }
        const cleanUsername = String(body.username || '').trim();
        if (db.users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
          return makeJsonResponse({ error: `Username "${cleanUsername}" sudah digunakan.` }, 400);
        }
        const roleMap: Record<UserRole, string> = {
          admin: 'Admin',
          kepsek: 'Kepala Madrasah',
          guru: 'Guru',
          siswa: 'Siswa',
        };
        const item: any = {
          id: `usr-${Date.now()}`,
          status: 'Aktif',
          sessionVersion: 1,
          ...body,
          username: cleanUsername,
          roleLabel: roleMap[body.role as UserRole] || 'Siswa',
        };
        if (body.password) item.plainPassword = String(body.password);
        db.users.unshift(item);
        if (item.role === 'guru' && !findLocalTeacherForUser(db, item)) {
          db.teachers.unshift({
            id: item.id.replace(/^usr-/, ''),
            nip: item.nipOrNisn || '-',
            name: item.name,
            username: item.username,
            email: item.email,
            phone: item.phone || '08120000000',
            subject: item.subjectSpecialty || 'Mata Pelajaran Umum',
            education: 'S1 Pendidikan',
            status: 'GTY',
            active: true,
          });
        }
        if (actor) appendLocalLog(db, actor, `Membuat akun pengguna baru: ${item.username}`, 'Sistem & Keamanan', 'Manajemen Akun');
        saveStoredDb(db);
        return makeJsonResponse(sanitizeUser(item));
      }
      if (method === 'PUT' && id) {
        const idx = db.users.findIndex((u) => u.id === id);
        if (idx !== -1) {
          const body = parseBody(init);
          if (body.role && !['admin', 'kepsek', 'guru', 'siswa'].includes(String(body.role))) {
            return makeJsonResponse({ error: 'Role tidak valid.' }, 400);
          }
          const cleanUsername = body.username !== undefined ? String(body.username).trim() : db.users[idx].username;
          if (cleanUsername && db.users.some((u, i) => i !== idx && u.username.toLowerCase() === cleanUsername.toLowerCase())) {
            return makeJsonResponse({ error: `Username "${cleanUsername}" sudah digunakan.` }, 400);
          }
          const roleMap: Record<UserRole, string> = {
            admin: 'Admin',
            kepsek: 'Kepala Madrasah',
            guru: 'Guru',
            siswa: 'Siswa',
          };
          db.users[idx] = {
            ...db.users[idx],
            ...body,
            username: cleanUsername,
            ...(body.role ? { roleLabel: roleMap[body.role as UserRole] || db.users[idx].roleLabel } : {}),
          };
          if (body.password && String(body.password).trim().length >= 4) {
            db.users[idx].plainPassword = String(body.password).trim();
            db.users[idx].sessionVersion = (db.users[idx].sessionVersion || 1) + 1;
          } else if (body.status === 'Nonaktif') {
            db.users[idx].sessionVersion = (db.users[idx].sessionVersion || 1) + 1;
          }
          if (db.users[idx].role === 'guru') {
            const tchr = findLocalTeacherForUser(db, db.users[idx]);
            if (tchr) {
              tchr.name = db.users[idx].name;
              tchr.username = db.users[idx].username;
              tchr.email = db.users[idx].email;
              tchr.nip = db.users[idx].nipOrNisn;
              if (db.users[idx].subjectSpecialty) tchr.subject = db.users[idx].subjectSpecialty;
              tchr.active = db.users[idx].status === 'Aktif';
            }
          }
          if (actor) appendLocalLog(db, actor, `Memperbarui akun pengguna: ${db.users[idx].username}`, 'Sistem & Keamanan', 'Manajemen Akun');
          saveStoredDb(db);
          return makeJsonResponse(sanitizeUser(db.users[idx]));
        }
      }
      if (method === 'DELETE' && id) {
        if (actor && id === actor.id) {
          return makeJsonResponse({ error: 'Tidak dapat menghapus akun yang sedang login.' }, 400);
        }
        const target = db.users.find((u) => u.id === id);
        db.users = db.users.filter((u) => u.id !== id);
        if (target?.role === 'guru') {
          const tchr = findLocalTeacherForUser(db, target);
          if (tchr) db.teachers = db.teachers.filter((t) => t.id !== tchr.id);
        }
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
    syncLocalTeacherUsers(db);
    appendLocalLog(db, actor, 'Memulihkan database dari file backup JSON', 'Sistem & Keamanan', 'Backup & Restore');
    saveStoredDb(db);
    return makeJsonResponse({ success: true, message: 'Database berhasil dipulihkan.' });
  }

  // Default fallback for any unhandled /api
  return makeJsonResponse({ message: 'OK', success: true });
}
