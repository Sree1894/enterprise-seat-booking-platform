package com.enterprise.notification.channel;

import com.enterprise.notification.domain.ChannelType;
import com.enterprise.notification.domain.RenderedNotification;

public interface NotificationChannel {
    ChannelType type();
    void send(RenderedNotification notification);
}
