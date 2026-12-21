import { HABIT_KEYS } from '../../src/modules/habits/shared/habits.js';
import { daysAgoDate, daysFromNow, type DemoSeedContext } from './context.js';

export async function seedCommunityExtra(ctx: DemoSeedContext): Promise<void> {
  const { prisma, schoolId, adminUserId, academicYearId, teachers, students } = ctx;
  if (students.length === 0) return;

  // 1. E-Voting OSIS
  if ((await prisma.evotingElection.count({ where: { schoolId } })) === 0) {
    const election = await prisma.evotingElection.create({
      data: {
        schoolId,
        title: 'Pemilihan Ketua OSIS Periode 2026/2027',
        description: 'Gunakan hak suara secara jujur dan rahasia melalui portal siswa.',
        startsAt: daysAgoDate(1),
        endsAt: daysFromNow(7),
        status: 'PUBLISHED',
        showResultToVoters: true,
        createdById: adminUserId,
      },
    });
    await prisma.evotingCandidate.createMany({
      data: [
        {
          schoolId,
          electionId: election.id,
          number: 1,
          name: 'Arif Rahman & Dinda Putri',
          vision: 'Mewujudkan OSIS yang inklusif, kreatif, dan berprestasi di bidang teknologi.',
          mission: 'Mengadakan festival karya siswa, kelas mentoring coding, dan Jumat bersih.',
        },
        {
          schoolId,
          electionId: election.id,
          number: 2,
          name: 'Fajar Nugroho & Maya Sari',
          vision:
            'Membangun budaya literasi, disiplin, dan kepedulian sosial di lingkungan sekolah.',
          mission: 'Pojok baca tiap kelas, bakti sosial rutin, dan turnamen olahraga antar kelas.',
        },
        {
          schoolId,
          electionId: election.id,
          number: 3,
          name: 'Nabila Azzahra & Dimas Pratama',
          vision: 'Menjadikan sekolah ruang berkarya yang ramah, kolaboratif, dan modern.',
          mission:
            'Digitalisasi mading sekolah, klub kewirausahaan siswa, dan pentas seni tahunan.',
        },
      ],
    });
  }

  // 2. Persuratan & Kop Surat
  await prisma.schoolLetterhead.upsert({
    where: { schoolId },
    update: {},
    create: {
      schoolId,
      parentAgency: 'YAYASAN PENDIDIKAN CONTOH NUSANTARA',
      department: 'BIDANG PENDIDIKAN MENENGAH KEJURUAN',
      schoolName: 'SMK CONTOH',
      accreditation: 'Terakreditasi A',
      address: 'Jl. Pendidikan No. 45, Kec. Sukamaju, Kota Contoh',
      postalCode: '40123',
      phone: '(022) 720-1234',
      email: 'info@smkcontoh.sch.id',
      website: 'https://demo.siapsekolah.sambastech.web.id',
      signCity: 'Kota Contoh',
      principalName: 'Drs. Hendra Wijaya, M.Pd.',
      principalNip: '198501122010011001',
    },
  });

  if ((await prisma.letterClassification.count({ where: { schoolId } })) === 0) {
    await prisma.letterClassification.createMany({
      data: [
        { schoolId, code: '005', name: 'Undangan' },
        { schoolId, code: '421', name: 'Kesiswaan & Pendidikan' },
      ],
      skipDuplicates: true,
    });
  }
  const [cUnd, cKet] = await Promise.all([
    prisma.letterClassification.findUnique({ where: { schoolId_code: { schoolId, code: '005' } } }),
    prisma.letterClassification.findUnique({ where: { schoolId_code: { schoolId, code: '421' } } }),
  ]);

  if ((await prisma.incomingLetter.count({ where: { schoolId } })) === 0) {
    await prisma.incomingLetter.createMany({
      data: [
        {
          schoolId,
          agendaSeq: 1,
          agendaYear: 2026,
          receivedOn: daysAgoDate(4),
          letterNumber: '005/112/DISDIK/2026',
          letterDate: daysAgoDate(5),
          sender: 'Dinas Pendidikan Kota Contoh',
          subject: 'Undangan Rapat Koordinasi Kurikulum Merdeka',
          classificationId: cUnd?.id ?? null,
          priority: 'URGENT',
          status: 'OPEN',
          createdById: adminUserId,
        },
        {
          schoolId,
          agendaSeq: 2,
          agendaYear: 2026,
          receivedOn: daysAgoDate(2),
          letterNumber: '024/HRD-MIN/VIII/2026',
          letterDate: daysAgoDate(3),
          sender: 'PT Mitra Industri Nusantara',
          subject: 'Konfirmasi Kuota Praktik Kerja Lapangan (PKL)',
          classificationId: cKet?.id ?? null,
          priority: 'NORMAL',
          status: 'DONE',
          createdById: adminUserId,
        },
      ],
      skipDuplicates: true,
    });
  }

  if ((await prisma.outgoingLetter.count({ where: { schoolId } })) === 0) {
    await prisma.outgoingLetter.createMany({
      data: [
        {
          schoolId,
          number: '421/001/SMK-C/2026',
          seq: 1,
          year: 2026,
          classificationId: cKet?.id ?? null,
          letterDate: daysAgoDate(3),
          recipient: 'Orang Tua / Wali Siswa Kelas X',
          subject: 'Pemberitahuan Jadwal Pertemuan Wali Murid',
          body: 'Dengan hormat, kami mengundang Bapak/Ibu wali murid untuk menghadiri pertemuan awal semester.',
          createdById: adminUserId,
        },
        {
          schoolId,
          number: '421/002/SMK-C/2026',
          seq: 2,
          year: 2026,
          classificationId: cKet?.id ?? null,
          letterDate: daysAgoDate(1),
          recipient: 'HRD PT Mitra Industri Nusantara',
          subject: 'Pengantar Siswa Peserta PKL Gelombang 1',
          body: 'Bersama surat ini kami sampaikan daftar nama siswa peserta Praktik Kerja Lapangan.',
          createdById: adminUserId,
        },
      ],
      skipDuplicates: true,
    });
  }

  // 3. Aduan Keamanan (Contoh Fiktif)
  if ((await prisma.safetyReport.count({ where: { schoolId } })) === 0) {
    await prisma.safetyReport.createMany({
      data: [
        {
          schoolId,
          code: 'SFT-2026-001',
          anonymous: true,
          category: 'BULLYING',
          incidentDate: daysAgoDate(3),
          location: 'Kantin Sekolah',
          description:
            'Contoh laporan demo: terjadi ejekan verbal antar siswa saat jam istirahat. Tim BK menindaklanjuti secara persuasif.',
          status: 'IN_REVIEW',
        },
        {
          schoolId,
          code: 'SFT-2026-002',
          anonymous: false,
          reporterStudentId: students[0].id,
          category: 'OTHER',
          incidentDate: daysAgoDate(7),
          location: 'Koridor Lantai 2',
          description:
            'Contoh laporan demo: pagar tangga lantai 2 agak longgar dan perlu diperbaiki agar aman bagi siswa.',
          status: 'CLOSED',
          outcome: 'PROVEN',
          conclusion: 'Sudah diperbaiki oleh tim sarana prasarana sekolah.',
          closedAt: daysAgoDate(5),
        },
      ],
    });
  }

  // 4. Jurnal 7 Kebiasaan Anak Indonesia Hebat
  if ((await prisma.habitJournal.count({ where: { schoolId } })) === 0) {
    const fullHabits = Object.fromEntries(HABIT_KEYS.map((k) => [k, true]));
    for (const st of students.slice(0, 4)) {
      for (let d = 3; d >= 1; d -= 1) {
        await prisma.habitJournal.create({
          data: {
            schoolId,
            studentId: st.id,
            date: daysAgoDate(d),
            habits: fullHabits,
            wakeTime: '05:00',
            sleepTime: '21:30',
            note: 'Berolahraga pagi 20 menit dan mengulang materi Informatika.',
            teacherNote: d === 1 ? 'Bagus, pertahankan konsistensinya!' : null,
          },
        });
      }
    }
  }

  // 5. Alumni (Tracer Study & Permohonan Legalisir)
  if ((await prisma.alumniTracer.count({ where: { schoolId } })) === 0) {
    const graduatedStudents = await prisma.student.findMany({
      where: { schoolId, status: 'GRADUATED' },
      select: { id: true },
      take: 3,
    });
    const alumniTargets =
      graduatedStudents.length >= 2
        ? graduatedStudents
        : await Promise.all(
            [1, 2].map((n) =>
              prisma.student.upsert({
                where: { schoolId_nis: { schoolId, nis: `23090${n}` } },
                update: {},
                create: {
                  schoolId,
                  nis: `23090${n}`,
                  nisn: `00200723090${n}`,
                  name: n === 1 ? 'Raka Pradipta (Alumni)' : 'Siti Nurhaliza (Alumni)',
                  gender: n === 1 ? 'MALE' : 'FEMALE',
                  status: 'GRADUATED',
                },
                select: { id: true },
              }),
            ),
          );

    await prisma.alumniTracer.createMany({
      data: [
        {
          schoolId,
          studentId: alumniTargets[0].id,
          activity: 'WORKING',
          institution: 'PT Teknologi Nusantara',
          position: 'Junior Network Engineer',
          relevant: true,
          note: 'Langsung bekerja 2 bulan setelah lulus melalui BKK sekolah.',
        },
        ...(alumniTargets[1]
          ? [
              {
                schoolId,
                studentId: alumniTargets[1].id,
                activity: 'STUDYING' as const,
                institution: 'Politeknik Negeri Contoh',
                position: 'D4 Teknik Informatika',
                relevant: true,
                note: 'Diterima melalui jalur prestasi vokasi.',
              },
            ]
          : []),
      ],
      skipDuplicates: true,
    });

    await prisma.alumniRequest.createMany({
      data: [
        {
          schoolId,
          studentId: alumniTargets[0].id,
          code: 'ALM-2026-001',
          kind: 'LEGALIZATION',
          copies: 5,
          purpose: 'Persyaratan administrasi kepegawaian perusahaan',
          status: 'READY',
          staffNote: 'Berkas sudah dilegalisir, siap diambil di TU.',
        },
        ...(alumniTargets[1]
          ? [
              {
                schoolId,
                studentId: alumniTargets[1].id,
                code: 'ALM-2026-002',
                kind: 'GRADUATION_LETTER' as const,
                copies: 2,
                purpose: 'Daftar ulang kuliah',
                status: 'SUBMITTED' as const,
              },
            ]
          : []),
      ],
      skipDuplicates: true,
    });
  }

  // PKL / Prakerin
  const partnerSeed = [
    {
      name: 'PT Mitra Industri Nusantara',
      sector: 'Teknologi Informasi & Otomasi',
      address: 'Kawasan Industri Jababeka Blok C-12',
      city: 'Bekasi',
      contactName: 'Bapak Hendra Wijaya',
      contactPhone: '081234567890',
      quota: 10,
    },
    {
      name: 'Kantor Akuntan Publik Pratama',
      sector: 'Jasa Keuangan & Akuntansi',
      address: 'Jl. Jenderal Sudirman No. 45',
      city: 'Jakarta Pusat',
      contactName: 'Ibu Rina Kusuma',
      contactPhone: '081298765432',
      quota: 6,
    },
  ];

  for (const p of partnerSeed) {
    await prisma.pklPartner.upsert({
      where: { schoolId_name: { schoolId, name: p.name } },
      update: {},
      create: { schoolId, ...p },
    });
  }

  const pklPeriod = await prisma.pklPeriod.upsert({
    where: { schoolId_name: { schoolId, name: 'PKL Gelombang 1 2026/2027' } },
    update: {},
    create: {
      schoolId,
      academicYearId,
      name: 'PKL Gelombang 1 2026/2027',
      startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: new Date('2026-12-20T00:00:00.000Z'),
      isActive: true,
    },
  });

  const seededPartners = await prisma.pklPartner.findMany({
    where: { schoolId },
    orderBy: { name: 'asc' },
    take: 2,
  });

  if (seededPartners.length > 0 && students.length >= 2) {
    const placementData = [
      {
        studentId: students[0].id,
        partnerId: seededPartners[0].id,
        teacherId: teachers[0]?.id ?? null,
        mentorName: 'Hendra Wijaya',
        status: 'ACTIVE' as const,
      },
      {
        studentId: students[1].id,
        partnerId: (seededPartners[1] ?? seededPartners[0]).id,
        teacherId: teachers[1]?.id ?? teachers[0]?.id ?? null,
        mentorName: 'Rina Kusuma',
        status: 'COMPLETED' as const,
        schoolScore: 88,
        industryScore: 92,
        finalScore: 90,
        predicate: 'A (Sangat Baik)',
      },
    ];

    for (const item of placementData) {
      await prisma.pklPlacement.upsert({
        where: { periodId_studentId: { periodId: pklPeriod.id, studentId: item.studentId } },
        update: {},
        create: {
          schoolId,
          periodId: pklPeriod.id,
          startDate: pklPeriod.startDate,
          endDate: pklPeriod.endDate,
          ...item,
        },
      });
    }

    const firstPlacement = await prisma.pklPlacement.findUnique({
      where: { periodId_studentId: { periodId: pklPeriod.id, studentId: students[0].id } },
    });
    if (firstPlacement) {
      await prisma.pklJournal.upsert({
        where: {
          placementId_journalDate: {
            placementId: firstPlacement.id,
            journalDate: new Date('2026-07-02T00:00:00.000Z'),
          },
        },
        update: {},
        create: {
          schoolId,
          placementId: firstPlacement.id,
          journalDate: new Date('2026-07-02T00:00:00.000Z'),
          activity: 'Orientasi K3 dan pengenalan alur kerja jaringan kantor.',
          note: 'Berjalan lancar bersama mentor industri.',
          status: 'APPROVED',
          teacherComment: 'Bagus, pertahankan kedisiplinan.',
          verifiedAt: new Date('2026-07-03T08:00:00.000Z'),
        },
      });
    }
  }
}
