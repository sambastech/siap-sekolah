import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export interface SwitchableSchool {
  id: string;
  name: string;
  slug: string | null;
  institutionType: string;
}

export function useMySchools(enabled = true) {
  return useQuery({
    queryKey: ['auth', 'schools'],
    queryFn: () => api.get<SwitchableSchool[]>('/auth/schools'),
    enabled,
    staleTime: 60_000,
  });
}

export function useSwitchSchool() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (schoolId: string) =>
      api.post<{ school: SwitchableSchool }>('/auth/switch-school', { schoolId }),
    onSuccess: (res) => {
      qc.clear();
      toast.success(`Beralih ke ${res.school.name}`);
      void navigate('/modules');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal beralih sekolah');
    },
  });
}
