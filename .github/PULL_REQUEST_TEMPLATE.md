## Ringkasan Perubahan

<!-- Jelaskan secara singkat apa yang diubah dan alasannya -->

Closes #<!-- nomor issue terkait, bila ada -->

## Jenis Perubahan

- [ ] Perbaikan bug (`fix`)
- [ ] Fitur baru (`feat`)
- [ ] Refactor / perawatan kode (`refactor`)
- [ ] Dokumentasi (`docs`)
- [ ] Tes (`test`)
- [ ] Perubahan skema database (wajib sudah didiskusikan di Issue)

## Verifikasi yang Sudah Dijalankan

- [ ] `pnpm lint` lulus tanpa error
- [ ] `pnpm typecheck` lulus tanpa error
- [ ] `pnpm --filter api test` lulus (dan E2E relevan bila menyentuh API)
- [ ] `pnpm --filter web build` lulus (bila menyentuh frontend)

## Checklist Aturan SIAP Sekolah

- [ ] Isolasi tenant terjaga (`schoolId` dari sesi, bukan body/query; relasi FK divalidasi dalam sekolah yang sama)
- [ ] Semua endpoint baru/diubah memakai `@RequireModule()` + `@RequirePermission()` (atau `@SessionOnly()` / `@Public()` yang disengaja)
- [ ] Mutasi sensitif dicatat ke `audit_logs` lewat `AuditService.logAccess`
- [ ] Tidak ada file melebihi batas 500 baris
- [ ] Teks UI & pesan error berbahasa Indonesia; nama kode berbahasa Inggris
- [ ] Tidak menyertakan data pribadi asli, kredensial, atau file `.env`

## Tangkapan Layar (Opsional — wajib untuk perubahan UI)

<!-- Tempel screenshot sebelum/sesudah dengan data contoh/fiktif -->
