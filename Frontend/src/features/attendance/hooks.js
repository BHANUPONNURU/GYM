import { useQuery } from '@tanstack/react-query'
import { attendanceApi } from '../../services/api'
export function useAttendance(params) {
  return useQuery({ queryKey: ['attendance', params], queryFn: () => attendanceApi.getAll(params).then((r) => Array.isArray(r) ? r : r?.content ?? []) })
}
export function useAttendanceSummary(params) {
  return useQuery({ queryKey: ['attendance-summary', params], queryFn: () => attendanceApi.getSummary(params).then((r) => Array.isArray(r) ? r : []) })
}
