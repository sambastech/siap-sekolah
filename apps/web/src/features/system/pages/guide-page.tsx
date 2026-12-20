import { useState } from 'react';

import { PageHeader } from '@/components/layout/page-header';
import { GuideContent } from '../guide/guide-content';

export function Component() {
  const [activeKey, setActiveKey] = useState<string>('overview');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dokumentasi & Panduan Pengguna"
        description="Referensi alur setup sekolah, panduan lengkap setiap modul, flowchart operasional, dan tanya jawab (Q&A)."
      />
      <GuideContent activeKey={activeKey} onSelectTopic={setActiveKey} />
    </div>
  );
}
