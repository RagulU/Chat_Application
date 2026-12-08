package com.novahomo.chat.config;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:5174}")
    private List<String> allowedOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Frontend SPA & QR landing routes
                .requestMatchers(
                        "/",
                        "/index.html",
                        "/employee-registration",
                        "/employee-registration.html",
                        "/mobile-registration",
                        "/mobile-registration.html",
                        "/employee-login",
                        "/employee-login.html",
                        "/mobile-authentication",
                        "/mobile-authentication.html",
                        "/assets/**",
                        "/company-logo.jpg",
                        "/favicon.svg",
                        "/icons.svg",
                        "/error"
                ).permitAll()

                // Public authentication & QR onboarding/login endpoints
                .requestMatchers(
                        "/api/auth/login",
                        "/api/auth/generate-login-qr",
                        "/api/auth/login-challenge/**",
                        "/api/auth/unauthorized-device-request/**",
                        "/api/auth/verify-device",
                        "/api/auth/password-login",
                        "/api/auth/security-question-login",
                        "/api/auth/refresh-token"
                ).permitAll()
                .requestMatchers("/api/registration/**").permitAll()
                .requestMatchers("/api/system/**").permitAll()
                
                // Static uploaded files access
                .requestMatchers(HttpMethod.GET, "/api/files/**").permitAll()
                
                // WebSocket endpoints for real-time chat & HT Meet signaling
                .requestMatchers("/ws/**", "/ws-meet/**").permitAll()

                // Admin & Team Leader (TL): QR Onboarding, Device Login & Reset Governance
                .requestMatchers("/api/qr-admin/**").hasAnyRole("ADMIN", "TL")

                // Admin & Team Leader (TL): User creation, deletion, role promotion, status change
                .requestMatchers(HttpMethod.POST, "/api/users").hasAnyRole("ADMIN", "TL")
                .requestMatchers(HttpMethod.DELETE, "/api/users/**").hasAnyRole("ADMIN", "TL")
                .requestMatchers(HttpMethod.PATCH, "/api/users/*/role").hasAnyRole("ADMIN", "TL")
                .requestMatchers(HttpMethod.PATCH, "/api/users/*/status").hasAnyRole("ADMIN", "TL")

                // Admin & Team Leader (TL): Group creation & deletion
                .requestMatchers(HttpMethod.POST, "/api/groups").hasAnyRole("ADMIN", "TL")
                .requestMatchers(HttpMethod.DELETE, "/api/groups/**").hasAnyRole("ADMIN", "TL")

                // Admin & Team Leader (TL): Access Requests governance & Audit Logs
                .requestMatchers(HttpMethod.GET, "/api/requests").hasAnyRole("ADMIN", "TL")
                .requestMatchers(HttpMethod.PATCH, "/api/requests/**").hasAnyRole("ADMIN", "TL")
                .requestMatchers("/api/audit/**").hasAnyRole("ADMIN", "TL")

                // All other requests require authentication
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("*"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-Requested-With", "Accept", "Origin", "X-Client-Base-Url"));
        configuration.setExposedHeaders(List.of("Retry-After"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
