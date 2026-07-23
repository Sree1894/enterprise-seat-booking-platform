package com.enterprise.seatadmin.common;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;

import java.net.URI;
import java.util.Objects;

public final class ApiResponses {
    private ApiResponses() {
    }

    public static <T> ResponseEntity<ApiResponse<T>> ok(T data, HttpServletRequest r) {
        return ResponseEntity.ok(ApiResponse.success(data, id(r)));
    }

    public static <T> ResponseEntity<ApiResponse<T>> created(T data, String location, HttpServletRequest r) {
        return ResponseEntity.created(URI.create(location)).body(ApiResponse.success(data, id(r)));
    }

    public static <T> ResponseEntity<ApiResponse<T>> accepted(T data, String location, HttpServletRequest r) {
        return ResponseEntity.accepted().location(URI.create(location)).body(ApiResponse.success(data, id(r)));
    }

    private static String id(HttpServletRequest r) {
        return Objects.toString(r.getAttribute(RequestIdFilter.ATTRIBUTE), "");
    }
}
