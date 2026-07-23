package com.enterprise.seatbooking.application;

public class BookingConflictException extends RuntimeException {
    public BookingConflictException(String message) { super(message); }
}
