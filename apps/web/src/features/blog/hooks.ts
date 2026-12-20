import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as blogApi from './api';

export function useBlogCategories() {
  return useQuery({
    queryKey: ['blog', 'categories'],
    queryFn: blogApi.listBlogCategories,
  });
}

export function useCreateBlogCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.createBlogCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', 'categories'] }),
  });
}

export function useUpdateBlogCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; slug?: string }) =>
      blogApi.updateBlogCategory(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', 'categories'] }),
  });
}

export function useDeleteBlogCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.deleteBlogCategory,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['blog', 'categories'] });
      void qc.invalidateQueries({ queryKey: ['blog', 'posts'] });
    },
  });
}

export function useBlogPosts(params: blogApi.ListBlogPostsParams = {}) {
  return useQuery({
    queryKey: ['blog', 'posts', params],
    queryFn: () => blogApi.listBlogPosts(params),
  });
}

export function useBlogPost(id: string | undefined) {
  return useQuery({
    queryKey: ['blog', 'post', id ?? ''],
    queryFn: () => blogApi.getBlogPost(id!),
    enabled: !!id,
  });
}

export function useCreateBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.createBlogPost,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', 'posts'] }),
  });
}

export function useUpdateBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Parameters<typeof blogApi.updateBlogPost>[1] & { id: string }) =>
      blogApi.updateBlogPost(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['blog', 'posts'] });
      void qc.invalidateQueries({ queryKey: ['blog', 'post', vars.id] });
    },
  });
}

export function usePublishBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.publishBlogPost,
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ['blog', 'posts'] });
      void qc.invalidateQueries({ queryKey: ['blog', 'post', id] });
    },
  });
}

export function useArchiveBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.archiveBlogPost,
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ['blog', 'posts'] });
      void qc.invalidateQueries({ queryKey: ['blog', 'post', id] });
    },
  });
}

export function useDeleteBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.deleteBlogPost,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', 'posts'] }),
  });
}

export function useWebsiteSettings() {
  return useQuery({
    queryKey: ['blog', 'settings'],
    queryFn: blogApi.getWebsiteSettings,
  });
}

export function useUpdateWebsiteSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: blogApi.updateWebsiteSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', 'settings'] }),
  });
}
