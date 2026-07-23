package com.enterprise.seatadmin.common;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PageRequestFactoryTest {
    private static final Set<String> ALLOWED = Set.of("name", "status");

    @Test
    void treatsSwaggerEmptyArrayAsDefaultSort() {
        var pageable = PageRequestFactory.create(0, 100, "[\"\"]", "name", ALLOWED);
        Sort.Order order = pageable.getSort().getOrderFor("name");
        assertThat(order).isNotNull();
        assertThat(order.getDirection()).isEqualTo(Sort.Direction.ASC);
    }

    @Test
    void treatsSwaggerNullValuesAsDefaultSort() {
        for (String value : new String[]{null, "null", "[null]", "[\"null\"]"}) {
            var pageable = PageRequestFactory.create(0, 50, value, "name", ALLOWED);
            assertThat(pageable.getSort().getOrderFor("name")).isNotNull();
        }
    }

    @Test
    void acceptsDescendingWhitelistedSort() {
        var pageable = PageRequestFactory.create(2, 25, "status,desc", "name", ALLOWED);
        assertThat(pageable.getPageNumber()).isEqualTo(2);
        assertThat(pageable.getSort().getOrderFor("status").getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void rejectsUnknownSortField() {
        assertThatThrownBy(() -> PageRequestFactory.create(0, 25, "password,asc", "name", ALLOWED))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unsupported sort property");
    }
}
