import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';

import { logout } from './api';

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useMutation({
    mutationKey: ['logout'],
    mutationFn: logout,
    onSettled: () => {
      queryClient.clear();
      void navigate(pathname.startsWith('/platform') ? '/platform/login' : '/login', {
        replace: true,
      });
    },
  });
}
