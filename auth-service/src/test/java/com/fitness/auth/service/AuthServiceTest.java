package com.fitness.auth.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.Optional;

import com.fitness.auth.entity.User;
import com.fitness.auth.repository.UserRepository;
import com.fitness.auth.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository repository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(repository, passwordEncoder, jwtService);
    }

    @Test
    void rejectsDuplicateUsernames() {
        when(repository.findByUsername("asha")).thenReturn(Optional.of(new User()));

        assertThatThrownBy(() -> service.registerUser("asha", "password123", "USER"))
                .isInstanceOf(AuthService.DuplicateUserException.class);
    }

    @Test
    void rejectsInvalidPassword() {
        User user = new User("asha", "encoded", "USER");
        when(repository.findByUsernameIgnoreCase("asha")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "encoded")).thenReturn(false);

        assertThatThrownBy(() -> service.login("asha", "wrong"))
                .isInstanceOf(AuthService.InvalidCredentialsException.class);
    }

    @Test
    void logsInUsingEmailAddress() {
        User user = new User("asha", "asha@example.com", "encoded", "USER");
        when(repository.findByUsernameIgnoreCase("asha@example.com")).thenReturn(Optional.empty());
        when(repository.findByEmailIgnoreCase("asha@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded")).thenReturn(true);
        when(jwtService.generateToken("asha", "USER")).thenReturn("jwt-token");

        assertThat(service.login("asha@example.com", "password123")).isEqualTo("jwt-token");
    }
}
