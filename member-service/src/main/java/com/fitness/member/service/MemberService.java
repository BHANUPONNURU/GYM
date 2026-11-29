package com.fitness.member.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.fitness.member.entity.Member;
import com.fitness.member.repository.MemberRepository;

@Service
public class MemberService {

    private final MemberRepository memberRepository;

    public MemberService(MemberRepository memberRepository) {
        this.memberRepository = memberRepository;
    }

    public Member createMember(Member member) {
        if (memberRepository.existsByEmailIgnoreCase(member.getEmail().trim())) {
            throw new DuplicateMemberException("A member with this email already exists");
        }
        member.setName(member.getName().trim());
        member.setEmail(member.getEmail().trim().toLowerCase());
        member.setContact(member.getContact().trim());
        return memberRepository.save(member);
    }

    public List<Member> getAllMembers() {
        return memberRepository.findAll();
    }

    public Member getMemberById(Long id) {
        return memberRepository.findById(id)
                .orElseThrow(() ->
                        new MemberNotFoundException(
                                "Member not found with ID: " + id
                        ));
    }

    public Member updateMember(Long id, Member updatedMember) {

        Member existingMember = getMemberById(id);

        if (!existingMember.getEmail().equalsIgnoreCase(updatedMember.getEmail())
                && memberRepository.existsByEmailIgnoreCase(updatedMember.getEmail().trim())) {
            throw new DuplicateMemberException("A member with this email already exists");
        }

        existingMember.setName(updatedMember.getName().trim());
        existingMember.setContact(updatedMember.getContact().trim());
        existingMember.setEmail(updatedMember.getEmail().trim().toLowerCase());

        return memberRepository.save(existingMember);
    }

    public void deleteMember(Long id) {

        Member existingMember = getMemberById(id);

        memberRepository.delete(existingMember);
    }

    public static class MemberNotFoundException extends RuntimeException {

        public MemberNotFoundException(String message) {
            super(message);
        }
    }

    public static class DuplicateMemberException extends RuntimeException {

        public DuplicateMemberException(String message) {
            super(message);
        }
    }
}
