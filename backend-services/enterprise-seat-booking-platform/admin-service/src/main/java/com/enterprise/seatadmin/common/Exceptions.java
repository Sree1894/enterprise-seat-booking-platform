package com.enterprise.seatadmin.common;

public final class Exceptions {
    private Exceptions() {
    }

    public static class NotFound extends RuntimeException {
        public NotFound(String message) {
            super(message);
        }
    }

    public static class Conflict extends RuntimeException {
        public Conflict(String message) {
            super(message);
        }
    }

    public static class BusinessRule extends RuntimeException {
        public BusinessRule(String message) {
            super(message);
        }
    }

    public static class PreconditionRequired extends RuntimeException {
        public PreconditionRequired(String message) {
            super(message);
        }
    }
}
