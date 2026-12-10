package pos.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;

@Entity
@Table(name = "order_line")
public class OrderLine {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id")
    private Item item;

    @Column(name = "item_code")
    private String itemCode;

    @Column(name = "item_description")
    private String itemDescription;

    @Column(name = "unit_price")
    private BigDecimal unitPrice;

    private int quantity;

    @Column(name = "discount_percent")
    private BigDecimal discountPercent;

    @Column(name = "line_total")
    private BigDecimal lineTotal;

    protected OrderLine() {
    }

    /** Snapshots the item's current code, description and price. */
    public OrderLine(Item item, int quantity, BigDecimal discountPercent) {
        this.item = item;
        this.itemCode = item.getCode();
        this.itemDescription = item.getDescription();
        this.unitPrice = item.getUnitPrice();
        this.quantity = quantity;
        this.discountPercent = discountPercent.setScale(2, RoundingMode.HALF_UP);
        this.lineTotal = getGrossAmount().subtract(getDiscountAmount());
    }

    public BigDecimal getGrossAmount() {
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal getDiscountAmount() {
        return getGrossAmount().multiply(discountPercent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
    }

    void setOrder(CustomerOrder order) { this.order = order; }

    public Long getId() { return id; }
    public CustomerOrder getOrder() { return order; }
    public Item getItem() { return item; }
    public String getItemCode() { return itemCode; }
    public String getItemDescription() { return itemDescription; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public int getQuantity() { return quantity; }
    public BigDecimal getDiscountPercent() { return discountPercent; }
    public BigDecimal getLineTotal() { return lineTotal; }
}
