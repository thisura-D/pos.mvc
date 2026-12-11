package pos.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.CustomerOrder;
import pos.domain.Item;
import pos.repository.CustomerRepository;
import pos.repository.ItemRepository;
import pos.repository.OrderRepository;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    public record Summary(BigDecimal salesToday, long ordersToday, BigDecimal salesThisMonth,
                          long customerCount, long itemCount,
                          List<Item> lowStock, List<CustomerOrder> recentOrders) {
    }

    private final OrderRepository orders;
    private final ItemRepository items;
    private final CustomerRepository customers;
    private final Clock clock;

    public DashboardService(OrderRepository orders, ItemRepository items, CustomerRepository customers, Clock clock) {
        this.orders = orders;
        this.items = items;
        this.customers = customers;
        this.clock = clock;
    }

    public Summary summary() {
        LocalDate today = LocalDate.now(clock);
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime startOfTomorrow = startOfDay.plusDays(1);
        LocalDateTime startOfMonth = today.withDayOfMonth(1).atStartOfDay();

        return new Summary(
                orders.sumTotalBetween(startOfDay, startOfTomorrow),
                orders.countByOrderDateGreaterThanEqualAndOrderDateLessThan(startOfDay, startOfTomorrow),
                orders.sumTotalBetween(startOfMonth, startOfTomorrow),
                customers.count(),
                items.count(),
                items.findLowStock(),
                orders.findTop5ByOrderByOrderDateDesc());
    }
}
