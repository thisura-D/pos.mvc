package pos.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    /**
     * Who can do what. Anything not listed needs a login (either role).
     * Cashiers: sales, orders, viewing items, adding/editing customers.
     * Managers: everything, plus item changes, deletes and user management.
     */
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/login", "/css/**", "/js/**", "/webjars/**", "/error", "/favicon.ico").permitAll()
                .requestMatchers("/users/**").hasRole("MANAGER")
                .requestMatchers("/items/new", "/items/*/edit").hasRole("MANAGER")
                .requestMatchers(HttpMethod.POST, "/items", "/items/**").hasRole("MANAGER")
                .requestMatchers(HttpMethod.POST, "/customers/*/delete").hasRole("MANAGER")
                .anyRequest().authenticated())
            .formLogin(form -> form
                .loginPage("/login")
                .defaultSuccessUrl("/", false)
                .permitAll())
            .logout(logout -> logout
                .logoutSuccessUrl("/login?logout")
                .permitAll())
            .exceptionHandling(ex -> ex.accessDeniedPage("/access-denied"));
        return http.build();
    }

    /** BCrypt by default; the {bcrypt} prefix in stored hashes lets us change algorithm later. */
    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
