package pos;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.hamcrest.Matchers.containsString;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class WebTest {

    @Autowired MockMvc mvc;

    @ParameterizedTest
    @ValueSource(strings = {"/", "/customers", "/customers/new", "/customers/1", "/customers/1/edit",
            "/items", "/items/new", "/items/1/edit", "/orders", "/orders/new", "/customers?q=kandy"})
    void pagesRender(String url) throws Exception {
        mvc.perform(get(url)).andExpect(status().isOk());
    }

    @Test
    void unknownCustomerIs404() throws Exception {
        mvc.perform(get("/customers/999")).andExpect(status().isNotFound());
    }

    @Test
    void placingAnOrderRedirectsToReceipt() throws Exception {
        mvc.perform(post("/orders")
                        .param("customerId", "1")
                        .param("lines[0].itemId", "1")
                        .param("lines[0].quantity", "2")
                        .param("lines[0].discountPercent", "0"))
                .andExpect(redirectedUrlPattern("/orders/*?placed"));
    }

    @Test
    void outOfStockOrderShowsTheError() throws Exception {
        mvc.perform(post("/orders")
                        .param("lines[0].itemId", "7")
                        .param("lines[0].quantity", "500")
                        .param("lines[0].discountPercent", "0"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Not enough stock for Wheat Flour")));
    }

    @Test
    void invalidCustomerShowsFieldErrors() throws Exception {
        mvc.perform(post("/customers").param("title", "").param("name", "").param("email", "nope"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Name is required")))
                .andExpect(content().string(containsString("Enter a valid email")));
    }
}
