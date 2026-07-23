package com.enterprise.seatadmin.common;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.springframework.dao.*;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(Exceptions.NotFound.class)
    ResponseEntity<ApiResponse<Void>> notFound(Exception e, HttpServletRequest r) {
        return error(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", e.getMessage(), r, List.of());
    }

    @ExceptionHandler({Exceptions.Conflict.class, OptimisticLockingFailureException.class, DataIntegrityViolationException.class})
    ResponseEntity<ApiResponse<Void>> conflict(Exception e, HttpServletRequest r) {
        return error(HttpStatus.CONFLICT, "RESOURCE_CONFLICT", e.getMessage(), r, List.of());
    }

    @ExceptionHandler(Exceptions.BusinessRule.class)
    ResponseEntity<ApiResponse<Void>> business(Exception e, HttpServletRequest r) {
        return error(HttpStatus.UNPROCESSABLE_ENTITY, "BUSINESS_RULE_VIOLATION", e.getMessage(), r, List.of());
    }

    @ExceptionHandler(Exceptions.PreconditionRequired.class)
    ResponseEntity<ApiResponse<Void>> precondition(Exception e, HttpServletRequest r) {
        return error(HttpStatus.PRECONDITION_REQUIRED, "IF_MATCH_REQUIRED", e.getMessage(), r, List.of());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ApiResponse<Void>> invalidParameter(IllegalArgumentException e, HttpServletRequest r) {
        return error(HttpStatus.BAD_REQUEST, "INVALID_QUERY_PARAMETER", e.getMessage(), r, List.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiResponse<Void>> validation(MethodArgumentNotValidException e, HttpServletRequest r) {
        var violations = e.getBindingResult().getFieldErrors().stream().map(x -> new ApiError.FieldViolation(x.getField(), Objects.toString(x.getDefaultMessage(), "invalid"))).toList();
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", r, violations);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ApiResponse<Void>> constraint(ConstraintViolationException e, HttpServletRequest r) {
        var violations = e.getConstraintViolations().stream().map(x -> new ApiError.FieldViolation(x.getPropertyPath().toString(), x.getMessage())).toList();
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", r, violations);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiResponse<Void>> unexpected(Exception e, HttpServletRequest r) {
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "An unexpected error occurred", r, List.of());
    }

    private ResponseEntity<ApiResponse<Void>> error(HttpStatus status, String code, String message, HttpServletRequest r, List<ApiError.FieldViolation> v) {
        String id = Objects.toString(r.getAttribute(RequestIdFilter.ATTRIBUTE), "");
        return ResponseEntity.status(status).body(ApiResponse.failure(new ApiError(code, message, v), id));
    }
}
