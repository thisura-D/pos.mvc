INSERT INTO customer (title, name, dob, phone, email, salary, address, city, province, postal_code) VALUES
('Mr',  'Kasun Perera',      '1990-04-12', '0771234567', 'kasun@example.com',  85000.00, '12 Temple Rd',     'Colombo', 'Western',  '00300'),
('Ms',  'Nadeesha Silva',    '1995-09-03', '0719876543', 'nadeesha@example.com', 120000.00, '45 Lake View',    'Kandy',   'Central',  '20000'),
('Mrs', 'Dilani Fernando',   '1987-01-25', '0754567890', NULL,                  65000.00, '8 Beach Lane',     'Galle',   'Southern', '80000'),
('Mr',  'Ruwan Jayasinghe',  '1982-11-30', '0702345678', NULL,                  150000.00, '221 Main St',     'Negombo', 'Western',  '11500');

INSERT INTO item (code, description, pack_size, unit_price, qty_on_hand, reorder_level) VALUES
('I001', 'Basmati Rice',        '5kg',    2450.00, 40, 10),
('I002', 'Full Cream Milk Powder', '400g', 1180.00, 25, 10),
('I003', 'Ceylon Black Tea',    '200g',    650.00, 60, 15),
('I004', 'White Sugar',         '1kg',     310.00,  8, 20),
('I005', 'Coconut Oil',         '1L',      890.00, 30, 10),
('I006', 'Red Dhal',            '1kg',     420.00, 50, 15),
('I007', 'Wheat Flour',         '1kg',     240.00,  5, 20),
('I008', 'Laundry Soap',        '120g',    145.00, 100, 25);
