package com.fitness.auth.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.fitness.auth.entity.User;
import com.fitness.auth.repository.UserRepository;
import com.fitness.auth.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public User registerUser(
            String username,
            String password,
            String role) {

        return registerUser(username, null, password, role);
    }

    public User registerUser(
            String username,
            String email,
            String password,
            String role) {

        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Username or email is required");
        }

        if (userRepository.findByUsername(username).isPresent()) {
            throw new DuplicateUserException(
                    "Username already exists: " + username
            );
        }

        if (email != null && !email.isBlank()
                && userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new DuplicateUserException("Email already exists: " + email);
        }

        String encodedPassword =
                passwordEncoder.encode(password);

        User user = new User(username, email, encodedPassword, role);

        return userRepository.save(user);
    }

    public String login(
            String username,
            String password) {

        if (username == null || username.isBlank()) {
            throw new InvalidCredentialsException("Invalid username or password");
        }

        User user = findByIdentifier(username)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid username or password"));

        if (!passwordEncoder.matches(
                password,
                user.getPassword())) {

            throw new InvalidCredentialsException(
                    "Invalid username or password"
            );
        }

        return jwtService.generateToken(
                user.getUsername(),
                user.getRole()
        );
    }

    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username).orElse(null);
    }

    public User getUserByIdentifier(String identifier) {
        return findByIdentifier(identifier).orElse(null);
    }

    private java.util.Optional<User> findByIdentifier(String identifier) {
        return userRepository.findByUsernameIgnoreCase(identifier)
                .or(() -> userRepository.findByEmailIgnoreCase(identifier));
    }

    public static class DuplicateUserException extends RuntimeException {
        public DuplicateUserException(String message) { super(message); }
    }

    public static class InvalidCredentialsException extends RuntimeException {
        public InvalidCredentialsException(String message) { super(message); }
    }
}
