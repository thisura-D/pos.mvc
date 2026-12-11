package pos.security;

import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import pos.domain.AppUser;

/** The logged-in user, with the display name and role label for the UI. */
public class PosUser extends User {

    private final String fullName;
    private final String roleLabel;

    public PosUser(AppUser user) {
        super(user.getUsername(), user.getPasswordHash(), user.isEnabled(), true, true, true,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        this.fullName = user.getFullName();
        this.roleLabel = user.getRole().getLabel();
    }

    public String getFullName() {
        return fullName;
    }

    public String getRoleLabel() {
        return roleLabel;
    }
}
