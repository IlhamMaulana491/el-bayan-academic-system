import type {
  AcademicCalendarEvent,
  ActivityLogEntry,
  BackupSnapshotMeta,
  DigitalBook,
} from '../types.ts';

export const initialCalendarEvents: AcademicCalendarEvent[] = [
  {
    id: 'cal-1',
    title: 'Penilaian Akhir Semester (PAS) Ganjil 2025/2026',
    date: '2025-12-08',
    endDate: '2025-12-16',
    category: 'Ujian',
    location: 'Ruang Kelas X, XI, XII & CBT Lab',
    organizer: 'Panitia Ujian Madrasah',
    description:
      'Pelaksanaan evaluasi belajar akhir semester ganjil berbasis CBT untuk seluruh jurusan (MIPA, IPS, dan Keagamaan).',
    isImportant: true,
  },
  {
    id: 'cal-2',
    title: 'Classmeeting & Musabaqah Hifdzil Qur\'an (MHQ)',
    date: '2025-12-17',
    endDate: '2025-12-19',
    category: 'Kegiatan Siswa',
    location: 'Aula Pondok Pesantren El-Bayan',
    organizer: 'OSIM MA EL-BAYAN',
    description:
      'Lomba antar kelas meliputi MHQ Juz 30 & Juz 1, Pidato Bahasa Arab/Inggris, Kaligrafi Islami, dan Futsal.',
    isImportant: false,
  },
  {
    id: 'cal-3',
    title: 'Rapat Pleno Dewan Guru & Penetapan Nilai Rapor',
    date: '2025-12-20',
    category: 'Akademik',
    location: 'Ruang Rapat Pimpinan Madrasah',
    organizer: 'Hj. Faiqoh Subky, S.H., M.Pd.',
    description:
      'Sinkronisasi nilai akhir, rekapitulasi ketuntasan KKM, dan validasi deskripsi capaian kompetensi siswa.',
    isImportant: true,
  },
  {
    id: 'cal-4',
    title: 'Pembagian Rapor Digital & LHBPD Semester Ganjil',
    date: '2025-12-22',
    category: 'Akademik',
    location: 'Ruang Kelas Masing-Masing & Portal E-Learning',
    organizer: 'Wali Kelas X, XI, XII',
    description:
      'Penyerahan Laporan Hasil Belajar Peserta Didik kepada wali santri/orang tua dan pengunduhan Rapor PDF melalui portal.',
    isImportant: true,
  },
  {
    id: 'cal-5',
    title: 'Libur Semester Ganjil Tahun Pelajaran 2025/2026',
    date: '2025-12-23',
    endDate: '2026-01-03',
    category: 'Libur',
    location: 'Lingkungan Madrasah Aliyah Terpadu EL-BAYAN',
    organizer: 'Wakabid Kurikulum',
    description:
      'Masa libur akhir semester ganjil. Peserta didik kelas XII tetap memperoleh bimbingan intensif masuk PTKIN/PTN.',
    isImportant: false,
  },
  {
    id: 'cal-6',
    title: 'Awal Masuk Semester Genap & Apel Istighotsah Bersama',
    date: '2026-01-05',
    category: 'Keagamaan',
    location: 'Halaman Utama MA EL-BAYAN',
    organizer: 'Bidang Kesiswaan & Keagamaan',
    description:
      'Pembukaan kegiatan belajar mengajar semester genap diawali pembacaan doa bersama, Asmaul Husna, dan amanat Kepala Madrasah.',
    isImportant: true,
  },
  {
    id: 'cal-7',
    title: 'Peringatan Isra Mi\'raj Nabi Muhammad SAW 1447 H',
    date: '2026-01-16',
    category: 'Keagamaan',
    location: 'Masjid Jami\' Pondok Pesantren El-Bayan',
    organizer: 'Rohis & Majelis Ta\'lim Siswa',
    description:
      'Pengajian akbar, kajian hikmah shalat lima waktu, serta pembacaan shalawat Nabi bersama seluruh warga madrasah.',
    isImportant: true,
  },
  {
    id: 'cal-8',
    title: 'Simulasi Asesmen Nasional & Try Out UTBK / SPAN-PTKIN',
    date: '2025-12-12',
    category: 'Ujian',
    location: 'Laboratorium Komputer 1 & 2',
    organizer: 'Tim BK & Kurikulum',
    description:
      'Pemetaan kesiapan akademik siswa kelas XI dan XII untuk seleksi masuk Perguruan Tinggi Negeri dan Keagamaan.',
    isImportant: false,
  },
];

export const initialDigitalBooks: DigitalBook[] = [
  {
    id: 'lib-1',
    title: 'Ta\'lim al-Muta\'allim: Adab Menuntut Ilmu di Era Digital',
    author: 'Syaikh Az-Zarnuji (Ed. Kajian MA EL-BAYAN)',
    publisher: 'Pustaka Pesantren El-Bayan',
    year: '2025',
    category: 'Kitab & Tafsir',
    pages: 148,
    isbn: '978-623-8104-11-2',
    coverTone: 'emerald',
    summary:
      'Edisi terjemah dan syarah ringkas kitab klasik Ta\'lim al-Muta\'allim yang membimbing santri dan siswa Madrasah Aliyah tentang niat ikhlas, menghormati guru, konsistensi belajar (mudawamah), serta etika bermedia digital.',
    readsCount: 412,
    createdAt: '2025-11-10',
    chapters: [
      {
        title: 'Bab 1: Hakikat Ilmu, Fikih, dan Keutamaan Niat Belajar',
        content:
          'Imam Az-Zarnuji menegaskan bahwa menuntut ilmu merupakan kewajiban setiap muslim dan muslimah, dimulai dengan meluruskan niat hanya untuk meraih ridha Allah SWT, menghilangkan kebodohan diri, serta menghidupkan syariat Islam. Dalam konteks siswa Madrasah Aliyah saat ini, penggunaan platform E-Learning bukan sekadar mengejar nilai ujian, melainkan sarana memperluas wawasan ilmu pengetahuan sekaligus menjaga adab ilmiah.\n\nSalah satu pesan kunci dalam kitab ini adalah ilmu tidak akan membawa keberkahan tanpa keikhlasan dan ketawadhuan. Ketika seorang pelajar memandang dirinya masih kurang dan terus haus terhadap kebenaran ilmiah, pintu pemahaman akan terbuka luas.',
      },
      {
        title: 'Bab 2: Memilih Ilmu, Guru, dan Teman Belajar yang Baik',
        content:
          'Pelajar hendaknya mengutamakan ilmu yang paling dibutuhkan saat ini (ilmu hal), yaitu pemahaman akidah yang lurus, fikih ibadah harian, serta keahlian akademik yang bermanfaat bagi umat. Selain itu, kedisiplinan dalam bermusyawarah bersama guru dan memilih lingkungan pergaulan yang gemar membaca serta berakhlak mulia akan mempercepat kematangan intelektual.\n\nDi era digital, memilih sumber bacaan yang terverifikasi keilmuannya sama pentingnya dengan memilih guru yang bersanad dan berintegritas.',
      },
      {
        title: 'Bab 3: Mengagungkan Ilmu, Ahli Ilmu, dan Kesungguhan (Jidd)',
        content:
          'Keberhasilan seorang penuntut ilmu bertumpu pada enam syarat utama yang dirangkum dalam syair Imam Syafi\'i: kecerdasan (dzaka\'), semangat tinggi (hirsh), kesabaran (ishtibar), bekal yang cukup (bulghah), bimbingan guru (irsyadu ustadz), dan waktu yang berkesinambungan (thulu zaman). Ketekunan mengulang pelajaran (tikrar) pada waktu subuh dan petang terbukti memperkuat daya ingat jangka panjang.',
      },
    ],
  },
  {
    id: 'lib-2',
    title: 'Pendalaman Al-Qur\'an Hadis & Ilmu Tajwid Praktis Kelas X–XII',
    author: 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
    publisher: 'Tim Literasi PAI MA EL-BAYAN',
    year: '2025',
    category: 'Buku Pelajaran',
    pages: 214,
    isbn: '978-623-8104-24-2',
    coverTone: 'amber',
    summary:
      'Buku pegangan lengkap siswa Madrasah Aliyah mengenai kaidah Ulumul Qur\'an, hukum bacaan mad dan gharib, musthalah hadis shahih-hasan-dhaif, serta tafsir tematik ayat-ayat tentang ilmu pengetahuan dan akhlak sosial.',
    readsCount: 389,
    createdAt: '2025-11-15',
    chapters: [
      {
        title: 'Bab 1: Autentisitas Al-Qur\'an dan Klasifikasi Hadis Nabawi',
        content:
          'Al-Qur\'an diturunkan secara mutawatir dan terjaga keasliannya sepanjang masa. Adapun Hadis merupakan sumber hukum Islam kedua yang memuat perkataan (qauliyah), perbuatan (fi\'liyah), dan ketetapan (taqririyah) Rasulullah SAW.\n\nUntuk menilai kesahihan hadis, para ulama hadis menetapkan lima syarat mutlak Hadis Shahih: sanadnya bersambung (ittishal as-sanad), perawinya adil, perawinya kuat hafalan (dhabith), tidak memiliki kejanggalan (syadz), dan terbebas dari cacat tersembunyi (\'illat).',
      },
      {
        title: 'Bab 2: Kaidah Tajwid Lanjutan & Makharijul Huruf',
        content:
          'Membaca Al-Qur\'an dengan tartil sebagaimana diperintahkan dalam QS. Al-Muzzammil ayat 4 menuntut ketepatan makhraj (tempat keluarnya huruf) dan sifat huruf. Pembahasan mencakup Idgham Bighunnah, Bilaghunnah, Ikhfa Haqiqi, Mad Wajib Muttashil (4–5 harakat), serta Mad Lazim Mutsaqqal Kilmi (6 harakat).',
      },
    ],
  },
  {
    id: 'lib-3',
    title: 'Fisika Terpadu & Sains Modern dalam Perspektif Alam Semesta',
    author: 'Bambang Suryono, S.Si., M.Pd',
    publisher: 'Penerbit Sains Madrasah Cendekia',
    year: '2025',
    category: 'Sains & Teknologi',
    pages: 268,
    isbn: '978-623-8104-37-2',
    coverTone: 'blue',
    summary:
      'Referensi konsep kinematika, dinamika hukum Newton, termodinamika, optik, serta energi terbarukan yang disusun kontekstual dengan soal-soal penalaran KSM (Kompetisi Sains Madrasah) dan persiapan UTBK.',
    readsCount: 274,
    createdAt: '2025-11-18',
    chapters: [
      {
        title: 'Bab 1: Keseimbangan Hukum Alam (Sunnatullah) dalam Mekanika',
        content:
          'Keteraturan gerak benda langit maupun gerak mekanik di bumi mengikuti prinsip-prinsip matematis yang sangat presisi. Hukum I Newton menjelaskan inersia, Hukum II Newton merumuskan hubungan gaya dan percepatan (F = m·a), sedangkan Hukum III Newton menegaskan keseimbangan aksi dan reaksi.\n\nDengan memahami hukum mekanika, manusia dapat merancang teknologi transportasi, jembatan, hingga satelit komunikasi dengan tingkat akurasi tinggi.',
      },
      {
        title: 'Bab 2: Energi Terbarukan & Termodinamika Berkelanjutan',
        content:
          'Hukum Pertama Termodinamika menyatakan energi tidak dapat diciptakan atau dimusnahkan, hanya berubah bentuk. Pemanfaatan panel surya di lingkungan madrasah adalah contoh nyata transformasi energi radiasi matahari menjadi energi listrik yang ramah lingkungan.',
      },
    ],
  },
  {
    id: 'lib-4',
    title: 'Jejak Peradaban Islam: Dari Madinah hingga Kejayaan Baitul Hikmah',
    author: 'Ustadz Abdul Aziz, S.Hum., M.Pd.I',
    publisher: 'Lembaga Kajian Sejarah Islam El-Bayan',
    year: '2024',
    category: 'Sastra & Sejarah Islam',
    pages: 192,
    isbn: '978-623-8104-48-8',
    coverTone: 'purple',
    summary:
      'Mengulas sejarah transformasi sosial masyarakat Madinah melalui Piagam Madinah, kemajuan ilmu pengetahuan pada masa Abbasiyah, tokoh-tokoh ilmuwan muslim seperti Al-Khawarizmi dan Ibnu Sina, serta sejarah masuknya Islam ke Nusantara.',
    readsCount: 318,
    createdAt: '2025-11-22',
    chapters: [
      {
        title: 'Bab 1: Piagam Madinah dan Fondasi Masyarakat Madani',
        content:
          'Setibanya Rasulullah SAW di Yatsrib (Madinah), langkah strategis pertama yang ditempuh adalah mempersaudarakan kaum Muhajirin dan Anshar, membangun masjid sebagai pusat peradaban, serta merumuskan Piagam Madinah (Shahifah al-Madinah) yang menjamin keadilan hukum dan kebebasan beragama bagi seluruh warga.',
      },
      {
        title: 'Bab 2: Baitul Hikmah dan Kontribusi Ilmuwan Muslim',
        content:
          'Pada masa Khalifah Al-Ma\'mun, Baitul Hikmah di Baghdad menjadi pusat riset terbesar dunia. Muhammad bin Musa Al-Khawarizmi melahirkan ilmu Aljabar dan konsep algoritma; Ibnu Al-Haitsam merintis metode eksperimen optik modern; dan Ibnu Sina menyusun ensiklopedia kedokteran Al-Qanun fi ath-Thibb yang menjadi rujukan universitas Eropa selama berabad-abad.',
      },
    ],
  },
  {
    id: 'lib-5',
    title: 'Panduan Penulisan Karya Tulis Ilmiah (KTI) Siswa Madrasah Aliyah',
    author: 'Dra. Ratna Sari Dewi, M.Pd & Ilham Maulana, S.Kom',
    publisher: 'Pusat Riset Remaja MA EL-BAYAN',
    year: '2025',
    category: 'Karya Ilmiah',
    pages: 136,
    isbn: '978-623-8104-55-6',
    coverTone: 'teal',
    summary:
      'Panduan sistematis merumuskan latar belakang masalah, melakukan studi pustaka digital, menghindari plagiarisme, menyusun metodologi penelitian kuantitatif/kualitatif, serta teknik presentasi untuk ajang MYRES (Madrasah Young Researchers Supercamp).',
    readsCount: 205,
    createdAt: '2025-12-01',
    chapters: [
      {
        title: 'Bab 1: Menemukan Ide Riset yang Relevan & Orisinal',
        content:
          'Penelitian yang baik selalu berangkat dari kepekaan mengamati permasalahan nyata di sekitar kita—baik di lingkungan sekolah, pesantren, maupun masyarakat. Gunakan metode ATM (Amati, Tiru, Modifikasi) dengan tetap menjunjung tinggi etika sitasi ilmiah.',
      },
      {
        title: 'Bab 2: Etika Sitasi, Daftar Pustaka, dan Anti-Plagiarisme',
        content:
          'Setiap gagasan, data statistik, atau kutipan langsung yang diambil dari penulis lain wajib dicantumkan sumbernya secara jujur (format APA/Chicago). Kejujuran akademik adalah cerminan amanah seorang pelajar muslim.',
      },
    ],
  },
];

export const initialActivityLogs: ActivityLogEntry[] = [
  {
    id: 'log-1',
    userId: 'usr-kepsek',
    userName: 'Hj. Faiqoh Subky, S.H., M.Pd.',
    userRole: 'kepsek',
    action: 'Membuka Dashboard Monitoring Pimpinan & Verifikasi Kalender Akademik',
    category: 'Autentikasi',
    target: 'Dashboard Utama',
    timestamp: '2025-12-08 07:15:10 WIB',
    status: 'Berhasil',
  },
  {
    id: 'log-2',
    userId: 'usr-admin',
    userName: 'Ilham Maulana, S.Kom',
    userRole: 'admin',
    action: 'Memperbarui Foto Gedung Madrasah & Pengaturan Identitas Sekolah',
    category: 'Sistem & Keamanan',
    target: 'Pengaturan Sekolah',
    timestamp: '2025-12-08 08:05:44 WIB',
    status: 'Berhasil',
  },
  {
    id: 'log-3',
    userId: 'usr-guru',
    userName: 'Ustadz H. Muhammad Ridwan, Lc., M.Ag',
    userRole: 'guru',
    action: 'Menerbitkan Modul Panjang & Soal Ujian CBT Al-Qur\'an Hadis',
    category: 'Pembelajaran',
    target: 'Kelas X-A & X-D',
    timestamp: '2025-12-08 09:20:18 WIB',
    status: 'Berhasil',
  },
  {
    id: 'log-4',
    userId: 'usr-siswa',
    userName: 'Nabila Azzahra Putri',
    userRole: 'siswa',
    action: 'Membaca Modul Pembelajaran Fikih Muamalah & Mengirim Balasan Forum Diskusi',
    category: 'Forum',
    target: 'Forum Diskusi Kelas X-A',
    timestamp: '2025-12-08 10:42:05 WIB',
    status: 'Berhasil',
  },
  {
    id: 'log-5',
    userId: 'usr-admin',
    userName: 'Ilham Maulana, S.Kom',
    userRole: 'admin',
    action: 'Melakukan Snapshot Cadangan Database Akademik (Auto-Verification)',
    category: 'Sistem & Keamanan',
    target: 'Backup_MA_ElBayan_20251208.json',
    timestamp: '2025-12-08 11:30:00 WIB',
    status: 'Berhasil',
  },
];

export const initialBackupHistory: BackupSnapshotMeta[] = [
  {
    id: 'bkp-1',
    fileName: 'Backup_MA_ElBayan_2025-12-08_0800.json',
    createdAt: '2025-12-08 08:00:00 WIB',
    createdBy: 'Ilham Maulana, S.Kom',
    totalRecords: 468,
    sizeLabel: '248 KB',
    checksum: 'SHA256:9f82c1a4...e71b',
  },
  {
    id: 'bkp-2',
    fileName: 'Backup_MA_ElBayan_2025-12-01_1700.json',
    createdAt: '2025-12-01 17:00:00 WIB',
    createdBy: 'Ilham Maulana, S.Kom',
    totalRecords: 454,
    sizeLabel: '241 KB',
    checksum: 'SHA256:4a10b8d9...33c2',
  },
];
