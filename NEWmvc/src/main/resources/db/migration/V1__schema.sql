CREATE TABLE customer (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    title        VARCHAR(10)   NOT NULL,
    name         VARCHAR(100)  NOT NULL,
    dob          DATE          NULL,
    phone        VARCHAR(20)   NULL,
    email        VARCHAR(120)  NULL,
    salary       DECIMAL(12,2) NULL,
    address      VARCHAR(200)  NULL,
    city         VARCHAR(60)   NULL,
    province     VARCHAR(60)   NULL,
    postal_code  VARCHAR(10)   NULL,
    created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

CREATE TABLE item (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    code          VARCHAR(20)   NOT NULL,
    description   VARCHAR(150)  NOT NULL,
    pack_size     VARCHAR(30)   NULL,
    unit_price    DECIMAL(10,2) NOT NULL,
    qty_on_hand   INT           NOT NULL DEFAULT 0,
    reorder_level INT           NOT NULL DEFAULT 10,
    PRIMARY KEY (id),
    CONSTRAINT uk_item_code UNIQUE (code),
    CONSTRAINT ck_item_price CHECK (unit_price >= 0),
    CONSTRAINT ck_item_qty CHECK (qty_on_hand >= 0)
);

CREATE TABLE orders (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    order_date     DATETIME      NOT NULL,
    customer_id    BIGINT        NULL,
    subtotal       DECIMAL(12,2) NOT NULL,
    discount_total DECIMAL(12,2) NOT NULL,
    total          DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customer (id)
);

CREATE INDEX ix_orders_date ON orders (order_date);

-- Price and description are copied onto each line at sale time,
-- so old receipts stay correct after an item's price changes.
CREATE TABLE order_line (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    order_id         BIGINT        NOT NULL,
    item_id          BIGINT        NOT NULL,
    item_code        VARCHAR(20)   NOT NULL,
    item_description VARCHAR(150)  NOT NULL,
    unit_price       DECIMAL(10,2) NOT NULL,
    quantity         INT           NOT NULL,
    discount_percent DECIMAL(5,2)  NOT NULL DEFAULT 0,
    line_total       DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_line_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_line_item FOREIGN KEY (item_id) REFERENCES item (id),
    CONSTRAINT ck_line_qty CHECK (quantity > 0)
);
