package com.fitness.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.member.entity.Member;

public interface MemberRepository extends JpaRepository<Member, Long> {

    boolean existsByEmailIgnoreCase(String email);

}
