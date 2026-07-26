package com.enterprise.notification;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:notification_schema;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.mail.host=localhost",
        "notification.delivery.poll-delay-ms=60000"
})
class NotificationSchemaMigrationTest {
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void flywayCreatesNotificationJobsTable() {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME='NOTIFICATION_JOBS'",
                Integer.class);

        assertThat(count).isEqualTo(1);
    }
}
