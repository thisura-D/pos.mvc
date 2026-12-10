package pos.security;

import java.security.SecureRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import pos.domain.Role;
import pos.repository.AppUserRepository;
import pos.service.UserService;

/**
 * Creates the first manager and cashier when there are no users yet.
 * Passwords come from MANAGER_PASSWORD / CASHIER_PASSWORD; if those aren't set,
 * random ones are generated and printed once in the log.
 */
@Component
public class UserBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UserBootstrap.class);
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

    private final AppUserRepository users;
    private final UserService userService;
    private final String managerUsername;
    private final String managerPassword;
    private final String cashierUsername;
    private final String cashierPassword;

    public UserBootstrap(AppUserRepository users, UserService userService,
                         @Value("${app.bootstrap.manager-username:manager}") String managerUsername,
                         @Value("${app.bootstrap.manager-password:}") String managerPassword,
                         @Value("${app.bootstrap.cashier-username:cashier}") String cashierUsername,
                         @Value("${app.bootstrap.cashier-password:}") String cashierPassword) {
        this.users = users;
        this.userService = userService;
        this.managerUsername = managerUsername;
        this.managerPassword = managerPassword;
        this.cashierUsername = cashierUsername;
        this.cashierPassword = cashierPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        create(managerUsername, "Store Manager", Role.MANAGER, managerPassword, "MANAGER_PASSWORD");
        create(cashierUsername, "Cashier", Role.CASHIER, cashierPassword, "CASHIER_PASSWORD");
    }

    private void create(String username, String fullName, Role role, String password, String envName) {
        boolean generated = password == null || password.isBlank();
        String actual = generated ? randomPassword() : password;
        userService.create(username, fullName, role, actual);
        if (generated) {
            log.warn("""

                    ==========================================================
                     Created {} login  ->  username: {}   password: {}
                     Set {} to choose it yourself. Change it after first login.
                    ==========================================================""",
                    role.getLabel(), username, actual, envName);
        } else {
            log.info("Created {} login '{}' with the password from {}", role.getLabel(), username, envName);
        }
    }

    private static String randomPassword() {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
