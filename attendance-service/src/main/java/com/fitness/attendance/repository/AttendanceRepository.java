package com.fitness.attendance.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.attendance.entity.Attendance;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

}