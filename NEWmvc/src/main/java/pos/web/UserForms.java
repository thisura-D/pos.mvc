package pos.web;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import pos.domain.Role;

/** Form objects for the Users pages. */
public final class UserForms {

    private UserForms() {
    }

    public static class NewUser {
        @NotBlank(message = "Username is required")
        @Pattern(regexp = "^[a-zA-Z0-9._-]{3,50}$", message = "3–50 letters, numbers, dots, dashes or underscores")
        private String username;

        @NotBlank(message = "Full name is required")
        @Size(max = 100)
        private String fullName;

        @NotNull(message = "Pick a role")
        private Role role = Role.CASHIER;

        @Size(min = 8, max = 72, message = "Password must be 8–72 characters")
        private String password = "";

        private String confirmPassword = "";

        @AssertTrue(message = "Passwords don't match")
        public boolean isPasswordConfirmed() {
            return password.equals(confirmPassword);
        }

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public Role getRole() { return role; }
        public void setRole(Role role) { this.role = role; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password == null ? "" : password; }
        public String getConfirmPassword() { return confirmPassword; }
        public void setConfirmPassword(String c) { this.confirmPassword = c == null ? "" : c; }
    }

    public static class EditUser {
        @NotBlank(message = "Full name is required")
        @Size(max = 100)
        private String fullName;

        @NotNull(message = "Pick a role")
        private Role role;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public Role getRole() { return role; }
        public void setRole(Role role) { this.role = role; }
    }

    public static class ChangePassword {
        @Size(min = 8, max = 72, message = "Password must be 8–72 characters")
        private String password = "";

        private String confirmPassword = "";

        @AssertTrue(message = "Passwords don't match")
        public boolean isPasswordConfirmed() {
            return password.equals(confirmPassword);
        }

        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password == null ? "" : password; }
        public String getConfirmPassword() { return confirmPassword; }
        public void setConfirmPassword(String c) { this.confirmPassword = c == null ? "" : c; }
    }
}
