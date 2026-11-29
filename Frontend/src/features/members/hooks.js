import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { membersApi, subscriptionsApi } from '../../services/api'

const list = (value) => Array.isArray(value) ? value : value?.content ?? []
export function useMembers(params) {
  return useQuery({ queryKey: ['members', params], queryFn: () => membersApi.getAll(params).then(list) })
}
export function useMemberSubscriptions() {
  return useQuery({ queryKey: ['subscriptions'], queryFn: () => subscriptionsApi.getAll().then(list) })
}
export function useDeleteMember() {
  const client = useQueryClient()
  return useMutation({ mutationFn: membersApi.delete, onSuccess: () => client.invalidateQueries({ queryKey: ['members'] }) })
}
