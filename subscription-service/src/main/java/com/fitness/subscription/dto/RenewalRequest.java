package com.fitness.subscription.dto;

public class RenewalRequest {

    private String planType;

    public RenewalRequest() {
    }

    public String getPlanType() {
        return planType;
    }

    public void setPlanType(String planType) {
        this.planType = planType;
    }
}
