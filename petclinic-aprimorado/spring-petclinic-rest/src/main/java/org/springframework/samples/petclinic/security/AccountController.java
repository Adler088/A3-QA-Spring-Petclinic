package org.springframework.samples.petclinic.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.JdbcUserDetailsManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@ConditionalOnProperty(name = "petclinic.security.enable", havingValue = "true")
public class AccountController {
    private final JdbcTemplate db;
    private final JdbcUserDetailsManager users;
    private final PasswordEncoder encoder;
    private final TransactionTemplate tx;
    private final SessionRegistry sessions;
    private final SecureRandom random = new SecureRandom();

    public AccountController(JdbcTemplate db, JdbcUserDetailsManager users, PasswordEncoder encoder,
            PlatformTransactionManager transactionManager, SessionRegistry sessions) {
        this.db = db;
        this.users = users;
        this.encoder = encoder;
        this.tx = new TransactionTemplate(transactionManager);
        this.sessions = sessions;
    }

    public record PasswordChange(String currentPassword, String password) {}

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@RequestBody PasswordChange input, org.springframework.security.core.Authentication auth) {
        validatePassword(input.password());
        UserDetails user = users.loadUserByUsername(auth.getName());
        if (input.currentPassword() == null || !encoder.matches(input.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Incorrect current password");
        }
        db.update("update users set password=? where username=?", encoder.encode(input.password()), auth.getName());
        for (Object principal : sessions.getAllPrincipals()) {
            if (principal instanceof UserDetails details && auth.getName().equals(details.getUsername())) {
                sessions.getAllSessions(principal, false).forEach(session -> session.expireNow());
            }
        }
    }

    public record Registration(String username, String password) {}
    public record Reset(String username, String recoveryCode, String password) {}
    public record Recovery(String recoveryCode, boolean admin) {}

    @GetMapping("/setup")
    public Map<String, Boolean> setup() {
        return Map.of("firstAccount", !hasAdmin());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public synchronized Recovery register(@RequestBody Registration input) {
        String username = username(input.username());
        validatePassword(input.password());
        try {
            return tx.execute(status -> {
                if (users.userExists(username)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists");
                boolean admin = !hasAdmin();
                String[] roles = admin ? new String[]{"ADMIN", "OWNER_ADMIN", "VET_ADMIN"} : new String[]{"OWNER_ADMIN", "VET_ADMIN"};
                users.createUser(User.withUsername(username).password(encoder.encode(input.password())).roles(roles).build());
                String code = newCode();
                db.update("insert into account_recovery (username, code_hash) values (?, ?)", username, hash(code));
                return new Recovery(code, admin);
            });
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists");
        }
    }

    @PostMapping("/reset")
    public synchronized Recovery reset(@RequestBody Reset input) {
        String username = username(input.username());
        validatePassword(input.password());
        if (input.recoveryCode() == null || !input.recoveryCode().matches("[A-Za-z0-9_-]{43}")) throw invalidRecovery();
        Recovery result = tx.execute(status -> {
            String code = newCode();
            int changed = db.update("update account_recovery set code_hash=? where username=? and code_hash=?", hash(code), username, hash(input.recoveryCode()));
            if (changed != 1) throw invalidRecovery();
            if (db.update("update users set password=? where username=? and enabled=true", encoder.encode(input.password()), username) != 1) throw invalidRecovery();
            return new Recovery(code, false);
        });
        for (Object principal : sessions.getAllPrincipals()) {
            if (principal instanceof UserDetails details && username.equals(details.getUsername())) {
                sessions.getAllSessions(principal, false).forEach(session -> session.expireNow());
            }
        }
        return result;
    }

    private boolean hasAdmin() {
        Integer count = db.queryForObject("select count(*) from roles where role='ROLE_ADMIN'", Integer.class);
        return count != null && count > 0;
    }

    private String username(String value) {
        if (value == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid username");
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        if (!normalized.matches("[a-z0-9_.-]{3,20}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid username");
        return normalized;
    }

    private void validatePassword(String password) {
        if (password == null || password.isBlank() || password.length() < 6 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid password length");
        }
    }

    private String newCode() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hash(String code) {
        try {
            return java.util.HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private ResponseStatusException invalidRecovery() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid recovery information");
    }
}
