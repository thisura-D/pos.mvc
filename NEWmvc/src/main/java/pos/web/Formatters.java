package pos.web;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Used from templates as ${@fmt.money(x)}. */
@Component("fmt")
public class Formatters {

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final String currency;

    public Formatters(@Value("${app.currency}") String currency) {
        this.currency = currency;
    }

    public String money(BigDecimal amount) {
        return currency + " " + number(amount);
    }

    public String number(BigDecimal amount) {
        return new DecimalFormat("#,##0.00").format(amount == null ? BigDecimal.ZERO : amount);
    }

    public String dateTime(LocalDateTime value) {
        return value == null ? "" : value.format(DATE_TIME);
    }

    public String date(LocalDate value) {
        return value == null ? "" : value.format(DATE);
    }

    public String today() {
        return LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, dd MMMM yyyy"));
    }
}
