package pos.web;

import jakarta.validation.Valid;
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
import pos.domain.Item;
import pos.service.BusinessException;
import pos.service.ItemService;

@Controller
@RequestMapping("/items")
public class ItemController {

    private final ItemService items;

    public ItemController(ItemService items) {
        this.items = items;
    }

    @InitBinder("item")
    void initBinder(WebDataBinder binder) {
        binder.setDisallowedFields("id");
    }

    @GetMapping
    public String list(@RequestParam(defaultValue = "") String q,
                       @PageableDefault(sort = "code", direction = Sort.Direction.ASC) Pageable pageable,
                       Model model) {
        model.addAttribute("page", items.search(q, pageable));
        model.addAttribute("q", q);
        return "items/list";
    }

    @GetMapping("/new")
    public String newForm(Model model) {
        model.addAttribute("item", new Item());
        return "items/form";
    }

    @PostMapping
    public String create(@Valid @ModelAttribute("item") Item item, BindingResult result, RedirectAttributes flash) {
        return save(item, result, flash, "Item added.");
    }

    @GetMapping("/{id}/edit")
    public String editForm(@PathVariable Long id, Model model) {
        model.addAttribute("item", items.get(id));
        return "items/form";
    }

    @PostMapping("/{id}")
    public String update(@PathVariable Long id, @Valid @ModelAttribute("item") Item item,
                         BindingResult result, RedirectAttributes flash) {
        items.get(id);
        item.setId(id);
        return save(item, result, flash, "Item updated.");
    }

    @PostMapping("/{id}/delete")
    public String delete(@PathVariable Long id, RedirectAttributes flash) {
        try {
            items.delete(id);
            flash.addFlashAttribute("success", "Item deleted.");
        } catch (BusinessException ex) {
            flash.addFlashAttribute("error", ex.getMessage());
        }
        return "redirect:/items";
    }

    private String save(Item item, BindingResult result, RedirectAttributes flash, String message) {
        if (result.hasErrors()) {
            return "items/form";
        }
        try {
            items.save(item);
        } catch (BusinessException ex) {
            result.rejectValue(ex.getField(), "duplicate", ex.getMessage());
            return "items/form";
        }
        flash.addFlashAttribute("success", message);
        return "redirect:/items";
    }
}
