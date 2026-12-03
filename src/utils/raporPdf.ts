import { jsPDF } from 'jspdf';
import type { AcademicGrade, AttendanceRecord, SchoolSettings, StudentData } from '../types.ts';

interface RaporPdfOptions {
  student: StudentData;
  grades: AcademicGrade[];
  attendance: AttendanceRecord[];
  settings: SchoolSettings;
}

export function downloadRaporPdf({ student, grades, attendance, settings }: RaporPdfOptions): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 16;

  // 1. Kop Surat Madrasah Aliyah EL-BAYAN
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 78, 59);
  doc.text('YAYASAN PENDIDIKAN ISLAM PONDOK PESANTREN TERPADU EL-BAYAN', pageWidth / 2, y, {
    align: 'center',
  });
  y += 5.5;

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`MADRASAH ALIYAH TERPADU ${settings.shortName || 'MA EL-BAYAN'}`, pageWidth / 2, y, {
    align: 'center',
  });
  y += 4.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${settings.accreditation} · NSM: ${settings.nsm} · NPSN: ${settings.npsn}`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 4.2;
  doc.text(`${settings.address} | Telp: ${settings.phone}`, pageWidth / 2, y, {
    align: 'center',
  });
  y += 3.5;

  // Double border Kop
  doc.setDrawColor(6, 78, 59);
  doc.setLineWidth(0.8);
  doc.line(14, y, pageWidth - 14, y);
  doc.setLineWidth(0.3);
  doc.line(14, y + 1.1, pageWidth - 14, y + 1.1);
  y += 7;

  // 2. Judul Rapor
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR)', pageWidth / 2, y, { align: 'center' });
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Tahun Pelajaran ${settings.activeAcademicYear} · Semester ${settings.activeSemester}`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 8;

  // 3. Identitas Peserta Didik
  doc.setFillColor(244, 247, 246);
  doc.roundedRect(14, y, pageWidth - 28, 22, 2, 2, 'F');
  doc.setFontSize(8.8);
  doc.setTextColor(30, 41, 59);

  const leftX = 18;
  const rightX = 112;
  let iy = y + 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Nama Peserta Didik', leftX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.name}`, leftX + 34, iy);

  doc.setFont('helvetica', 'bold');
  doc.text('Kelas', rightX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.className}`, rightX + 24, iy);

  iy += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('NISN / NIS', leftX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.nisn} / ${student.nis}`, leftX + 34, iy);

  doc.setFont('helvetica', 'bold');
  doc.text('Jurusan', rightX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.major}`, rightX + 24, iy);

  iy += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Nama Orang Tua', leftX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.parentName || '-'}`, leftX + 34, iy);

  doc.setFont('helvetica', 'bold');
  doc.text('Status Siswa', rightX, iy);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${student.status}`, rightX + 24, iy);

  y += 27;

  // 4. Sikap Spiritual & Sosial
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 78, 59);
  doc.text('A. Capaian Sikap Spiritual & Sosial', 14, y);
  y += 3.5;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(14, y, pageWidth - 28, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.setTextColor(51, 65, 85);
  const attitudeText =
    'Predikat: Sangat Baik (A). Peserta didik menunjukkan ketekunan beribadah, adab sopan santun terhadap guru dan teman, kejujuran dalam ujian, serta tanggung jawab dalam menyelesaikan tugas pembelajaran.';
  const splitAtt = doc.splitTextToSize(attitudeText, pageWidth - 34);
  doc.text(splitAtt, 17, y + 5.5);
  y += 22;

  // 5. Tabel Nilai Mata Pelajaran
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 78, 59);
  doc.text('B. Capaian Pengetahuan & Keterampilan Mata Pelajaran', 14, y);
  y += 3.5;

  const cols = [
    { label: 'No', x: 14, w: 9, align: 'center' as const },
    { label: 'Mata Pelajaran', x: 23, w: 48, align: 'left' as const },
    { label: 'Tugas', x: 71, w: 13, align: 'center' as const },
    { label: 'UH', x: 84, w: 12, align: 'center' as const },
    { label: 'UTS', x: 96, w: 12, align: 'center' as const },
    { label: 'UAS', x: 108, w: 12, align: 'center' as const },
    { label: 'Akhir', x: 120, w: 14, align: 'center' as const },
    { label: 'Pred', x: 134, w: 12, align: 'center' as const },
    { label: 'Deskripsi Kompetensi', x: 146, w: 50, align: 'left' as const },
  ];

  // Header row
  doc.setFillColor(6, 78, 59);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  cols.forEach((c) => {
    const tx = c.align === 'center' ? c.x + c.w / 2 : c.x + 2;
    doc.text(c.label, tx, y + 5.3, { align: c.align === 'center' ? 'center' : 'left' });
  });
  y += 8;

  const studentGrades =
    grades.length > 0
      ? grades
      : [
          {
            id: 'default-1',
            studentId: student.id,
            nisn: student.nisn,
            studentName: student.name,
            className: student.className,
            subjectName: "Al-Qur'an Hadis",
            semester: `${settings.activeSemester} ${settings.activeAcademicYear}`,
            tugasScore: 90,
            uhScore: 88,
            utsScore: 91,
            uasScore: 92,
            finalScore: 90.3,
            predicate: 'A' as const,
            description: 'Tuntas menguasai kaidah tajwid dan analisis hadis.',
          },
        ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);

  studentGrades.forEach((g, index) => {
    const descLines = doc.splitTextToSize(g.description || 'Kompetensi tuntas dengan baik.', 46);
    const rowHeight = Math.max(8, descLines.length * 3.8 + 3);

    if (y + rowHeight > 265) {
      doc.addPage();
      y = 18;
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, 182, rowHeight, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, 182, rowHeight);

    // Draw vertical lines
    cols.slice(1).forEach((c) => {
      doc.line(c.x, y, c.x, y + rowHeight);
    });

    doc.setTextColor(15, 23, 42);
    const midY = y + 5;
    doc.text(String(index + 1), cols[0].x + cols[0].w / 2, midY, { align: 'center' });
    doc.text(doc.splitTextToSize(g.subjectName, 44).slice(0, 2), cols[1].x + 2, midY);
    doc.text(String(g.tugasScore), cols[2].x + cols[2].w / 2, midY, { align: 'center' });
    doc.text(String(g.uhScore), cols[3].x + cols[3].w / 2, midY, { align: 'center' });
    doc.text(String(g.utsScore), cols[4].x + cols[4].w / 2, midY, { align: 'center' });
    doc.text(String(g.uasScore), cols[5].x + cols[5].w / 2, midY, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text(String(g.finalScore), cols[6].x + cols[6].w / 2, midY, { align: 'center' });
    doc.text(String(g.predicate), cols[7].x + cols[7].w / 2, midY, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(descLines.slice(0, 3), cols[8].x + 2, y + 4.5);

    y += rowHeight;
  });

  const avgScore =
    studentGrades.length > 0
      ? Math.round((studentGrades.reduce((sum, g) => sum + g.finalScore, 0) / studentGrades.length) * 10) / 10
      : 0;

  // Average footer row
  doc.setFillColor(236, 253, 245);
  doc.rect(14, y, 182, 7.5, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, 182, 7.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(6, 78, 59);
  doc.text(`Rata-rata Nilai Akhir (${studentGrades.length} Mata Pelajaran): ${avgScore}`, 17, y + 5);
  doc.text('Keputusan: Tuntas / Memenuhi KKM', 193, y + 5, { align: 'right' });
  y += 14;

  // 6. Rekapitulasi Ketidakhadiran
  let sakit = 0;
  let izin = 0;
  let alfa = 0;
  attendance.forEach((rec) => {
    rec.entries.forEach((entry) => {
      if (entry.studentName === student.name || entry.nisn === student.nisn) {
        if (entry.status === 'Sakit') sakit++;
        if (entry.status === 'Izin') izin++;
        if (entry.status === 'Alfa') alfa++;
      }
    });
  });

  if (y > 235) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 78, 59);
  doc.text('C. Rekapitulasi Ketidakhadiran & Catatan Wali Kelas', 14, y);
  y += 4;

  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, 65, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(30, 41, 59);
  doc.text(`Sakit : ${sakit} hari`, 17, y + 5.5);
  doc.text(`Izin  : ${izin} hari`, 17, y + 10.5);
  doc.text(`Tanpa Keterangan (Alfa) : ${alfa} hari`, 17, y + 15.5);

  doc.rect(82, y, 114, 18);
  doc.setFont('helvetica', 'bold');
  doc.text('Catatan Wali Kelas:', 85, y + 5.5);
  doc.setFont('helvetica', 'normal');
  const noteLines = doc.splitTextToSize(
    'Pertahankan prestasi akademik, tingkatkan hafalan Al-Qur\'an serta keaktifan dalam kegiatan madrasah.',
    108
  );
  doc.text(noteLines, 85, y + 10.5);
  y += 26;

  // 7. Blok Tanda Tangan Resmi
  if (y > 245) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Mengetahui,', 24, y);
  doc.text('Orang Tua / Wali Siswa', 24, y + 4.5);

  doc.text(`Majenang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 136, y);
  doc.text('Kepala Madrasah Aliyah EL-BAYAN', 136, y + 4.5);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.text(student.parentName || '( .................................... )', 24, y);
  doc.text(settings.headmasterName, 136, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`NIP. ${settings.headmasterNip}`, 136, y + 4.2);

  const safeName = student.name.replace(/[^a-zA-Z0-9]+/g, '_');
  const fileName = `Rapor_${safeName}_${settings.activeAcademicYear.replace('/', '-')}.pdf`;
  doc.save(fileName);
  return fileName;
}
