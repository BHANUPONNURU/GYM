package com.fitness.attendance.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.fitness.attendance.client.MemberClient;
import com.fitness.attendance.entity.Attendance;
import com.fitness.attendance.repository.AttendanceRepository;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final MemberClient memberClient;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            MemberClient memberClient) {

        this.attendanceRepository = attendanceRepository;
        this.memberClient = memberClient;
    }

    public Attendance createAttendance(Attendance attendance) {

        // Verify that the member exists in Member Service
        try {
            memberClient.getMemberById(attendance.getMemberId());
        } catch (Exception ex) {
            throw new RuntimeException("Member not found with ID: " + attendance.getMemberId());
        }

        if (attendance.getCheckOutTime() != null
                && attendance.getCheckOutTime().isBefore(attendance.getCheckInTime())) {
            throw new IllegalArgumentException("Check-out time cannot be before check-in time");
        }

        return attendanceRepository.save(attendance);
    }

    public Attendance checkIn(Long memberId) {
        if (memberId == null) {
            throw new RuntimeException("Member ID is required");
        }
        try {
            memberClient.getMemberById(memberId);
        } catch (Exception ex) {
            throw new RuntimeException("Member not found with ID: " + memberId);
        }
        boolean alreadyCheckedIn = attendanceRepository.findAll().stream()
                .anyMatch(a -> memberId.equals(a.getMemberId()) && a.getCheckOutTime() == null);
        if (alreadyCheckedIn) {
            throw new RuntimeException("Member already has an active check-in: " + memberId);
        }
        Attendance attendance = new Attendance(memberId, LocalDateTime.now(), null);
        return attendanceRepository.save(attendance);
    }

    public Attendance checkOut(Long memberId, Long attendanceId) {
        Attendance target;
        if (attendanceId != null) {
            target = getAttendanceById(attendanceId);
        } else if (memberId != null) {
            target = attendanceRepository.findAll().stream()
                    .filter(a -> memberId.equals(a.getMemberId()) && a.getCheckOutTime() == null)
                    .max(Comparator.comparing((Attendance attendance) -> attendance.getCheckInTime()))
                    .orElseThrow(() -> new RuntimeException(
                            "No active check-in found for member ID: " + memberId));
        } else {
            throw new RuntimeException("Member ID or Attendance ID is required");
        }
        target.setCheckOutTime(LocalDateTime.now());
        return attendanceRepository.save(target);
    }

    public List<Attendance> getAttendanceByMember(Long memberId) {
        return attendanceRepository.findAll().stream()
                .filter(a -> memberId.equals(a.getMemberId()))
                .sorted(Comparator.comparing((Attendance attendance) -> attendance.getCheckInTime()).reversed())
                .collect(Collectors.toList());
    }

    public List<Attendance> getAllAttendance() {
        return attendanceRepository.findAll().stream()
                .sorted(Comparator.comparing((Attendance attendance) -> attendance.getCheckInTime()).reversed())
                .collect(Collectors.toList());
    }

    public Attendance getAttendanceById(Long id) {
        return attendanceRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Attendance not found with ID: " + id));
    }

    public Attendance updateAttendance(
            Long id,
            Attendance updatedAttendance) {

        Attendance existingAttendance = getAttendanceById(id);

        // Verify the member exists when changing memberId
        memberClient.getMemberById(updatedAttendance.getMemberId());

        existingAttendance.setMemberId(
                updatedAttendance.getMemberId());

        existingAttendance.setCheckInTime(
                updatedAttendance.getCheckInTime());

        existingAttendance.setCheckOutTime(
                updatedAttendance.getCheckOutTime());

        if (existingAttendance.getCheckOutTime() != null
                && existingAttendance.getCheckOutTime().isBefore(existingAttendance.getCheckInTime())) {
            throw new IllegalArgumentException("Check-out time cannot be before check-in time");
        }

        return attendanceRepository.save(existingAttendance);
    }

    public void deleteAttendance(Long id) {

        Attendance existingAttendance = getAttendanceById(id);

        attendanceRepository.delete(existingAttendance);
    }

    public List<Map<String, Object>> getAttendanceSummary(String period) {
        String[] days = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};
        LocalDate today = LocalDate.now();
        List<Attendance> filtered = attendanceRepository.findAll().stream()
                .filter(a -> {
                    if (a.getCheckInTime() == null) return false;
                    LocalDate date = a.getCheckInTime().toLocalDate();
                    if ("week".equalsIgnoreCase(period)) {
                        return !date.isBefore(today.minusDays(6)) && !date.isAfter(today);
                    } else if ("lastweek".equalsIgnoreCase(period)) {
                        return !date.isBefore(today.minusDays(13)) && !date.isAfter(today.minusDays(7));
                    } else if ("month".equalsIgnoreCase(period)) {
                        return !date.isBefore(today.minusDays(29)) && !date.isAfter(today);
                    }
                    return true;
                })
                .collect(Collectors.toList());

        int[] totalCounts = new int[7];
        int[] amCounts = new int[7];
        int[] pmCounts = new int[7];
        int maxCount = 0;

        for (Attendance a : filtered) {
            int idx = a.getCheckInTime().getDayOfWeek().getValue() - 1;
            totalCounts[idx]++;
            if (a.getCheckInTime().getHour() < 12) {
                amCounts[idx]++;
            } else {
                pmCounts[idx]++;
            }
            if (totalCounts[idx] > maxCount) {
                maxCount = totalCounts[idx];
            }
        }

        List<Map<String, Object>> summary = new ArrayList<>();
        for (int i = 0; i < days.length; i++) {
            Map<String, Object> dayMap = new HashMap<>();
            dayMap.put("day", days[i]);
            dayMap.put("count", totalCounts[i]);
            dayMap.put("amCount", amCounts[i]);
            dayMap.put("pmCount", pmCounts[i]);
            int firstPct = maxCount > 0 ? (int) Math.round((totalCounts[i] * 100.0) / maxCount) : 0;
            int secondPct = maxCount > 0 ? (int) Math.round((amCounts[i] * 100.0) / maxCount) : 0;
            dayMap.put("first", firstPct);
            dayMap.put("second", secondPct);
            summary.add(dayMap);
        }
        return summary;
    }

    public List<Attendance> getTodayAttendance() {
        LocalDate today = LocalDate.now();
        return attendanceRepository.findAll().stream()
                .filter(a -> a.getCheckInTime() != null && a.getCheckInTime().toLocalDate().equals(today))
                .collect(Collectors.toList());
    }
}
