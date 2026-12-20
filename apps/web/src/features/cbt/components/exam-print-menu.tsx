import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Printer } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { SchoolFallback } from '@/lib/print/letterhead';

import { getResults } from '../api';
import { printExamMinutes, printParticipantCards } from '../print-exam';
import type { ExamDetail } from '../types';

export function ExamPrintMenu({ exam, school }: { exam: ExamDetail; school: SchoolFallback }) {
  const qc = useQueryClient();
  const run = async (kind: 'cards' | 'minutes') => {
    try {
      const results = await qc.fetchQuery({
        queryKey: ['cbt', 'results', exam.id],
        queryFn: () => getResults(exam.id),
        staleTime: 10_000,
      });
      if (kind === 'cards') printParticipantCards(exam, results, school);
      else printExamMinutes(exam, results, school);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Printer className="size-4" aria-hidden="true" />
          Cetak
          <ChevronDown className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void run('cards')}>Kartu peserta</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void run('minutes')}>Berita acara</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
