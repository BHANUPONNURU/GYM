import { useQuery } from '@tanstack/react-query'
import { subscriptionsApi } from '../../services/api'
export function useSubscriptions(params) {
  return useQuery({ queryKey: ['subscriptions', params], queryFn: () => subscriptionsApi.getAll(params).then((r) => Array.isArray(r) ? r : r?.content ?? []) })
}
