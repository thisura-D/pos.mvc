package pos.service;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.Item;
import pos.repository.ItemRepository;
import pos.repository.OrderLineRepository;

@Service
@Transactional(readOnly = true)
public class ItemService {

    private final ItemRepository items;
    private final OrderLineRepository orderLines;

    public ItemService(ItemRepository items, OrderLineRepository orderLines) {
        this.items = items;
        this.orderLines = orderLines;
    }

    public Page<Item> search(String q, Pageable pageable) {
        return items.search(q == null ? "" : q.trim(), pageable);
    }

    public List<Item> findAll() {
        return items.findAllByOrderByDescriptionAsc();
    }

    public List<Item> lowStock() {
        return items.findLowStock();
    }

    public Item get(Long id) {
        return items.findById(id)
                .orElseThrow(() -> new NotFoundException("Item " + id + " not found"));
    }

    @Transactional
    public Item save(Item item) {
        item.setCode(item.getCode().trim().toUpperCase());
        boolean duplicate = item.getId() == null
                ? items.existsByCodeIgnoreCase(item.getCode())
                : items.existsByCodeIgnoreCaseAndIdNot(item.getCode(), item.getId());
        if (duplicate) {
            throw new BusinessException("code", "Item code " + item.getCode() + " is already used");
        }
        return items.save(item);
    }

    @Transactional
    public void delete(Long id) {
        Item item = get(id);
        if (orderLines.existsByItemId(id)) {
            throw new BusinessException(item.getDescription()
                    + " appears on past orders and can't be deleted. Set its stock to 0 instead.");
        }
        items.delete(item);
    }
}
