import { daysAgoDate, daysFromNow, type DemoSeedContext } from './context.js';

export async function seedServicesExtra(ctx: DemoSeedContext): Promise<void> {
  const { prisma, schoolId, adminUserId, academicYearId, classrooms, teachers, students } = ctx;
  if (students.length === 0) return;

  // 1. Tabungan Siswa
  if ((await prisma.savingsAccount.count({ where: { schoolId } })) === 0) {
    let seq = 1;
    for (const st of students.slice(0, 8)) {
      const deposit1 = 150000 + seq * 25000;
      const deposit2 = 100000;
      const withdraw1 = 50000;
      const bal1 = deposit1;
      const bal2 = bal1 + deposit2;
      const bal3 = bal2 - withdraw1;

      const acc = await prisma.savingsAccount.create({
        data: { schoolId, studentId: st.id, balance: bal3, status: 'ACTIVE' },
      });
      await prisma.savingsTransaction.createMany({
        data: [
          {
            schoolId,
            accountId: acc.id,
            studentId: st.id,
            number: `TB/2026/${String(seq * 3 - 2).padStart(4, '0')}`,
            type: 'DEPOSIT',
            amount: deposit1,
            balanceAfter: bal1,
            method: 'CASH',
            occurredAt: daysAgoDate(20),
            recordedById: adminUserId,
            note: 'Setoran awal semester',
          },
          {
            schoolId,
            accountId: acc.id,
            studentId: st.id,
            number: `TB/2026/${String(seq * 3 - 1).padStart(4, '0')}`,
            type: 'DEPOSIT',
            amount: deposit2,
            balanceAfter: bal2,
            method: 'CASH',
            occurredAt: daysAgoDate(10),
            recordedById: adminUserId,
            note: 'Setoran rutin',
          },
          {
            schoolId,
            accountId: acc.id,
            studentId: st.id,
            number: `TB/2026/${String(seq * 3).padStart(4, '0')}`,
            type: 'WITHDRAWAL',
            amount: withdraw1,
            balanceAfter: bal3,
            method: 'CASH',
            occurredAt: daysAgoDate(3),
            recordedById: adminUserId,
            note: 'Penarikan keperluan buku',
          },
        ],
      });
      seq += 1;
    }
  }

  // 2. Kepegawaian (HRIS: Profil, Penugasan, Absensi Staf)
  if ((await prisma.employeeProfile.count({ where: { schoolId } })) === 0 && teachers.length > 0) {
    await prisma.employeeProfile.createMany({
      data: teachers.slice(0, 6).map((t, idx) => ({
        schoolId,
        teacherId: t.id,
        category: idx < 5 ? 'TEACHER' : 'STAFF',
        position:
          idx === 0
            ? 'Wakil Kepala Bidang Kurikulum'
            : idx === 5
              ? 'Staf Tata Usaha'
              : 'Guru Mata Pelajaran',
        lastEducation: idx === 0 ? 'S2 Pendidikan' : 'S1 Pendidikan',
        joinDate: new Date(`201${5 + (idx % 5)}-07-01T00:00:00.000Z`),
      })),
      skipDuplicates: true,
    });
  }

  if ((await prisma.hrisAssignment.count({ where: { schoolId } })) === 0 && teachers.length > 0) {
    for (let i = 0; i < Math.min(3, teachers.length); i += 1) {
      await prisma.hrisAssignment.create({
        data: {
          schoolId,
          teacherId: teachers[i].id,
          type: i < classrooms.length ? 'HOMEROOM' : 'DUTY',
          classroomId: classrooms[i]?.id ?? null,
          weekday: i + 1,
          title: i < classrooms.length ? `Wali Kelas ${classrooms[i].name}` : 'Guru Piket Harian',
          startDate: new Date('2026-07-13T00:00:00.000Z'),
          createdById: adminUserId,
        },
      });
    }
  }

  if ((await prisma.staffAttendance.count({ where: { schoolId } })) === 0 && teachers.length > 0) {
    for (let d = 3; d >= 1; d -= 1) {
      await prisma.staffAttendance.createMany({
        data: teachers.slice(0, 5).map((t, idx) => ({
          schoolId,
          teacherId: t.id,
          date: daysAgoDate(d),
          status: idx === 4 && d === 1 ? 'LATE' : 'PRESENT',
          checkIn: idx === 4 && d === 1 ? '07:22' : '06:55',
          checkOut: '15:15',
          recordedById: adminUserId,
        })),
        skipDuplicates: true,
      });
    }
  }

  // 3. Tata Tertib
  if ((await prisma.disciplineRule.count({ where: { schoolId } })) === 0) {
    const r1 = await prisma.disciplineRule.create({
      data: { schoolId, name: 'Terlambat masuk sekolah > 15 menit', severity: 'LIGHT', points: 5 },
    });
    const r2 = await prisma.disciplineRule.create({
      data: { schoolId, name: 'Atribut seragam tidak lengkap', severity: 'LIGHT', points: 5 },
    });
    const r3 = await prisma.disciplineRule.create({
      data: {
        schoolId,
        name: 'Tidak mengikuti upacara tanpa keterangan',
        severity: 'MEDIUM',
        points: 15,
      },
    });
    await prisma.disciplineRule.create({
      data: {
        schoolId,
        name: 'Meninggalkan kelas tanpa izin guru',
        severity: 'MEDIUM',
        points: 20,
      },
    });

    await prisma.disciplineRecord.createMany({
      data: [
        {
          schoolId,
          studentId: students[1]?.id ?? students[0].id,
          ruleId: r1.id,
          academicYearId,
          classroomId: classrooms[0]?.id ?? null,
          ruleName: r1.name,
          severity: r1.severity,
          points: r1.points,
          occurredAt: daysAgoDate(4),
          location: 'Gerbang Utama',
          description: 'Terlambat 20 menit, sudah diberi pembinaan ringan.',
          reportedById: adminUserId,
        },
        {
          schoolId,
          studentId: students[2]?.id ?? students[0].id,
          ruleId: r2.id,
          academicYearId,
          classroomId: classrooms[0]?.id ?? null,
          ruleName: r2.name,
          severity: r2.severity,
          points: r2.points,
          occurredAt: daysAgoDate(2),
          location: 'Lapangan Upacara',
          description: 'Lupa memakai dasi sekolah.',
          reportedById: adminUserId,
        },
        {
          schoolId,
          studentId: students[3]?.id ?? students[0].id,
          ruleId: r3.id,
          academicYearId,
          classroomId: classrooms[0]?.id ?? null,
          ruleName: r3.name,
          severity: r3.severity,
          points: r3.points,
          occurredAt: daysAgoDate(1),
          location: 'Lapangan Upacara',
          reportedById: adminUserId,
        },
      ],
    });
  }

  // 4. Perpustakaan
  if ((await prisma.libraryBook.count({ where: { schoolId } })) === 0) {
    const books = [
      {
        code: 'BK-001',
        title: 'Algoritma & Pemrograman Dasar',
        author: 'Rinaldi Munir',
        category: 'Teknologi',
        shelf: 'Rak A1',
        copies: 5,
      },
      {
        code: 'BK-002',
        title: 'Administrasi Jaringan Komputer',
        author: 'Wahana Komputer',
        category: 'Teknologi',
        shelf: 'Rak A2',
        copies: 4,
      },
      {
        code: 'BK-003',
        title: 'Pengantar Akuntansi Keuangan',
        author: 'Slamet Sugiri',
        category: 'Ekonomi',
        shelf: 'Rak B1',
        copies: 6,
      },
      {
        code: 'BK-004',
        title: 'Laskar Pelangi',
        author: 'Andrea Hirata',
        category: 'Fiksi',
        shelf: 'Rak C1',
        copies: 3,
      },
      {
        code: 'BK-005',
        title: 'Matematika Diskrit untuk SMK',
        author: 'Tim Penulis',
        category: 'Pelajaran',
        shelf: 'Rak D1',
        copies: 8,
      },
    ];
    const createdBooks = [];
    for (const b of books) {
      createdBooks.push(
        await prisma.libraryBook.create({ data: { schoolId, publishYear: 2023, ...b } }),
      );
    }
    await prisma.libraryLoan.createMany({
      data: [
        {
          schoolId,
          number: 'PJM/2026/0001',
          bookId: createdBooks[0].id,
          borrowerType: 'STUDENT',
          studentId: students[0].id,
          borrowedAt: daysAgoDate(5),
          dueDate: daysFromNow(2),
          status: 'BORROWED',
          recordedById: adminUserId,
        },
        {
          schoolId,
          number: 'PJM/2026/0002',
          bookId: createdBooks[2].id,
          borrowerType: 'STUDENT',
          studentId: students[1]?.id ?? students[0].id,
          borrowedAt: daysAgoDate(12),
          dueDate: daysAgoDate(5),
          returnedAt: daysAgoDate(6),
          status: 'RETURNED',
          recordedById: adminUserId,
          returnedById: adminUserId,
        },
      ],
    });
  }

  // 5. Buku Tamu
  if ((await prisma.guestVisit.count({ where: { schoolId } })) === 0) {
    await prisma.guestVisit.createMany({
      data: [
        {
          schoolId,
          name: 'Budi Santoso',
          institution: 'PT Mitra Industri Nusantara',
          phone: '081311223344',
          purpose: 'Koordinasi program magang / PKL siswa kelas XI',
          meetWith: 'Wakil Kepala Humas',
          arrivedAt: daysAgoDate(2),
          leftAt: daysAgoDate(2),
          source: 'DESK',
          recordedById: adminUserId,
        },
        {
          schoolId,
          name: 'Ibu Ratna Dewi',
          institution: 'Orang Tua Siswa',
          phone: '081299887766',
          purpose: 'Konsultasi beasiswa dan administrasi SPP',
          meetWith: 'Bagian Keuangan',
          arrivedAt: daysAgoDate(1),
          source: 'SELF',
        },
        {
          schoolId,
          name: 'Dinas Pendidikan Kota Contoh',
          institution: 'Pengawas SMK',
          purpose: 'Supervisi mutu pembelajaran semester ganjil',
          meetWith: 'Kepala Sekolah',
          visitorCount: 2,
          arrivedAt: daysAgoDate(0),
          source: 'DESK',
          recordedById: adminUserId,
        },
      ],
    });
  }

  // 6. Inventaris
  if ((await prisma.inventoryLocation.count({ where: { schoolId } })) === 0) {
    const locLab = await prisma.inventoryLocation.create({
      data: { schoolId, name: 'Lab Komputer TKJ 1', description: 'Lantai 2 Gedung B' },
    });
    const locPerpus = await prisma.inventoryLocation.create({
      data: { schoolId, name: 'Perpustakaan Sekolah', description: 'Lantai 1 Gedung A' },
    });
    const locGuru = await prisma.inventoryLocation.create({
      data: { schoolId, name: 'Ruang Guru', description: 'Lantai 1 Gedung Utama' },
    });
    await prisma.inventoryItem.createMany({
      data: [
        {
          schoolId,
          code: 'INV-KOM-001',
          name: 'PC Praktikum Siswa Core i5',
          category: 'Elektronik',
          locationId: locLab.id,
          quantity: 32,
          unit: 'unit',
          condition: 'GOOD',
          fundingSource: 'Dana BOS',
        },
        {
          schoolId,
          code: 'INV-NET-002',
          name: 'Switch Manageable 24-Port',
          category: 'Jaringan',
          locationId: locLab.id,
          quantity: 2,
          unit: 'unit',
          condition: 'GOOD',
          fundingSource: 'Dana BOS',
        },
        {
          schoolId,
          code: 'INV-PRJ-003',
          name: 'Proyektor LCD Ruang Kelas',
          category: 'Elektronik',
          locationId: locGuru.id,
          quantity: 8,
          unit: 'unit',
          condition: 'GOOD',
          fundingSource: 'Dana BOS',
        },
        {
          schoolId,
          code: 'INV-PRJ-004',
          name: 'Proyektor LCD Cadangan',
          category: 'Elektronik',
          locationId: locGuru.id,
          quantity: 1,
          unit: 'unit',
          condition: 'MINOR_DAMAGE',
          note: 'Lampu mulai redup',
        },
        {
          schoolId,
          code: 'INV-MBL-005',
          name: 'Rak Buku Baja 2 Sisi',
          category: 'Mebel',
          locationId: locPerpus.id,
          quantity: 10,
          unit: 'unit',
          condition: 'GOOD',
          fundingSource: 'Komite',
        },
      ],
    });
  }
}
