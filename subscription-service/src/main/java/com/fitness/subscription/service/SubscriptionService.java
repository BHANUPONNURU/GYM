package com.fitness.subscription.service;

import java.time.LocalDate;
import java.util.Map;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.fitness.subscription.client.AttendanceClient;
import com.fitness.subscription.entity.Subscription;
import com.fitness.subscription.repository.SubscriptionRepository;

@Service
public class SubscriptionService {

    private static final Map<String, Integer> PLAN_MONTHS = Map.of(
            "MONTHLY", 1,
            "QUARTERLY", 3,
            "HALF_YEARLY", 6,
            "YEARLY", 12,
            "BASIC_MONTHLY", 1,
            "STANDARD_MONTHLY", 1,
            "PREMIUM_MONTHLY", 1,
            "GOLD_YEARLY", 12
    );

    private final SubscriptionRepository subscriptionRepository;
    private final AttendanceClient attendanceClient;

    public SubscriptionService(
            SubscriptionRepository subscriptionRepository,
            AttendanceClient attendanceClient) {

        this.subscriptionRepository = subscriptionRepository;
        this.attendanceClient = attendanceClient;
    }

    public Subscription createSubscription(Subscription subscription) {
        validateDates(subscription.getStartDate(), subscription.getExpiryDate());
        return subscriptionRepository.save(subscription);
    }

    public List<Subscription> getAllSubscriptions() {
        return subscriptionRepository.findAll();
    }

    public Subscription getSubscriptionById(Long id) {
        return subscriptionRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Subscription not found with ID: " + id));
    }

    public Subscription updateSubscription(
            Long id,
            Subscription updatedSubscription) {

        Subscription existingSubscription = getSubscriptionById(id);

        validateDates(updatedSubscription.getStartDate(), updatedSubscription.getExpiryDate());

        existingSubscription.setMemberId(
                updatedSubscription.getMemberId());

        existingSubscription.setPlanType(
                updatedSubscription.getPlanType());

        existingSubscription.setStartDate(
                updatedSubscription.getStartDate());

        existingSubscription.setExpiryDate(
                updatedSubscription.getExpiryDate());

        return subscriptionRepository.save(existingSubscription);
    }

    public void deleteSubscription(Long id) {

        Subscription existingSubscription =
                getSubscriptionById(id);

        subscriptionRepository.delete(existingSubscription);
    }

    public Object getAttendanceForSubscription(Long attendanceId) {

        return attendanceClient.getAttendanceById(attendanceId);
    }

    public List<Subscription> getExpiringSoon() {
        LocalDate cutoff = LocalDate.now().plusDays(30);
        return subscriptionRepository.findAll().stream()
                .filter(s -> s.getExpiryDate() != null
                        && !s.getExpiryDate().isBefore(LocalDate.now())
                        && !s.getExpiryDate().isAfter(cutoff))
                .sorted(Comparator.comparing((Subscription subscription) -> subscription.getExpiryDate()))
                .toList();
    }

    public List<Subscription> getSubscriptionsByMember(Long memberId) {
        return subscriptionRepository.findAll().stream()
                .filter(s -> memberId.equals(s.getMemberId()))
                .toList();
    }

    public Subscription renewSubscription(Long id) {
        return renewSubscription(id, null);
    }

    public Subscription renewSubscription(Long id, String requestedPlanType) {
        Subscription sub = getSubscriptionById(id);
        String planType = requestedPlanType == null || requestedPlanType.isBlank()
                ? sub.getPlanType()
                : requestedPlanType.trim().toUpperCase();
        Integer durationMonths = PLAN_MONTHS.get(planType);
        if (durationMonths == null) {
            throw new IllegalArgumentException("Unsupported membership plan: " + planType);
        }
        LocalDate baseDate = (sub.getExpiryDate() != null && sub.getExpiryDate().isAfter(LocalDate.now()))
                ? sub.getExpiryDate()
                : LocalDate.now();
        sub.setPlanType(planType);
        sub.setStartDate(baseDate);
        sub.setExpiryDate(baseDate.plusMonths(durationMonths));
        return subscriptionRepository.save(sub);
    }

    private void validateDates(LocalDate startDate, LocalDate expiryDate) {
        if (startDate == null || expiryDate == null || expiryDate.isBefore(startDate)) {
            throw new IllegalArgumentException("Expiry date must be on or after the start date");
        }
    }

    public Subscription cancelSubscription(Long id) {
        Subscription sub = getSubscriptionById(id);
        sub.setExpiryDate(LocalDate.now().minusDays(1));
        return subscriptionRepository.save(sub);
    }
}
