package pos.domain;

public enum Role {
    MANAGER("Manager"),
    CASHIER("Cashier");

    private final String label;

    Role(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
