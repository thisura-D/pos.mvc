package pos.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.CustomerOrder;
import pos.domain.Item;
import pos.domain.OrderLine;
import pos.repository.CustomerRepository;
import pos.repository.ItemRepository;
import pos.repository.OrderRepository;

@Service
@Transactional(readOnly = true)
public class OrderService {

    /** One requested line. Prices are never taken from the browser; they come from the database. */
    public record LineRequest(Long itemId, int quantity, BigDecimal discountPercent) {
    }

    private final OrderRepository orders;
    private final ItemRepository items;
    private final CustomerRepository customers;
    private final Clock clock;

    public OrderService(OrderRepository orders, ItemRepository items, CustomerRepository customers, Clock clock) {
        this.orders = orders;
        this.items = items;
        this.customers = customers;
        this.clock = clock;
    }

    public Page<CustomerOrder> search(String q, Pageable pageable) {
        String query = q == null ? "" : q.trim();
        return orders.search(query, parseOrderId(query), pageable);
    }

    public CustomerOrder get(Long id) {
        return orders.findWithLinesById(id)
                .orElseThrow(() -> new NotFoundException("Order " + id + " not found"));
    }

    /**
     * Saves the order and takes the stock out in one transaction:
     * either everything is saved or nothing is.
     */
    @Transactional
    public CustomerOrder placeOrder(Long customerId, List<LineRequest> lines, String servedBy) {
        if (lines == null || lines.isEmpty()) {
            throw new BusinessException("Add at least one item to the order.");
        }

        CustomerOrder order = new CustomerOrder();
        order.setOrderDate(LocalDateTime.now(clock));
        order.setServedBy(servedBy);
        if (customerId != null) {
            order.setCustomer(customers.findById(customerId)
                    .orElseThrow(() -> new BusinessException("customerId", "Customer no longer exists.")));
        }

        Map<Long, Integer> qtyPerItem = new LinkedHashMap<>();
        for (LineRequest line : lines) {
            qtyPerItem.merge(line.itemId(), line.quantity(), Integer::sum);
        }

        Map<Long, Item> lockedItems = items.findAllForUpdate(List.copyOf(qtyPerItem.keySet())).stream()
                .collect(Collectors.toMap(Item::getId, Function.identity()));

        for (Map.Entry<Long, Integer> entry : qtyPerItem.entrySet()) {
            Item item = lockedItems.get(entry.getKey());
            if (item == null) {
                throw new BusinessException("An item on this order no longer exists.");
            }
            if (entry.getValue() > item.getQtyOnHand()) {
                throw new BusinessException("Not enough stock for " + item.getDescription()
                        + ": asked for " + entry.getValue() + ", only " + item.getQtyOnHand() + " left.");
            }
        }

        for (LineRequest line : lines) {
            Item item = lockedItems.get(line.itemId());
            BigDecimal discount = line.discountPercent() == null ? BigDecimal.ZERO : line.discountPercent();
            order.addLine(new OrderLine(item, line.quantity(), discount));
            item.removeStock(line.quantity());
        }

        return orders.save(order);
    }

    private static Long parseOrderId(String q) {
        String digits = q.toUpperCase().replace("ORD-", "");
        if (digits.isEmpty() || !digits.chars().allMatch(Character::isDigit) || digits.length() > 18) {
            return null;
        }
        return Long.parseLong(digits);
    }
}
