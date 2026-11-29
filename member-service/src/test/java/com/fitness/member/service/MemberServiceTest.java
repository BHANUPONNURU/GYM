package com.fitness.member.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Optional;

import com.fitness.member.entity.Member;
import com.fitness.member.repository.MemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MemberServiceTest {

    @Mock
    private MemberRepository repository;

    private MemberService service;

    @BeforeEach
    void setUp() {
        service = new MemberService(repository);
    }

    @Test
    void createsMemberAfterNormalizingFields() {
        Member input = new Member("  Asha Rao ", " 9876543210 ", " ASHA@EXAMPLE.COM ");
        when(repository.existsByEmailIgnoreCase("ASHA@EXAMPLE.COM")).thenReturn(false);
        when(repository.save(any(Member.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Member result = service.createMember(input);

        assertThat(result.getName()).isEqualTo("Asha Rao");
        assertThat(result.getEmail()).isEqualTo("asha@example.com");
        assertThat(result.getContact()).isEqualTo("9876543210");
    }

    @Test
    void rejectsDuplicateEmail() {
        Member input = new Member("Asha Rao", "9876543210", "asha@example.com");
        when(repository.existsByEmailIgnoreCase("asha@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.createMember(input))
                .isInstanceOf(MemberService.DuplicateMemberException.class);
    }

    @Test
    void reportsMissingMember() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getMemberById(99L))
                .isInstanceOf(MemberService.MemberNotFoundException.class);
    }
}
