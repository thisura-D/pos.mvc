package pos.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** What the New Sale page posts. Only ids, quantities and discounts: prices come from the database. */
public class OrderForm {

    /** Empty for a walk-in customer. */
    private Long customerId;

    @Valid
    @NotEmpty(message = "Add at least one item to the order.")
    private List<Line> lines = new ArrayList<>();

    public static class Line {

        @NotNull(message = "Pick an item")
        private Long itemId;

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 10000, message = "Quantity is too large")
        private Integer quantity;

        @NotNull
        @DecimalMin(value = "0", message = "Discount cannot be negative")
        @DecimalMax(value = "100", message = "Discount cannot exceed 100%")
        private BigDecimal discountPercent = BigDecimal.ZERO;

        public Long getItemId() { return itemId; }
        public void setItemId(Long itemId) { this.itemId = itemId; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public BigDecimal getDiscountPercent() { return discountPercent; }
        public void setDiscountPercent(BigDecimal discountPercent) { this.discountPercent = discountPercent; }
    }

    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public List<Line> getLines() { return lines; }
    public void setLines(List<Line> lines) { this.lines = lines; }
}
