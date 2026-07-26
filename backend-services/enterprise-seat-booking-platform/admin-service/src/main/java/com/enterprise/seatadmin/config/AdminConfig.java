package com.enterprise.seatadmin.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.*;

import java.time.*;
import java.util.concurrent.TimeUnit;

@Configuration
public class AdminConfig {
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    CacheManager cacheManager(@Value("${admin.cache.maximum-size:10000}") long size, @Value("${admin.cache.ttl-seconds:60}") long ttl) {
        var manager = new CaffeineCacheManager("organizations", "locations", "facilities", "floors", "zones", "seatClassification", "capacityFilters");
        manager.setCaffeine(Caffeine.newBuilder().maximumSize(size).expireAfterWrite(ttl, TimeUnit.SECONDS).recordStats());
        return manager;
    }

}
