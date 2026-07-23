package com.enterprise.seatadmin.common;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, T data, ApiError error, Meta meta) {
    public static <T> ApiResponse<T> success(T data, String requestId) {
        return new ApiResponse<>(true, data, null, new Meta(requestId, Instant.now()));
    }

    public static <T> ApiResponse<T> failure(ApiError error, String requestId) {
        return new ApiResponse<>(false, null, error, new Meta(requestId, Instant.now()));
    }

    public record Meta(String requestId, Instant timestamp) {
    }
}
