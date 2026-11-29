package com.fitness.attendance.dto;

public class MemberResponse {

    private Long memberId;
    private String name;
    private String contact;
    private String email;

    public MemberResponse() {
    }

    public MemberResponse(Long memberId, String name, String contact, String email) {
        this.memberId = memberId;
        this.name = name;
        this.contact = contact;
        this.email = email;
    }

    public Long getMemberId() {
        return memberId;
    }

    public void setMemberId(Long memberId) {
        this.memberId = memberId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getContact() {
        return contact;
    }

    public void setContact(String contact) {
        this.contact = contact;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}