import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GitBranch,
  HelpCircle,
  Info,
  Mail,
  Puzzle,
} from 'lucide-react';
import { Link } from 'react-router';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CONTACT_EMAIL, DEMO_URL } from '@/features/landing/landing-content';
import { CodeBlock } from './code-block';
import { FlowDiagram, FlowNode } from './flow-diagram';
import { DOC_ARTICLES } from './guide-articles';
import { MODULE_FLOWCHARTS } from './guide-flowcharts';
import { ModuleFlowchart } from './module-flowchart';
import {
  DOC_GROUPS,
  INITIAL_BRANCH_FLOW,
  INITIAL_SETUP_FLOW,
  PPDB_FLOW,
  PROMOTION_FLOW,
  ROLE_QUICK_GUIDE,
} from './guide-flows';
import type { DocArticle } from './guide-types';

const CUSTOM_MODULE_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Permintaan Modul Custom')}`;

function splitStepTitle(raw: string, index: number): { num: string; label: string } {
  const m = raw.match(/^(\d+)\.\s+(.+)$/);
  return m ? { num: m[1], label: m[2] } : { num: String(index + 1), label: raw };
}

export function OverviewDocumentation({
  onSelectTopic,
  publicMode = false,
}: {
  onSelectTopic: (key: string) => void;
  publicMode?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-primary" aria-hidden="true" />
            <CardTitle className="text-base">Ringkasan Tugas per Peran</CardTitle>
          </div>
          <CardDescription>
            {publicMode
              ? 'Pembagian pekerjaan sehari-hari berdasarkan peran staf di sekolah.'
              : 'Pilih peran Anda untuk langsung menuju halaman utama pekerjaan sehari-hari.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROLE_QUICK_GUIDE.map((item) =>
            publicMode ? (
              <div
                key={item.role}
                className="flex flex-col justify-between gap-2 rounded-xl border bg-muted/20 p-3.5"
              >
                <span className="text-sm font-semibold">{item.role}</span>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.focus}</p>
              </div>
            ) : (
              <Link
                key={item.role}
                to={item.path}
                className="group flex flex-col justify-between gap-2 rounded-xl border bg-muted/20 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{item.role}</span>
                  <ArrowRight
                    className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.focus}</p>
              </Link>
            ),
          )}
        </CardContent>
        <CardContent className="pt-0">
          <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Puzzle className="size-4" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-semibold">Butuh modul custom untuk sekolah Anda?</div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Ceritakan kebutuhan Anda, kami bantu kembangkan modul khusus yang terhubung dengan
                  data sekolah. Hubungi {CONTACT_EMAIL}.
                </p>
              </div>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <a href={CUSTOM_MODULE_HREF}>
                <Mail className="size-4" aria-hidden="true" />
                Hubungi via email
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="size-4 text-primary" aria-hidden="true" />
            <CardTitle className="text-base">Flowchart Pengaturan Data Sekolah</CardTitle>
          </div>
          <CardDescription>
            {publicMode
              ? 'Urutan langkah pengaturan sekolah dari awal sampai operasional rutin.'
              : 'Klik setiap kotak langkah untuk langsung membuka menunya. Ikuti urutan dari kiri ke kanan.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <FlowDiagram
              title="Alur 1 · Setup Awal Sekolah (Dari Nol)"
              steps={INITIAL_SETUP_FLOW}
              publicMode={publicMode}
            />
            <div className="flex items-center justify-center text-muted-foreground">
              <ArrowDown className="size-4" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {INITIAL_BRANCH_FLOW.map((item) => (
                <FlowNode key={item.step} item={item} publicMode={publicMode} />
              ))}
            </div>
          </div>

          <div className="border-t pt-5">
            <FlowDiagram
              title="Alur 2 · Pergantian Tahun Ajaran & Kenaikan Kelas"
              steps={PROMOTION_FLOW}
              publicMode={publicMode}
            />
          </div>

          <div className="border-t pt-5">
            <FlowDiagram
              title="Alur 3 · Penerimaan Siswa Baru (SPMB)"
              steps={PPDB_FLOW}
              publicMode={publicMode}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daftar Topik Dokumentasi Modul</CardTitle>
          <CardDescription>
            Klik salah satu modul untuk membaca penjelasan konsep, langkah kerja, dan Q&amp;A.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DOC_ARTICLES.filter((art) => publicMode || !art.publicOnly).map((art) => (
            <button
              key={art.key}
              type="button"
              onClick={() => onSelectTopic(art.key)}
              className="group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${art.badgeColor}`}
              >
                <art.icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{art.title}</span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {art.summary}
                </p>
              </div>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function ArticleDocumentation({
  article,
  onSelectTopic,
  publicMode = false,
}: {
  article: DocArticle;
  onSelectTopic?: (key: string) => void;
  publicMode?: boolean;
}) {
  const groupLabel = DOC_GROUPS.find((g) => g.key === article.group)?.label ?? 'Dokumentasi';
  const flowchart = MODULE_FLOWCHARTS[article.key];

  return (
    <div className="flex flex-col gap-4">
      <nav
        aria-label="Breadcrumb dokumentasi"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <button
          type="button"
          onClick={() => onSelectTopic?.('overview')}
          className="font-medium transition-colors hover:text-foreground"
        >
          Panduan
        </button>
        <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{groupLabel}</span>
        <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="font-medium text-foreground">{article.title}</span>
      </nav>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${article.badgeColor}`}
              >
                <article.icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <CardTitle className="text-base sm:text-lg">{article.title}</CardTitle>
                <CardDescription className="mt-1">{article.summary}</CardDescription>
              </div>
            </div>
            {!publicMode && article.openPath ? (
              <Button asChild size="sm" className="w-full shrink-0 sm:w-auto">
                <Link to={article.openPath}>
                  <span>{article.openLabel ?? 'Buka halaman'}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : publicMode && article.openPath === '/tema' ? (
              <Button asChild size="sm" className="w-full shrink-0 sm:w-auto">
                <Link to="/tema">
                  <span>{article.openLabel ?? 'Buka Galeri Tema'}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : publicMode && article.openPath ? (
              <Button asChild size="sm" className="w-full shrink-0 sm:w-auto">
                <a href={`${DEMO_URL}${article.openPath}`} target="_blank" rel="noreferrer">
                  <span>Coba di Demo</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 p-4 pt-0 sm:p-6 sm:pt-0">
          {article.concepts && article.concepts.length > 0 && (
            <Alert>
              <Info className="size-4" aria-hidden="true" />
              <AlertTitle>Konsep &amp; Aturan Penting</AlertTitle>
              <AlertDescription>
                <ul className="mt-1 list-disc space-y-1.5 pl-4 text-xs leading-relaxed sm:text-sm">
                  {article.concepts.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {flowchart ? (
            <ModuleFlowchart chart={flowchart} />
          ) : article.flow ? (
            <div className="rounded-xl border bg-muted/20 p-4">
              <FlowDiagram
                title={article.flow.title}
                steps={article.flow.steps}
                publicMode={publicMode}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <BookOpen className="size-3.5" aria-hidden="true" />
              <span>Langkah Penggunaan</span>
            </h3>
            <div
              className={`grid grid-cols-1 gap-3 ${article.fullWidthSteps ? '' : 'md:grid-cols-2'}`}
            >
              {article.steps.map((st, idx) => {
                const { num, label } = splitStepTitle(st.title, idx);
                return (
                  <div
                    key={st.title}
                    className="rounded-xl border bg-card p-4 transition-colors hover:border-primary/30"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${article.badgeColor}`}
                      >
                        {num}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold leading-snug">{label}</div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {st.detail}
                        </p>
                        {st.code && <CodeBlock code={st.code} label={st.codeLabel} />}
                        {!publicMode && st.path && (
                          <div className="mt-2.5">
                            <Link
                              to={st.path}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                            >
                              <span>{st.pathLabel ?? 'Buka menu terkait'}</span>
                              <ArrowRight className="size-3" aria-hidden="true" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t pt-5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <HelpCircle className="size-3.5" aria-hidden="true" />
              <span>Tanya Jawab (Q&amp;A) &amp; Solusi Kendala</span>
            </h3>
            <div className="flex flex-col gap-2">
              {article.faqs.map((faq, idx) => (
                <details
                  key={faq.question}
                  open={idx === 0}
                  className="group rounded-xl border bg-muted/20 open:bg-card open:shadow-2xs"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium select-none [&::-webkit-details-marker]:hidden">
                    <span>{faq.question}</span>
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="flex flex-col gap-2 border-t px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-2xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Penyebab
                      </span>
                      <span>{faq.cause}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-2xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Solusi
                      </span>
                      <span>{faq.solution}</span>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
