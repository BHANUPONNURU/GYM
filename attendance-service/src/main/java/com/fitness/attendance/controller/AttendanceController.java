package com.fitness.attendance.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.fitness.attendance.entity.Attendance;
import com.fitness.attendance.dto.CheckInRequest;
import com.fitness.attendance.dto.CheckOutRequest;
import com.fitness.attendance.service.AttendanceService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping
    public ResponseEntity<Attendance> createAttendance(
            @Valid @RequestBody Attendance attendance) {

        return new ResponseEntity<>(
                attendanceService.createAttendance(attendance),
                HttpStatus.CREATED
        );
    }

    @PostMapping("/checkin")
    public ResponseEntity<Attendance> checkIn(
            @Valid @RequestBody CheckInRequest request) {

        return new ResponseEntity<>(
                attendanceService.checkIn(request.getMemberId()),
                HttpStatus.CREATED
        );
    }

    @PostMapping("/checkout")
    public ResponseEntity<Attendance> checkOut(
            @Valid @RequestBody CheckOutRequest request) {

        return ResponseEntity.ok(
                attendanceService.checkOut(request.getMemberId(), request.getAttendanceId())
        );
    }

    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Attendance>> getAttendanceByMember(
            @PathVariable Long memberId) {

        return ResponseEntity.ok(
                attendanceService.getAttendanceByMember(memberId)
        );
    }

    @GetMapping
    public ResponseEntity<List<Attendance>> getAllAttendance() {

        return ResponseEntity.ok(
                attendanceService.getAllAttendance()
        );
    }

    @GetMapping("/summary")
    public ResponseEntity<List<Map<String, Object>>> getAttendanceSummary(
            @RequestParam(defaultValue = "week") String period) {

        return ResponseEntity.ok(
                attendanceService.getAttendanceSummary(period)
        );
    }

    @GetMapping("/today")
    public ResponseEntity<List<Attendance>> getTodayAttendance() {

        return ResponseEntity.ok(
                attendanceService.getTodayAttendance()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Attendance> getAttendanceById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                attendanceService.getAttendanceById(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Attendance> updateAttendance(
            @PathVariable Long id,
            @Valid @RequestBody Attendance attendance) {

        return ResponseEntity.ok(
                attendanceService.updateAttendance(id, attendance)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteAttendance(
            @PathVariable Long id) {

        attendanceService.deleteAttendance(id);

        return ResponseEntity.ok(
                "Attendance deleted successfully"
        );
    }

}
