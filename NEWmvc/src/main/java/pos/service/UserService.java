package pos.service;

import java.util.List;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.AppUser;
import pos.domain.Role;
import pos.repository.AppUserRepository;
import pos.security.PosUser;

@Service
@Transactional(readOnly = true)
public class UserService implements UserDetailsService {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserService(AppUserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        return users.findByUsernameIgnoreCase(username)
                .map(PosUser::new)
                .orElseThrow(() -> new UsernameNotFoundException(username));
    }

    public List<AppUser> findAll() {
        return users.findAllByOrderByRoleAscUsernameAsc();
    }

    public AppUser get(Long id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("User " + id + " not found"));
    }

    @Transactional
    public AppUser create(String username, String fullName, Role role, String rawPassword) {
        String name = username.trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(name)) {
            throw new BusinessException("username", "Username " + name + " is already taken");
        }
        return users.save(new AppUser(name, fullName.trim(), passwordEncoder.encode(rawPassword), role));
    }

    @Transactional
    public void update(Long id, String fullName, Role role, String currentUsername) {
        AppUser user = get(id);
        if (user.getRole() == Role.MANAGER && role != Role.MANAGER) {
            if (user.getUsername().equals(currentUsername)) {
                throw new BusinessException("role", "You can't remove your own manager role.");
            }
            requireAnotherActiveManager(user);
        }
        user.setFullName(fullName.trim());
        user.setRole(role);
    }

    @Transactional
    public void changePassword(Long id, String rawPassword) {
        get(id).setPasswordHash(passwordEncoder.encode(rawPassword));
    }

    @Transactional
    public AppUser toggleEnabled(Long id, String currentUsername) {
        AppUser user = get(id);
        if (user.isEnabled()) {
            if (user.getUsername().equals(currentUsername)) {
                throw new BusinessException("You can't disable your own account.");
            }
            if (user.getRole() == Role.MANAGER) {
                requireAnotherActiveManager(user);
            }
        }
        user.setEnabled(!user.isEnabled());
        return user;
    }

    private void requireAnotherActiveManager(AppUser user) {
        if (user.isEnabled() && users.countByRoleAndEnabledTrue(Role.MANAGER) <= 1) {
            throw new BusinessException("There must always be at least one active manager.");
        }
    }
}
