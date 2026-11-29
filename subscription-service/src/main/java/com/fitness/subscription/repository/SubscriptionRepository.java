package com.fitness.subscription.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.subscription.entity.Subscription;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

}