package pos.service;

/** A rule was broken (out of stock, duplicate code, ...). The message is shown to the user as-is. */
public class BusinessException extends RuntimeException {

    private final String field;

    public BusinessException(String message) {
        this(null, message);
    }

    public BusinessException(String field, String message) {
        super(message);
        this.field = field;
    }

    /** The form field the error belongs to, or null for a page-level error. */
    public String getField() {
        return field;
    }
}
