package com.fitness.member.exception;

import java.time.Instant;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.fitness.member.service.MemberService;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MemberService.MemberNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(
            MemberService.MemberNotFoundException exception,
            HttpServletRequest request) {
        return error(HttpStatus.NOT_FOUND, "Member Not Found", exception.getMessage(), request);
    }

    @ExceptionHandler(MemberService.DuplicateMemberException.class)
    public ResponseEntity<Map<String, Object>> handleDuplicate(
            MemberService.DuplicateMemberException exception,
            HttpServletRequest request) {
        return error(HttpStatus.CONFLICT, "Duplicate Member", exception.getMessage(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> fieldError.getField() + ": " + fieldError.getDefaultMessage())
                .findFirst()
                .orElse("Request validation failed");
        return error(HttpStatus.BAD_REQUEST, "Validation Error", message, request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(
            Exception exception,
            HttpServletRequest request) {
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Internal Server Error",
                "The request could not be completed", request);
    }

    private ResponseEntity<Map<String, Object>> error(
            HttpStatus status, String title, String message, HttpServletRequest request) {
        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "status", status.value(),
                "error", title,
                "message", message,
                "path", request.getRequestURI()
        ));
    }
}
