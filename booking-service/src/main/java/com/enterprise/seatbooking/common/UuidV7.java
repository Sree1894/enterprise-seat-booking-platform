package com.enterprise.seatbooking.common;

import java.security.SecureRandom;
import java.util.UUID;

/** RFC 9562 UUIDv7 generator with monotonic ordering within the same millisecond. */
public final class UuidV7 {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static long lastMillis = -1;
    private static int sequence;
    private UuidV7() {}

    public static synchronized UUID generate() {
        long now = System.currentTimeMillis();
        if (now > lastMillis) {
            lastMillis = now;
            sequence = RANDOM.nextInt(1 << 12);
        } else {
            sequence = (sequence + 1) & 0x0fff;
            if (sequence == 0) lastMillis++;
        }
        long most = ((lastMillis & 0x0000ffffffffffffL) << 16) | 0x7000L | sequence;
        long least = (RANDOM.nextLong() & 0x3fffffffffffffffL) | 0x8000000000000000L;
        return new UUID(most, least);
    }
}
