package com.enterprise.notification.channel;

import com.enterprise.notification.domain.ChannelType;
import com.enterprise.notification.domain.RenderedNotification;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

@Component
public class EmailNotificationChannel implements NotificationChannel {
    private final JavaMailSender mailSender;
    private final String from;

    public EmailNotificationChannel(JavaMailSender mailSender,
                                    @Value("${notification.email.from}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    @Override
    public ChannelType type() {
        return ChannelType.EMAIL;
    }

    @Override
    public void send(RenderedNotification notification) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(from);
            helper.setTo(notification.recipient());
            helper.setSubject(notification.subject());
            helper.setText(notification.textBody(), notification.htmlBody());
            mailSender.send(message);
        } catch (MessagingException ex) {
            throw new IllegalStateException("Could not construct email", ex);
        }
    }
}
