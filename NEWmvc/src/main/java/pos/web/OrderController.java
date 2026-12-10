package pos.web;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import pos.domain.CustomerOrder;
import pos.service.BusinessException;
import pos.service.CustomerService;
import pos.service.ItemService;
import pos.service.OrderService;
import pos.service.OrderService.LineRequest;

@Controller
@RequestMapping("/orders")
public class OrderController {

    private final OrderService orders;
    private final CustomerService customers;
    private final ItemService items;

    public OrderController(OrderService orders, CustomerService customers, ItemService items) {
        this.orders = orders;
        this.customers = customers;
        this.items = items;
    }

    @GetMapping
    public String list(@RequestParam(defaultValue = "") String q,
                       @PageableDefault(sort = "orderDate", direction = Sort.Direction.DESC) Pageable pageable,
                       Model model) {
        model.addAttribute("page", orders.search(q, pageable));
        model.addAttribute("q", q);
        return "orders/list";
    }

    @GetMapping("/new")
    public String newOrder(@RequestParam(required = false) Long customerId, Model model) {
        OrderForm form = new OrderForm();
        form.setCustomerId(customerId);
        model.addAttribute("orderForm", form);
        return showForm(model);
    }

    @PostMapping
    public String place(@Valid @ModelAttribute("orderForm") OrderForm form, BindingResult result, Model model,
                        Principal principal) {
        if (result.hasErrors()) {
            return showForm(model);
        }
        List<LineRequest> lines = form.getLines().stream()
                .map(l -> new LineRequest(l.getItemId(), l.getQuantity(), l.getDiscountPercent()))
                .toList();
        try {
            CustomerOrder order = orders.placeOrder(form.getCustomerId(), lines, principal.getName());
            return "redirect:/orders/" + order.getId() + "?placed";
        } catch (BusinessException ex) {
            result.reject("order", ex.getMessage());
            return showForm(model);
        }
    }

    @GetMapping("/{id}")
    public String detail(@PathVariable Long id, Model model) {
        model.addAttribute("order", orders.get(id));
        return "orders/detail";
    }

    private String showForm(Model model) {
        model.addAttribute("customers", customers.findAll());
        model.addAttribute("items", items.findAll());
        return "orders/new";
    }
}
