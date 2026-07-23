package com.enterprise.seatadmin.common;
import org.junit.jupiter.api.Test;import static org.assertj.core.api.Assertions.assertThat;
class ApiResponseTest {@Test void successEnvelopeHasStableShape(){var r=ApiResponse.success("value","request-1");assertThat(r.success()).isTrue();assertThat(r.data()).isEqualTo("value");assertThat(r.error()).isNull();assertThat(r.meta().requestId()).isEqualTo("request-1");}}
