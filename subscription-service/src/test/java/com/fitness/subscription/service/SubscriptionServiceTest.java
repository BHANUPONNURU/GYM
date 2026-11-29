package com.fitness.subscription.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;

import com.fitness.subscription.client.AttendanceClient;
import com.fitness.subscription.entity.Subscription;
import com.fitness.subscription.repository.SubscriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SubscriptionServiceTest {

    @Mock
    private SubscriptionRepository repository;
    @Mock
    private AttendanceClient attendanceClient;

    private SubscriptionService service;

    @BeforeEach
    void setUp() {
        service = new SubscriptionService(repository, attendanceClient);
    }

    @Test
    void renewsExistingSubscriptionWithSelectedPlan() {
        LocalDate expiry = LocalDate.now().plusDays(2);
        Subscription subscription = new Subscription(1L, "MONTHLY", LocalDate.now(), expiry);
        when(repository.findById(10L)).thenReturn(Optional.of(subscription));
        when(repository.save(any(Subscription.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Subscription result = service.renewSubscription(10L, "QUARTERLY");

        assertThat(result.getPlanType()).isEqualTo("QUARTERLY");
        assertThat(result.getExpiryDate()).isEqualTo(expiry.plusMonths(3));
        assertThat(result.getStartDate()).isEqualTo(expiry);
    }

    @Test
    void rejectsUnsupportedRenewalPlan() {
        Subscription subscription = new Subscription(1L, "MONTHLY", LocalDate.now(), LocalDate.now().plusMonths(1));
        when(repository.findById(10L)).thenReturn(Optional.of(subscription));

        assertThatThrownBy(() -> service.renewSubscription(10L, "INVALID"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unsupported membership plan");
    }

    @Test
    void rejectsSubscriptionWithInvertedDates() {
        Subscription subscription = new Subscription(1L, "MONTHLY", LocalDate.now(), LocalDate.now().minusDays(1));

        assertThatThrownBy(() -> service.createSubscription(subscription))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
