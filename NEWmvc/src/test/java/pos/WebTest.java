package pos;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.test.context.support.WithUserDetails;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import pos.repository.AppUserRepository;
import pos.repository.CustomerRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class WebTest {

    @Autowired MockMvc mvc;
    @Autowired CustomerRepository customers;
    @Autowired AppUserRepository users;
    @Autowired org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Nested
    class NotLoggedIn {

        @ParameterizedTest
        @ValueSource(strings = {"/", "/customers", "/items", "/orders/new", "/users"})
        void pagesRedirectToLogin(String url) throws Exception {
            mvc.perform(get(url)).andExpect(redirectedUrl("/login"));
        }

        @Test
        void loginPageAndAssetsAreOpen() throws Exception {
            mvc.perform(get("/login")).andExpect(status().isOk())
                    .andExpect(content().string(containsString("Sign in")));
            mvc.perform(get("/css/app.css")).andExpect(status().isOk());
        }

        @Test
        void correctPasswordLogsIn() throws Exception {
            mvc.perform(formLogin().user("manager").password("manager-pass-1"))
                    .andExpect(authenticated().withRoles("MANAGER"))
                    .andExpect(redirectedUrl("/"));
        }

        @Test
        void wrongPasswordIsRejected() throws Exception {
            mvc.perform(formLogin().user("manager").password("nope"))
                    .andExpect(unauthenticated())
                    .andExpect(redirectedUrl("/login?error"));
        }

        @Test
        void postWithoutCsrfTokenIsRejected() throws Exception {
            mvc.perform(post("/customers").param("title", "Mr").param("name", "X"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @WithUserDetails("manager")
    class AsManager {

        @ParameterizedTest
        @ValueSource(strings = {"/", "/customers", "/customers/new", "/customers/1", "/customers/1/edit",
                "/items", "/items/new", "/items/1/edit", "/orders", "/orders/new", "/customers?q=kandy",
                "/users", "/users/new", "/users/1/edit", "/users/1/password"})
        void pagesRender(String url) throws Exception {
            mvc.perform(get(url)).andExpect(status().isOk());
        }

        @Test
        void sidebarShowsUserAndUsersLink() throws Exception {
            mvc.perform(get("/"))
                    .andExpect(content().string(containsString("Store Manager")))
                    .andExpect(content().string(containsString("href=\"/users\"")));
        }

        @Test
        void unknownCustomerIs404() throws Exception {
            mvc.perform(get("/customers/999")).andExpect(status().isNotFound());
        }

        @Test
        void invalidCustomerShowsFieldErrors() throws Exception {
            mvc.perform(post("/customers").with(csrf()).param("title", "").param("name", "").param("email", "nope"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("Name is required")))
                    .andExpect(content().string(containsString("Enter a valid email")));
        }

        @Test
        void canCreateUserWhoCanThenLogIn() throws Exception {
            mvc.perform(post("/users").with(csrf())
                            .param("username", "Nimal").param("fullName", "Nimal Perera").param("role", "CASHIER")
                            .param("password", "secret-123").param("confirmPassword", "secret-123"))
                    .andExpect(redirectedUrl("/users"));
            var created = users.findByUsernameIgnoreCase("nimal").orElseThrow();
            org.assertj.core.api.Assertions.assertThat(created.getRole()).isEqualTo(pos.domain.Role.CASHIER);
            org.assertj.core.api.Assertions.assertThat(passwordEncoder.matches("secret-123", created.getPasswordHash())).isTrue();
            org.assertj.core.api.Assertions.assertThat(created.getPasswordHash()).doesNotContain("secret-123");
        }

        @Test
        void mismatchedPasswordsAreRejected() throws Exception {
            mvc.perform(post("/users").with(csrf())
                            .param("username", "x1").param("fullName", "X").param("role", "CASHIER")
                            .param("password", "secret-123").param("confirmPassword", "secret-999"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("Passwords don&#39;t match")));
        }

        @Test
        void cannotDisableYourself() throws Exception {
            Long me = users.findByUsernameIgnoreCase("manager").orElseThrow().getId();
            mvc.perform(post("/users/" + me + "/toggle").with(csrf())).andExpect(redirectedUrl("/users"));
            org.assertj.core.api.Assertions.assertThat(users.findById(me).orElseThrow().isEnabled()).isTrue();
        }

        @Test
        void cannotDemoteTheOnlyManager() throws Exception {
            Long me = users.findByUsernameIgnoreCase("manager").orElseThrow().getId();
            mvc.perform(post("/users/" + me).with(csrf()).param("fullName", "Store Manager").param("role", "CASHIER"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("remove your own manager role")));
        }
    }

    @Nested
    @WithUserDetails("cashier")
    class AsCashier {

        @ParameterizedTest
        @ValueSource(strings = {"/", "/customers", "/customers/new", "/customers/1/edit", "/items", "/orders", "/orders/new"})
        void allowedPagesRender(String url) throws Exception {
            mvc.perform(get(url)).andExpect(status().isOk());
        }

        @ParameterizedTest
        @ValueSource(strings = {"/users", "/users/new", "/items/new", "/items/1/edit"})
        void managerPagesAreForbidden(String url) throws Exception {
            mvc.perform(get(url)).andExpect(status().isForbidden())
                    .andExpect(forwardedUrl("/access-denied"));
        }

        @Test
        void cannotChangeItemsOrDelete() throws Exception {
            mvc.perform(post("/items/1").with(csrf()).param("code", "I001").param("description", "Hacked")
                    .param("unitPrice", "1").param("qtyOnHand", "1").param("reorderLevel", "1"))
                    .andExpect(status().isForbidden());
            mvc.perform(post("/items/1/delete").with(csrf())).andExpect(status().isForbidden());
            mvc.perform(post("/customers/3/delete").with(csrf())).andExpect(status().isForbidden());
            org.assertj.core.api.Assertions.assertThat(customers.existsById(3L)).isTrue();
        }

        @Test
        void itemsPageHidesManagerButtons() throws Exception {
            mvc.perform(get("/items"))
                    .andExpect(content().string(org.hamcrest.Matchers.not(containsString("/items/new"))))
                    .andExpect(content().string(org.hamcrest.Matchers.not(containsString("/delete"))));
        }

        @Test
        void canPlaceOrderAndReceiptShowsCashier() throws Exception {
            String location = mvc.perform(post("/orders").with(csrf())
                            .param("customerId", "1")
                            .param("lines[0].itemId", "1")
                            .param("lines[0].quantity", "2")
                            .param("lines[0].discountPercent", "0"))
                    .andExpect(redirectedUrlPattern("/orders/*?placed"))
                    .andReturn().getResponse().getRedirectedUrl();
            mvc.perform(get(location))
                    .andExpect(content().string(containsString("Served by")))
                    .andExpect(content().string(containsString(">cashier<")));
        }

        @Test
        void outOfStockOrderShowsTheError() throws Exception {
            mvc.perform(post("/orders").with(csrf())
                            .param("lines[0].itemId", "7")
                            .param("lines[0].quantity", "500")
                            .param("lines[0].discountPercent", "0"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("Not enough stock for Wheat Flour")));
        }
    }
}
