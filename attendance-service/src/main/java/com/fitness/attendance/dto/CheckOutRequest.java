package com.fitness.attendance.dto;

import jakarta.validation.constraints.Positive;

public class CheckOutRequest {
    @Positive(message = "Member ID must be positive")
    private Long memberId;
    @Positive(message = "Attendance ID must be positive")
    private Long attendanceId;

    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }
    public Long getAttendanceId() { return attendanceId; }
    public void setAttendanceId(Long attendanceId) { this.attendanceId = attendanceId; }
}
