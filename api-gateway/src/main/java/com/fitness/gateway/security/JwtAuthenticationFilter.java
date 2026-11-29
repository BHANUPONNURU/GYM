package com.fitness.gateway.security;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;

import reactor.core.publisher.Mono;

@Component
public class JwtAuthenticationFilter implements GlobalFilter {

    private final JwtUtil jwtUtil;

    public JwtAuthenticationFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public Mono<Void> filter(
            ServerWebExchange exchange,
            GatewayFilterChain chain) {

        String path = exchange
                .getRequest()
                .getURI()
                .getPath();

        /*
         * Authentication endpoints are public.
         */
        if (path.startsWith("/api/auth/")) {
            return chain.filter(exchange);
        }

        /*
         * Get Authorization header.
         */
        String authorizationHeader = exchange
                .getRequest()
                .getHeaders()
                .getFirst(HttpHeaders.AUTHORIZATION);

        /*
         * Check whether Bearer token exists.
         */
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            return unauthorized(exchange);
        }

        /*
         * Extract JWT token.
         */
        String token = authorizationHeader.substring(7);

        /*
         * Validate JWT.
         */
        if (!jwtUtil.isTokenValid(token)) {

            return unauthorized(exchange);
        }

        String role;
        try {
            role = jwtUtil.extractRole(token);
        } catch (Exception exception) {
            return unauthorized(exchange);
        }
        if (requiresManagerRole(path, exchange.getRequest().getMethod())
                && !("ADMIN".equals(role) || "MANAGER".equals(role))) {
            return forbidden(exchange);
        }

        /*
         * JWT is valid.
         * Continue to the requested microservice.
         */
        return chain.filter(exchange);
    }

    private Mono<Void> unauthorized(
            ServerWebExchange exchange) {

        exchange.getResponse()
                .setStatusCode(HttpStatus.UNAUTHORIZED);

        return exchange.getResponse()
                .setComplete();
    }

    private boolean requiresManagerRole(String path, HttpMethod method) {
        if (path.startsWith("/api/subscriptions/")) {
            return true;
        }
        return path.startsWith("/api/members")
                && method != null
                && method != HttpMethod.GET;
    }

    private Mono<Void> forbidden(ServerWebExchange exchange) {
        exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
        return exchange.getResponse().setComplete();
    }
}
