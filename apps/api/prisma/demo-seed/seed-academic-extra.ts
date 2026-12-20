import { hashPassword } from '../../src/modules/auth/session/password.js';
import { daysAgoDate, daysFromNow, type DemoSeedContext } from './context.js';

const DEMO_PORTAL_PASSWORD = process.env.DEMO_STUDENT_PASSWORD || 'Demo12345!';

export async function seedAcademicExtra(ctx: DemoSeedContext): Promise<void> {
  const {
    prisma,
    schoolId,
    adminUserId,
    academicYearId,
    termId,
    classrooms,
    teachers,
    students,
    majors,
  } = ctx;
  if (students.length === 0 || classrooms.length === 0) return;

  // 1. Portal Siswa (3 akun demo pertama, sandi Demo12345!)
  const existingPortal = await prisma.studentAccount.count({ where: { schoolId } });
  if (existingPortal === 0) {
    const passwordHash = await hashPassword(DEMO_PORTAL_PASSWORD);
    for (const s of students.slice(0, 3)) {
      await prisma.studentAccount.create({
        data: {
          schoolId,
          studentId: s.id,
          passwordHash,
          status: 'ACTIVE',
          mustChangePassword: false,
        },
      });
    }
  }

  // 2. Absensi Siswa & Hari Libur
  if ((await prisma.schoolHoliday.count({ where: { schoolId } })) === 0) {
    await prisma.schoolHoliday.createMany({
      data: [
        { schoolId, date: new Date('2026-08-17T00:00:00.000Z'), name: 'Hari Kemerdekaan RI' },
        { schoolId, date: new Date('2026-12-25T00:00:00.000Z'), name: 'Hari Raya Natal' },
      ],
      skipDuplicates: true,
    });
  }

  if ((await prisma.attendanceDay.count({ where: { schoolId } })) === 0) {
    const firstClass = classrooms[0];
    const classEnrollments = await prisma.enrollment.findMany({
      where: { schoolId, classroomId: firstClass.id, status: 'ACTIVE' },
      select: { studentId: true },
      take: 12,
    });
    const statuses = [
      'PRESENT',
      'PRESENT',
      'PRESENT',
      'PRESENT',
      'PRESENT',
      'SICK',
      'PERMIT',
      'ABSENT',
    ] as const;
    for (let d = 5; d >= 1; d -= 1) {
      const day = await prisma.attendanceDay.create({
        data: {
          schoolId,
          classroomId: firstClass.id,
          date: daysAgoDate(d),
          recordedById: adminUserId,
          updatedById: adminUserId,
        },
      });
      await prisma.attendanceRecord.createMany({
        data: classEnrollments.map((enr, idx) => ({
          schoolId,
          attendanceDayId: day.id,
          studentId: enr.studentId,
          status: statuses[(idx + d) % statuses.length],
          note: (idx + d) % statuses.length === 5 ? 'Surat dokter' : null,
        })),
        skipDuplicates: true,
      });
    }
  }

  // 3. Akademik & Rapor (Mapel, Nilai, Ekstrakurikuler)
  if ((await prisma.academicSubject.count({ where: { schoolId } })) === 0) {
    const subjectSeeds = [
      { code: 'MTK', name: 'Matematika', group: 'Umum', kkm: 75, sortOrder: 1 },
      { code: 'BIN', name: 'Bahasa Indonesia', group: 'Umum', kkm: 75, sortOrder: 2 },
      { code: 'BIG', name: 'Bahasa Inggris', group: 'Umum', kkm: 75, sortOrder: 3 },
      { code: 'INF', name: 'Informatika', group: 'Kejuruan', kkm: 78, sortOrder: 4 },
      {
        code: 'PKK',
        name: 'Produk Kreatif & Kewirausahaan',
        group: 'Kejuruan',
        kkm: 78,
        sortOrder: 5,
      },
    ];
    const firstClass = classrooms[0];
    const sampleStudents = students.slice(0, 8);
    for (let i = 0; i < subjectSeeds.length; i += 1) {
      const s = subjectSeeds[i];
      const subj = await prisma.academicSubject.create({
        data: { schoolId, ...s },
      });
      const cs = await prisma.academicClassSubject.create({
        data: {
          schoolId,
          classroomId: firstClass.id,
          subjectId: subj.id,
          teacherId: teachers[i % Math.max(1, teachers.length)]?.id ?? null,
          kkm: s.kkm,
        },
      });
      await prisma.academicGrade.createMany({
        data: sampleStudents.map((st, sIdx) => ({
          schoolId,
          classSubjectId: cs.id,
          termId,
          studentId: st.id,
          knowledge: 78 + ((sIdx * 3 + i * 2) % 18),
          skill: 80 + ((sIdx * 2 + i * 3) % 16),
          description: 'Menguasai kompetensi dasar dengan baik dan aktif dalam praktik kelas.',
          updatedById: adminUserId,
        })),
        skipDuplicates: true,
      });
    }
  }

  if ((await prisma.academicExtracurricular.count({ where: { schoolId } })) === 0) {
    const ekskuls = [
      { name: 'Pramuka', coachName: teachers[0]?.name ?? 'Pembina Pramuka', isMandatory: true },
      {
        name: 'Klub Robotika & IoT',
        coachName: teachers[1]?.name ?? 'Pembina Robotika',
        isMandatory: false,
      },
      {
        name: 'Palang Merah Remaja (PMR)',
        coachName: teachers[2]?.name ?? 'Pembina PMR',
        isMandatory: false,
      },
    ];
    for (let i = 0; i < ekskuls.length; i += 1) {
      const ex = await prisma.academicExtracurricular.create({
        data: { schoolId, ...ekskuls[i] },
      });
      await prisma.academicExtracurricularMember.createMany({
        data: students.slice(i * 3, i * 3 + 4).map((st) => ({
          schoolId,
          extracurricularId: ex.id,
          termId,
          studentId: st.id,
          predicate: 'A',
          description: 'Sangat aktif mengikuti latihan rutin dan kegiatan sekolah.',
        })),
        skipDuplicates: true,
      });
    }
  }

  // 4. Ujian Online (CBT)
  if ((await prisma.cbtQuestion.count({ where: { schoolId } })) === 0) {
    const q1 = await prisma.cbtQuestion.create({
      data: {
        schoolId,
        subject: 'Informatika',
        type: 'SINGLE',
        prompt: 'Protokol standar yang digunakan untuk mengenkripsi komunikasi web (HTTPS) adalah?',
        content: { options: ['FTP', 'TLS / SSL', 'ICMP', 'ARP'] },
        answerKey: { correct: 1 },
        points: 20,
        createdById: adminUserId,
      },
    });
    const q2 = await prisma.cbtQuestion.create({
      data: {
        schoolId,
        subject: 'Informatika',
        type: 'MULTIPLE',
        prompt:
          'Manakah di bawah ini yang termasuk sistem manajemen basis data relasional (RDBMS)?',
        content: { options: ['PostgreSQL', 'Redis', 'MySQL', 'Nginx'] },
        answerKey: { correct: [0, 2] },
        points: 20,
        createdById: adminUserId,
      },
    });
    const q3 = await prisma.cbtQuestion.create({
      data: {
        schoolId,
        subject: 'Informatika',
        type: 'TRUE_FALSE',
        prompt: 'Tentukan benar atau salah pernyataan jaringan komputer berikut:',
        content: {
          statements: [
            'Port default HTTP adalah 80.',
            'Alamat IP 127.0.0.1 merujuk pada perangkat localhost.',
          ],
        },
        answerKey: { truth: [true, true] },
        points: 20,
        createdById: adminUserId,
      },
    });
    const q4 = await prisma.cbtQuestion.create({
      data: {
        schoolId,
        subject: 'Informatika',
        type: 'SHORT',
        prompt: 'Singkatan dari Structured Query Language adalah?',
        content: {},
        answerKey: { accepted: ['SQL'] },
        points: 20,
        createdById: adminUserId,
      },
    });
    const q5 = await prisma.cbtQuestion.create({
      data: {
        schoolId,
        subject: 'Informatika',
        type: 'ESSAY',
        prompt:
          'Jelaskan secara singkat manfaat backup database berkala bagi sistem informasi sekolah.',
        content: {},
        answerKey: {
          rubric:
            'Menyebutkan pemulihan data saat terjadi kerusakan/kehilangan dan menjaga kelangsungan layanan.',
        },
        points: 20,
        createdById: adminUserId,
      },
    });

    const exam = await prisma.cbtExam.create({
      data: {
        schoolId,
        title: 'Latihan Ujian Informatika Dasar',
        subject: 'Informatika',
        classroomIds: [classrooms[0].id],
        startsAt: daysAgoDate(1),
        endsAt: daysFromNow(14),
        durationMinutes: 45,
        status: 'PUBLISHED',
        showScore: true,
        partialCredit: true,
        createdById: adminUserId,
      },
    });
    const qIds = [q1.id, q2.id, q3.id, q4.id, q5.id];
    await prisma.cbtExamQuestion.createMany({
      data: qIds.map((questionId, idx) => ({
        schoolId,
        examId: exam.id,
        questionId,
        sortOrder: idx + 1,
      })),
    });
  }

  // 5. SPMB / PPDB
  if ((await prisma.ppdbPeriod.count({ where: { schoolId } })) === 0) {
    const period = await prisma.ppdbPeriod.create({
      data: {
        schoolId,
        academicYearId,
        name: 'SPMB Gelombang 1 Tahun 2026/2027',
        description: 'Penerimaan murid baru jalur prestasi, afirmasi, dan reguler.',
        registrationStart: daysAgoDate(10),
        registrationEnd: daysFromNow(30),
        announcementDate: daysFromNow(35),
        status: 'OPEN',
        isPublicOpen: true,
        capacity: 180,
        requirements: ['Fotokopi Kartu Keluarga', 'Rapor Semester 1–5', 'Pas Foto 3x4'],
      },
    });
    const tPrestasi = await prisma.ppdbTrack.create({
      data: {
        schoolId,
        periodId: period.id,
        name: 'Jalur Prestasi',
        kind: 'ACHIEVEMENT',
        quota: 60,
      },
    });
    const tAfirmasi = await prisma.ppdbTrack.create({
      data: {
        schoolId,
        periodId: period.id,
        name: 'Jalur Afirmasi',
        kind: 'AFFIRMATION',
        quota: 40,
      },
    });
    const tReguler = await prisma.ppdbTrack.create({
      data: {
        schoolId,
        periodId: period.id,
        name: 'Jalur Domisili / Reguler',
        kind: 'DOMICILE',
        quota: 80,
      },
    });
    const applicants = [
      {
        no: 'SPMB-2026-001',
        name: 'Nadia Kusuma',
        gender: 'FEMALE' as const,
        trackId: tPrestasi.id,
        status: 'ACCEPTED' as const,
        score: 91.5,
      },
      {
        no: 'SPMB-2026-002',
        name: 'Rizky Pratama',
        gender: 'MALE' as const,
        trackId: tReguler.id,
        status: 'VERIFIED' as const,
        score: 86.0,
      },
      {
        no: 'SPMB-2026-003',
        name: 'Salsa Maharani',
        gender: 'FEMALE' as const,
        trackId: tAfirmasi.id,
        status: 'SUBMITTED' as const,
        score: 84.2,
      },
      {
        no: 'SPMB-2026-004',
        name: 'Bagas Saputra',
        gender: 'MALE' as const,
        trackId: tPrestasi.id,
        status: 'ACCEPTED' as const,
        score: 89.8,
      },
      {
        no: 'SPMB-2026-005',
        name: 'Intan Permata',
        gender: 'FEMALE' as const,
        trackId: tReguler.id,
        status: 'SUBMITTED' as const,
        score: 82.4,
      },
    ];
    for (let i = 0; i < applicants.length; i += 1) {
      const a = applicants[i];
      await prisma.ppdbApplicant.create({
        data: {
          schoolId,
          periodId: period.id,
          trackId: a.trackId,
          majorId: majors[i % Math.max(1, majors.length)]?.id ?? null,
          registrationNo: a.no,
          accessCode: `DEMO0${i + 1}`,
          fullName: a.name,
          nisn: `009887700${i + 1}`,
          gender: a.gender,
          previousSchool: `SMPN ${i + 1} Contoh`,
          guardianName: `Orang Tua ${a.name.split(' ')[0]}`,
          guardianPhone: `08120000100${i + 1}`,
          score: a.score,
          status: a.status,
        },
      });
    }
  }
}
