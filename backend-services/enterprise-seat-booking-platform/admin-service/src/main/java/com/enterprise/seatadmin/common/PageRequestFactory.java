package com.enterprise.seatadmin.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Locale;
import java.util.Set;

public final class PageRequestFactory {
    private static final int MAX_PAGE_SIZE = 200;

    private PageRequestFactory() {}

    public static Pageable create(int page, int size, String rawSort,
                                  String defaultProperty, Set<String> allowedProperties) {
        if (page < 0) throw new IllegalArgumentException("page must be greater than or equal to 0");
        if (size < 1 || size > MAX_PAGE_SIZE)
            throw new IllegalArgumentException("size must be between 1 and " + MAX_PAGE_SIZE);

        String normalized = normalize(rawSort);
        if (normalized.isBlank()) normalized = defaultProperty + ",asc";

        String[] parts = normalized.split(",", -1);
        String property = parts[0].trim();
        if (!allowedProperties.contains(property))
            throw new IllegalArgumentException("Unsupported sort property: " + property);

        Sort.Direction direction = Sort.Direction.ASC;
        if (parts.length > 1 && !parts[1].isBlank()) {
            try {
                direction = Sort.Direction.fromString(parts[1].trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException invalidDirection) {
                throw new IllegalArgumentException("Sort direction must be asc or desc");
            }
        }
        if (parts.length > 2) throw new IllegalArgumentException("sort must use the format property,direction");
        return PageRequest.of(page, size, Sort.by(direction, property));
    }

    private static String normalize(String value) {
        if (value == null) return "";
        String normalized = value.trim();
        if (normalized.equalsIgnoreCase("null") || normalized.equals("[]")
                || normalized.equals("[\"\"]") || normalized.equals("['']")
                || normalized.equalsIgnoreCase("[null]") || normalized.equalsIgnoreCase("[\"null\"]")) return "";
        if (normalized.startsWith("[") && normalized.endsWith("]"))
            normalized = normalized.substring(1, normalized.length() - 1).trim();
        return normalized.replace("\"", "").replace("'", "").trim();
    }
}
