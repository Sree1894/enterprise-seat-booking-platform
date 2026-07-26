package com.enterprise.seatbooking.common;

import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;

class UuidV7Test {
    @Test void generatesVersionSevenVariantTwoInOrder() {
        UUID first = UuidV7.generate();
        UUID second = UuidV7.generate();
        assertThat(first.version()).isEqualTo(7);
        assertThat(first.variant()).isEqualTo(2);
        assertThat(first.compareTo(second)).isLessThan(0);
    }
}
