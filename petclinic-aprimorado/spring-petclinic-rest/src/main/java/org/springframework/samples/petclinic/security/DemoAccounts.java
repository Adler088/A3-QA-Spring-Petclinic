package org.springframework.samples.petclinic.security;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.JdbcUserDetailsManager;

@Configuration
@ConditionalOnProperty(name = {"petclinic.security.enable", "petclinic.demo.accounts"}, havingValue = "true")
public class DemoAccounts {
    @Bean
    ApplicationRunner localDemoAccounts(JdbcUserDetailsManager users, PasswordEncoder encoder) {
        return args -> {
            if (!users.userExists("admin")) {
                users.createUser(User.withUsername("admin").password(encoder.encode("admin123"))
                        .roles("ADMIN", "OWNER_ADMIN", "VET_ADMIN").build());
            }
            if (!users.userExists("funcionario")) {
                users.createUser(User.withUsername("funcionario").password(encoder.encode("func123"))
                        .roles("OWNER_ADMIN", "VET_ADMIN").build());
            }
        };
    }
}
