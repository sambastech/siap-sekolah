import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { LANDING_FAQS } from '../landing-content';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(LANDING_FAQS[0]?.id ?? null);

  return (
    <section
      id="faq"
      className="scroll-mt-20 border-t border-slate-200 bg-[#f8fafc] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-3xl px-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Informasi ringkas mengenai uji coba gratis, pelindungan data sekolah, domain resmi,
            hingga migrasi Dapodik.
          </p>
        </div>

        <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {LANDING_FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-trigger-${item.id}`;

            return (
              <div key={item.id} className="py-5">
                <h3 className="m-0">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 text-left text-base font-semibold text-slate-900 transition-colors hover:text-[#14377a]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-5 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#14377a]' : ''
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="mt-3 pr-8 text-sm leading-relaxed text-slate-600 sm:text-base"
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
