package pos.web;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import pos.domain.Customer;
import pos.service.BusinessException;
import pos.service.CustomerService;

@Controller
@RequestMapping("/customers")
public class CustomerController {

    private static final List<String> TITLES = List.of("Mr", "Mrs", "Ms", "Miss", "Dr", "Rev");

    private final CustomerService customers;

    public CustomerController(CustomerService customers) {
        this.customers = customers;
    }

    /** The id comes from the URL only, never from the form body. */
    @InitBinder("customer")
    void initBinder(WebDataBinder binder) {
        binder.setDisallowedFields("id");
    }

    @ModelAttribute("titles")
    List<String> titles() {
        return TITLES;
    }

    @GetMapping
    public String list(@RequestParam(defaultValue = "") String q,
                       @PageableDefault(sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
                       Model model) {
        model.addAttribute("page", customers.search(q, pageable));
        model.addAttribute("q", q);
        return "customers/list";
    }

    @GetMapping("/new")
    public String newForm(Model model) {
        model.addAttribute("customer", new Customer());
        return "customers/form";
    }

    @PostMapping
    public String create(@Valid @ModelAttribute("customer") Customer customer, BindingResult result,
                         RedirectAttributes flash) {
        if (result.hasErrors()) {
            return "customers/form";
        }
        Customer saved = customers.save(customer);
        flash.addFlashAttribute("success", "Customer " + saved.getName() + " added.");
        return "redirect:/customers/" + saved.getId();
    }

    @GetMapping("/{id}")
    public String detail(@PathVariable Long id, Model model) {
        model.addAttribute("customer", customers.get(id));
        model.addAttribute("orders", customers.recentOrders(id));
        return "customers/detail";
    }

    @GetMapping("/{id}/edit")
    public String editForm(@PathVariable Long id, Model model) {
        model.addAttribute("customer", customers.get(id));
        return "customers/form";
    }

    @PostMapping("/{id}")
    public String update(@PathVariable Long id, @Valid @ModelAttribute("customer") Customer customer,
                         BindingResult result, RedirectAttributes flash) {
        customers.get(id); // 404 if it was deleted meanwhile
        customer.setId(id);
        if (result.hasErrors()) {
            return "customers/form";
        }
        customers.save(customer);
        flash.addFlashAttribute("success", "Customer updated.");
        return "redirect:/customers/" + id;
    }

    @PostMapping("/{id}/delete")
    public String delete(@PathVariable Long id, RedirectAttributes flash) {
        try {
            customers.delete(id);
            flash.addFlashAttribute("success", "Customer deleted.");
            return "redirect:/customers";
        } catch (BusinessException ex) {
            flash.addFlashAttribute("error", ex.getMessage());
            return "redirect:/customers/" + id;
        }
    }
}
