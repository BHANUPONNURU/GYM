package com.fitness.subscription.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.fitness.subscription.dto.AttendanceResponse;

@FeignClient(name = "attendance-service")
public interface AttendanceClient {

    @GetMapping("/api/attendance/{id}")
    AttendanceResponse getAttendanceById(@PathVariable("id") Long id);
}