package pos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.CustomerOrder;
import pos.domain.Item;
import pos.repository.ItemRepository;
import pos.service.BusinessException;
import pos.service.CustomerService;
import pos.service.ItemService;
import pos.service.OrderService;
import pos.service.OrderService.LineRequest;

@SpringBootTest
@Transactional
class OrderServiceTest {

    @Autowired OrderService orders;
    @Autowired ItemService itemService;
    @Autowired CustomerService customers;
    @Autowired ItemRepository items;

    // Seed data: item 1 = Basmati Rice 2450.00 x40, item 4 = White Sugar 310.00 x8

    @Test
    void placesOrderWithCorrectTotalsAndTakesStockOut() {
        CustomerOrder order = orders.placeOrder(1L, List.of(
                new LineRequest(1L, 2, new BigDecimal("10")),
                new LineRequest(4L, 3, BigDecimal.ZERO)), "cashier");

        assertThat(order.getSubtotal()).isEqualByComparingTo("5830.00");
        assertThat(order.getDiscountTotal()).isEqualByComparingTo("490.00");
        assertThat(order.getTotal()).isEqualByComparingTo("5340.00");
        assertThat(order.getLines()).hasSize(2);
        assertThat(order.getServedBy()).isEqualTo("cashier");
        assertThat(items.findById(1L).orElseThrow().getQtyOnHand()).isEqualTo(38);
        assertThat(items.findById(4L).orElseThrow().getQtyOnHand()).isEqualTo(5);
    }

    @Test
    void walkInOrderHasNoCustomer() {
        CustomerOrder order = orders.placeOrder(null, List.of(new LineRequest(3L, 1, BigDecimal.ZERO)), "cashier");
        assertThat(order.getCustomer()).isNull();
        assertThat(order.getTotal()).isEqualByComparingTo("650.00");
    }

    @Test
    void rejectsOrderAboveStockAndLeavesStockAlone() {
        assertThatThrownBy(() -> orders.placeOrder(null, List.of(new LineRequest(4L, 9, BigDecimal.ZERO)), "cashier"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Not enough stock");
        assertThat(items.findById(4L).orElseThrow().getQtyOnHand()).isEqualTo(8);
    }

    @Test
    void countsTheSameItemAcrossLinesForStock() {
        assertThatThrownBy(() -> orders.placeOrder(null, List.of(
                new LineRequest(4L, 5, BigDecimal.ZERO),
                new LineRequest(4L, 4, BigDecimal.ZERO)), "cashier"))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void rejectsEmptyOrder() {
        assertThatThrownBy(() -> orders.placeOrder(null, List.of(), "cashier"))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    void receiptKeepsThePriceAtTimeOfSale() {
        CustomerOrder order = orders.placeOrder(null, List.of(new LineRequest(1L, 1, BigDecimal.ZERO)), "cashier");

        Item rice = itemService.get(1L);
        rice.setUnitPrice(new BigDecimal("9999.00"));
        itemService.save(rice);

        assertThat(orders.get(order.getId()).getLines().get(0).getUnitPrice()).isEqualByComparingTo("2450.00");
    }

    @Test
    void rejectsDuplicateItemCode() {
        Item item = new Item();
        item.setCode("i001");
        item.setDescription("Duplicate");
        item.setUnitPrice(BigDecimal.ONE);
        item.setQtyOnHand(1);
        assertThatThrownBy(() -> itemService.save(item)).hasMessageContaining("already used");
    }

    @Test
    void customerWithOrdersCannotBeDeleted() {
        orders.placeOrder(2L, List.of(new LineRequest(3L, 1, BigDecimal.ZERO)), "cashier");
        assertThatThrownBy(() -> customers.delete(2L)).isInstanceOf(BusinessException.class);
    }
}
