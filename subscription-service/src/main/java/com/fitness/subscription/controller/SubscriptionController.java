package com.fitness.subscription.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;

import com.fitness.subscription.entity.Subscription;
import com.fitness.subscription.dto.RenewalRequest;
import com.fitness.subscription.service.SubscriptionService;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @PostMapping
    public ResponseEntity<Subscription> createSubscription(
            @Valid @RequestBody Subscription subscription) {

        return new ResponseEntity<>(
                subscriptionService.createSubscription(subscription),
                HttpStatus.CREATED
        );
    }

    @GetMapping
    public ResponseEntity<List<Subscription>> getAllSubscriptions() {

        return ResponseEntity.ok(
                subscriptionService.getAllSubscriptions()
        );
    }

    @GetMapping("/expiring-soon")
    public ResponseEntity<List<Subscription>> getExpiringSoon() {

        return ResponseEntity.ok(
                subscriptionService.getExpiringSoon()
        );
    }

    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Subscription>> getSubscriptionsByMember(
            @PathVariable Long memberId) {

        return ResponseEntity.ok(
                subscriptionService.getSubscriptionsByMember(memberId)
        );
    }

    @PostMapping("/{id}/renew")
    public ResponseEntity<Subscription> renewSubscription(
            @PathVariable Long id,
            @RequestBody(required = false) RenewalRequest request) {

        return ResponseEntity.ok(
                subscriptionService.renewSubscription(
                        id,
                        request == null ? null : request.getPlanType())
        );
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Subscription> cancelSubscription(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                subscriptionService.cancelSubscription(id)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Subscription> getSubscriptionById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                subscriptionService.getSubscriptionById(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Subscription> updateSubscription(
            @PathVariable Long id,
            @Valid @RequestBody Subscription subscription) {

        return ResponseEntity.ok(
                subscriptionService.updateSubscription(id, subscription)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubscription(
            @PathVariable Long id) {

        subscriptionService.deleteSubscription(id);

        return ResponseEntity.ok(
                "Subscription deleted successfully"
        );
    }

    /*
     * Inter-service communication:
     * Subscription Service → Attendance Service
     */
    @GetMapping("/attendance-record/{attendanceId}")
    public ResponseEntity<?> getAttendanceForSubscription(
            @PathVariable Long attendanceId) {

        return ResponseEntity.ok(
                subscriptionService
                        .getAttendanceForSubscription(attendanceId)
        );
    }

}
