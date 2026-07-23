package com.enterprise.notification.domain;

public record RenderedNotification(String recipient, String subject, String textBody, String htmlBody) {
}
