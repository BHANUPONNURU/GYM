package com.fitness.attendance.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;

import com.fitness.attendance.client.MemberClient;
import com.fitness.attendance.dto.MemberResponse;
import com.fitness.attendance.entity.Attendance;
import com.fitness.attendance.repository.AttendanceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock
    private AttendanceRepository repository;
    @Mock
    private MemberClient memberClient;

    private AttendanceService service;

    @BeforeEach
    void setUp() {
        service = new AttendanceService(repository, memberClient);
    }

    @Test
    void rejectsDuplicateActiveCheckIn() {
        when(memberClient.getMemberById(5L)).thenReturn(new MemberResponse());
        Attendance openVisit = new Attendance(5L, LocalDateTime.now().minusHours(1), null);
        when(repository.findAll()).thenReturn(List.of(openVisit));

        assertThatThrownBy(() -> service.checkIn(5L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("active check-in");
    }

    @Test
    void rejectsCheckoutBeforeCheckinOnCreate() {
        when(memberClient.getMemberById(5L)).thenReturn(new MemberResponse());
        Attendance invalid = new Attendance(5L, LocalDateTime.now(), LocalDateTime.now().minusMinutes(1));

        assertThatThrownBy(() -> service.createAttendance(invalid))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("before check-in");
    }
}
