package org.springframework.samples.petclinic.security;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.JdbcUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import javax.sql.DataSource;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.web.session.HttpSessionEventPublisher;

@Configuration
@EnableMethodSecurity
@ConditionalOnProperty(name = "petclinic.security.enable", havingValue = "true")
public class BasicAuthenticationConfig {
    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean
    JdbcUserDetailsManager userDetailsService(DataSource dataSource) {
        JdbcUserDetailsManager users = new JdbcUserDetailsManager(dataSource);
        users.setAuthoritiesByUsernameQuery("select username,role from roles where username=?");
        users.setCreateAuthoritySql("insert into roles (username,role) values (?,?)");
        users.setDeleteUserAuthoritiesSql("delete from roles where username=?");
        return users;
    }

    @Bean
    SessionRegistry sessionRegistry() { return new SessionRegistryImpl(); }

    @Bean
    HttpSessionEventPublisher sessionEventPublisher() { return new HttpSessionEventPublisher(); }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, SessionRegistry sessions) throws Exception {
        HttpSessionCsrfTokenRepository csrf = new HttpSessionCsrfTokenRepository();
        csrf.setHeaderName("X-XSRF-TOKEN");
        http.csrf(config -> config.csrfTokenRepository(csrf).csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/csrf", "/api/auth/login", "/api/auth/setup", "/api/auth/register", "/api/auth/reset").permitAll()
                .requestMatchers("/api/users", "/api/users/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/vets", "/api/vets/**", "/api/pettypes", "/api/pettypes/**", "/api/specialties", "/api/specialties/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/vets", "/api/vets/**", "/api/pettypes", "/api/pettypes/**", "/api/specialties", "/api/specialties/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/vets", "/api/vets/**", "/api/pettypes", "/api/pettypes/**", "/api/specialties", "/api/specialties/**").hasRole("ADMIN")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint((req,res,e) -> res.setStatus(401)).accessDeniedHandler((req,res,e) -> res.setStatus(403)))
            .formLogin(login -> login.loginProcessingUrl("/api/auth/login").successHandler((req,res,auth) -> res.setStatus(204)).failureHandler((req,res,e) -> res.setStatus(401)).permitAll())
            .sessionManagement(session -> session.maximumSessions(-1).sessionRegistry(sessions))
            .logout(logout -> logout.logoutUrl("/api/auth/logout").deleteCookies("JSESSIONID").logoutSuccessHandler((req,res,auth) -> res.setStatus(204)));
        return http.build();
    }
}
