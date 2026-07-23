package com.enterprise.seatbooking.config;

import org.springframework.context.annotation.*;
import org.springframework.beans.factory.annotation.Value;

import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class ApplicationConfig {
    @Bean
    Clock clock(@Value("${booking.business-time-zone:Asia/Kolkata}") String businessTimeZone) {
        return Clock.system(ZoneId.of(businessTimeZone));
    }
}
