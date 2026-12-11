package pos.web;

import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import pos.domain.AppUser;
import pos.domain.Role;
import pos.service.BusinessException;
import pos.service.UserService;
import pos.web.UserForms.ChangePassword;
import pos.web.UserForms.EditUser;
import pos.web.UserForms.NewUser;

/** Managers only (see SecurityConfig). */
@Controller
@RequestMapping("/users")
public class UserController {

    private final UserService users;

    public UserController(UserService users) {
        this.users = users;
    }

    @ModelAttribute("roles")
    Role[] roles() {
        return Role.values();
    }

    @GetMapping
    public String list(Model model) {
        model.addAttribute("users", users.findAll());
        return "users/list";
    }

    @GetMapping("/new")
    public String newForm(Model model) {
        model.addAttribute("form", new NewUser());
        return "users/new";
    }

    @PostMapping
    public String create(@Valid @ModelAttribute("form") NewUser form, BindingResult result, RedirectAttributes flash) {
        if (result.hasErrors()) {
            return "users/new";
        }
        try {
            AppUser user = users.create(form.getUsername(), form.getFullName(), form.getRole(), form.getPassword());
            flash.addFlashAttribute("success", "Login created for " + user.getFullName() + " (" + user.getUsername() + ").");
            return "redirect:/users";
        } catch (BusinessException ex) {
            result.rejectValue(ex.getField(), "taken", ex.getMessage());
            return "users/new";
        }
    }

    @GetMapping("/{id}/edit")
    public String editForm(@PathVariable Long id, Model model) {
        AppUser user = users.get(id);
        EditUser form = new EditUser();
        form.setFullName(user.getFullName());
        form.setRole(user.getRole());
        model.addAttribute("user", user);
        model.addAttribute("form", form);
        return "users/edit";
    }

    @PostMapping("/{id}")
    public String update(@PathVariable Long id, @Valid @ModelAttribute("form") EditUser form, BindingResult result,
                         Principal principal, Model model, RedirectAttributes flash) {
        AppUser user = users.get(id);
        model.addAttribute("user", user);
        if (result.hasErrors()) {
            return "users/edit";
        }
        try {
            users.update(id, form.getFullName(), form.getRole(), principal.getName());
        } catch (BusinessException ex) {
            if (ex.getField() != null) {
                result.rejectValue(ex.getField(), "rule", ex.getMessage());
            } else {
                result.reject("rule", ex.getMessage());
            }
            return "users/edit";
        }
        flash.addFlashAttribute("success", "User updated.");
        return "redirect:/users";
    }

    @GetMapping("/{id}/password")
    public String passwordForm(@PathVariable Long id, Model model) {
        model.addAttribute("user", users.get(id));
        model.addAttribute("form", new ChangePassword());
        return "users/password";
    }

    @PostMapping("/{id}/password")
    public String changePassword(@PathVariable Long id, @Valid @ModelAttribute("form") ChangePassword form,
                                 BindingResult result, Model model, RedirectAttributes flash) {
        AppUser user = users.get(id);
        if (result.hasErrors()) {
            model.addAttribute("user", user);
            return "users/password";
        }
        users.changePassword(id, form.getPassword());
        flash.addFlashAttribute("success", "Password changed for " + user.getUsername() + ".");
        return "redirect:/users";
    }

    @PostMapping("/{id}/toggle")
    public String toggle(@PathVariable Long id, Principal principal, RedirectAttributes flash) {
        try {
            AppUser user = users.toggleEnabled(id, principal.getName());
            flash.addFlashAttribute("success", user.getUsername() + (user.isEnabled() ? " can log in again." : " is disabled."));
        } catch (BusinessException ex) {
            flash.addFlashAttribute("error", ex.getMessage());
        }
        return "redirect:/users";
    }
}
