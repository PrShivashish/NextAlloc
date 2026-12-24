package in.nextalloc.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import in.nextalloc.security.JwtAuthFilter;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;

/**
 * Stateless JWT security with role-based route protection.
 * Route rules are a first layer only; every service performs object-level
 * authorization (candidate self-scope, provider ownership, admin checks).
 */
@Configuration
public class SecurityConfig {

    @org.springframework.beans.factory.annotation.Value("${nextalloc.public-demo:false}")
    private boolean publicDemo;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   JwtAuthFilter jwtAuthFilter,
                                                   SecurityHeadersFilter headersFilter,
                                                   LoginRateLimitFilter rateLimitFilter,
                                                   AppProperties props) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource(props)))
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> {
                    if (publicDemo) {
                        String signingKey = props.getJwt().getSecret();
                        if (signingKey == null || signingKey.length() < 40 || signingKey.contains("demo-signing")) {
                            throw new IllegalStateException("Configure a unique NEXTALLOC_JWT_SECRET for public demo mode.");
                        }
                        auth.requestMatchers("/api/admin/**", "/v3/api-docs/**", "/swagger-ui/**", "/actuator/metrics/**", "/actuator/info").denyAll()
                            .requestMatchers(HttpMethod.POST, "/api/candidates/me/resume", "/api/candidates/me/evidence/noc").denyAll();
                    }
                    auth
                .requestMatchers("/api/auth/**", "/api/health").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/providers/**").hasRole("PROVIDER")
                .requestMatchers("/api/candidates/**").hasRole("CANDIDATE")
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll();
                })
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, e) -> writeError(res, 401,
                        "Not signed in", "Please sign in to continue."))
                .accessDeniedHandler((req, res, e) -> writeError(res, 403,
                        "Access denied", "You do not have permission to view this page.")))
            .addFilterBefore(rateLimitFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(headersFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    private CorsConfigurationSource corsConfigurationSource(AppProperties props) {
        CorsConfiguration cfg = new CorsConfiguration();
        List<String> origins = Arrays.stream(props.getWeb().getDevOrigins().split(","))
                .map(String::trim).filter(s -> !s.isBlank()).toList();
        cfg.setAllowedOriginPatterns(origins);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Request-Id"));
        cfg.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }

    private void writeError(HttpServletResponse res, int status, String error, String message) {
        try {
            res.setStatus(status);
            res.setContentType("application/json");
            new ObjectMapper().writeValue(res.getWriter(),
                    new ErrorPayload(status, error, message, "unauthenticated"));
        } catch (Exception ignored) {
        }
    }

    record ErrorPayload(int status, String error, String message, String requestId) { }
}
