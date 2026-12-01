
-- =====================================================
-- Author: F.O. Kgatlhanye
-- Date: 2026/11/30
-- Description: FruTable database
-- =====================================================

DROP DATABASE IF EXISTS frutable;

CREATE DATABASE frutable
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE frutable;

-- =====================================================
-- 1. CATEGORIES
-- =====================================================

CREATE TABLE categories (
    id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(40) NOT NULL UNIQUE
) ENGINE=InnoDB;

INSERT INTO categories (id, name) VALUES
(1, 'Fruit'),
(2, 'Vegetables');

-- =====================================================
-- 2. PRODUCTS
-- =====================================================

CREATE TABLE products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id TINYINT UNSIGNED NOT NULL,
    name VARCHAR(80) NOT NULL,
    image_url VARCHAR(500) NULL,
    unit VARCHAR(40) NOT NULL,
    price_zar DECIMAL(10,2) NOT NULL CHECK (price_zar >= 0),
    sale_percent TINYINT UNSIGNED NOT NULL DEFAULT 0
        CHECK (sale_percent <= 90),
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (category_id)
        REFERENCES categories(id),

    INDEX idx_cat_active (category_id, is_active)
) ENGINE=InnoDB;

-- =====================================================
-- 3. PRODUCT DATA
-- 43 ACTIVE PRODUCTS
-- =====================================================

INSERT INTO products
(category_id, name, image_url, unit, price_zar,
 sale_percent, stock, is_active, created_at)
VALUES

-- FRUIT (28 PRODUCTS)

(1,'Gala apples','https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=480&h=360&q=80','1 kg',34.99,0,100,1,'2026-11-28 18:09:15'),

(1,'Bananas','https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=480&h=360&q=80','1 kg',24.99,20,100,1,'2026-11-28 18:09:15'),

(1,'Navel oranges','https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=480&h=360&q=80','1.5 kg bag',39.99,0,100,1,'2026-11-28 18:09:15'),

(1,'Strawberries','https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=480&h=360&q=80','250 g punnet',42.99,25,100,1,'2026-11-28 18:09:15'),

(1,'Avocados','https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=480&h=360&q=80','each',12.99,0,100,1,'2026-11-28 18:09:15'),

(1,'Watermelon','https://images.unsplash.com/photo-1563114773-84221bd62daa?auto=format&fit=crop&w=480&h=360&q=80','half',59.99,30,99,1,'2026-11-28 18:09:15'),

(1,'Green grapes','https://images.unsplash.com/photo-1537640538966-79f369143f8f?auto=format&fit=crop&w=480&h=360&q=80','500 g punnet',39.99,0,80,1,'2026-11-28 20:03:19'),

(1,'Mangoes','https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=480&h=360&q=80','each',14.99,10,80,1,'2026-11-28 20:03:19'),

(1,'Pineapple','https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=480&h=360&q=80','each',29.99,0,60,1,'2026-11-28 20:03:19'),

(1,'Plums','https://images.unsplash.com/photo-1595743825637-cdafc8ad4173?auto=format&fit=crop&w=480&h=360&q=80','500 g',29.99,0,50,1,'2026-11-28 20:03:19'),

(1,'Blueberries','https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=480&h=360&q=80','125 g punnet',39.99,15,40,1,'2026-11-28 20:03:19'),

(1,'Raspberries','https://images.unsplash.com/photo-1577069861033-55d04cec4ef5?auto=format&fit=crop&w=480&h=360&q=80','125 g punnet',42.99,0,40,1,'2026-11-28 20:03:19'),

(1,'Kiwi fruit','https://images.unsplash.com/photo-1585059895524-72359e06133a?auto=format&fit=crop&w=480&h=360&q=80','each',8.99,0,80,1,'2026-11-28 20:03:19'),

(1,'Papaya','https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&w=480&h=360&q=80','each',24.99,0,50,1,'2026-11-28 20:03:19'),

(1,'Guavas','https://images.unsplash.com/photo-1536511132770-e5058c7e8c46?auto=format&fit=crop&w=480&h=360&q=80','500 g',22.99,0,50,1,'2026-11-28 20:03:19'),

(1,'Dragon fruit','https://images.unsplash.com/photo-1527325678964-54921661f888?auto=format&fit=crop&w=480&h=360&q=80','each',35.99,0,30,1,'2026-11-28 20:03:19'),

(1,'Passion fruit','https://images.unsplash.com/photo-1604495772376-9657f0035eb5?auto=format&fit=crop&w=480&h=360&q=80','500 g',44.99,0,30,1,'2026-11-28 20:03:19'),

(1,'Grapefruit','https://images.unsplash.com/photo-1577234286642-fc512a5f8f11?auto=format&fit=crop&w=480&h=360&q=80','each',15.99,0,50,1,'2026-11-28 20:03:19'),

(1,'Cherries','https://images.unsplash.com/photo-1528821128474-27f963b062bf?auto=format&fit=crop&w=480&h=360&q=80','250 g punnet',49.99,0,30,1,'2026-11-28 20:03:19'),

(1,'Coconut','https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=480&h=360&q=80','each',25.99,0,40,1,'2026-11-28 20:03:19'),

(1,'Pomegranate','https://images.unsplash.com/photo-1541344999736-83eca272f6fc?auto=format&fit=crop&w=480&h=360&q=80','each',19.99,0,40,1,'2026-11-28 20:03:19'),

(1,'Melon','https://images.unsplash.com/photo-1571575173700-afb9492e6a50?auto=format&fit=crop&w=480&h=360&q=80','each',35.99,0,40,1,'2026-11-28 20:03:19'),

-- VEGETABLES (15 PRODUCTS)

(2,'Baby spinach','https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=480&h=360&q=80','200 g bag',27.99,0,100,1,'2026-11-28 18:09:15'),

(2,'Carrots','https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Fresh_Carrots_%28Unsplash%29.jpg/960px-Fresh_Carrots_%28Unsplash%29.jpg','1 kg',19.99,0,100,1,'2026-11-28 18:09:15'),

(2,'Broccoli','https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?auto=format&fit=crop&w=480&h=360&q=80','head',24.99,15,98,1,'2026-11-28 18:09:15'),

(2,'Tomatoes','https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=480&h=360&q=80','500 g',32.99,0,99,1,'2026-11-28 18:09:15'),

(2,'Sweet corn','https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=480&h=360&q=80','each',9.99,20,97,1,'2026-11-28 18:09:15'),

(2,'Red onions','https://upload.wikimedia.org/wikipedia/commons/8/85/Red_onions.jpg','1 kg',22.99,0,99,1,'2026-11-28 18:09:15'),

(2,'Green cabbage','https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=480&h=360&q=80','each',22.99,0,59,1,'2026-11-28 20:03:19'),

(2,'Lettuce','https://images.unsplash.com/photo-1556801712-76c8eb07bbc9?auto=format&fit=crop&w=480&h=360&q=80','head',19.99,0,60,1,'2026-11-28 20:03:19'),

(2,'Cucumber','https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=480&h=360&q=80','each',12.99,0,80,1,'2026-11-28 20:03:19'),

(2,'Peppers','https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=480&h=360&q=80','500 g',24.99,0,60,1,'2026-11-28 20:03:19'),

(2,'Potatoes','https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=480&h=360&q=80','2 kg bag',34.99,10,100,1,'2026-11-28 20:03:19'),

(2,'Pumpkin','https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=480&h=360&q=80','each',39.99,0,40,1,'2026-11-28 20:03:19'),

(2,'Cauliflower','https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=480&h=360&q=80','head',29.99,0,40,1,'2026-11-28 20:03:19'),

(2,'Green beans','https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=480&h=360&q=80','250 g',19.99,0,50,1,'2026-11-28 20:03:19'),

(2,'Beetroot','https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=480&h=360&q=80','500 g',19.99,0,50,1,'2026-11-28 20:03:19'),

(2,'Mushrooms','https://images.unsplash.com/photo-1504545102780-26774c1bb073?auto=format&fit=crop&w=480&h=360&q=80','250 g punnet',29.99,0,50,1,'2026-11-28 20:03:19'),

(2,'Zucchini','https://images.unsplash.com/photo-1563252722-6434563a985d?auto=format&fit=crop&w=480&h=360&q=80','500 g',24.99,0,40,1,'2026-11-28 20:03:19'),

(2,'Asparagus','https://images.unsplash.com/photo-1515471209610-dae1c92d8777?auto=format&fit=crop&w=480&h=360&q=80','250 g',39.99,0,30,1,'2026-11-28 20:03:19'),

(2,'Kale','https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=480&h=360&q=80','200 g bag',24.99,0,40,1,'2026-11-28 20:03:19'),

(2,'Brussels sprouts','https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?auto=format&fit=crop&w=480&h=360&q=80','250 g',29.99,0,30,1,'2026-11-28 20:03:19'),

(2,'Spring onions','https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=480&h=360&q=80','bunch',14.99,0,50,1,'2026-11-28 20:03:19');

-- =====================================================
-- 4. FAQS
-- =====================================================

CREATE TABLE faqs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    question VARCHAR(200) NOT NULL,
    answer TEXT NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

INSERT INTO faqs (question, answer, sort_order) VALUES

('Where do you deliver?',
'We deliver across Gauteng, the Western Cape and KwaZulu-Natal. Enter your suburb at checkout to see if we reach you.',1),

('How much does delivery cost?',
'Delivery is R35 for orders under R350 and free on orders of R350 or more.',2),

('How fresh is the produce?',
'Farmers harvest it the day before. We pack it in the morning and deliver the same day.',3),

('What if something arrives bruised?',
'Message us within 24 hours with a photo and we will refund the item or send a replacement.',4),

('Which payments do you accept?',
'Card, instant EFT and Capitec Pay. All prices include VAT where it applies.',5);

-- =====================================================
-- 5. USERS
-- =====================================================

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(60) NOT NULL,
    last_name VARCHAR(60) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================
-- 6. CART ITEMS
-- =====================================================

CREATE TABLE cart_items (
    user_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    quantity SMALLINT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, product_id),

    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,

    FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- 7. ORDERS
-- =====================================================

CREATE TABLE orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    suburb VARCHAR(100) NOT NULL,
    subtotal_zar DECIMAL(10,2) NOT NULL,
    delivery_zar DECIMAL(10,2) NOT NULL,
    total_zar DECIMAL(10,2) NOT NULL,

    status ENUM(
        'pending',
        'packing',
        'out_for_delivery',
        'delivered',
        'cancelled'
    ) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP NULL,

    FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_user (user_id, created_at)
) ENGINE=InnoDB;

-- =====================================================
-- 8. ORDER ITEMS
-- =====================================================

CREATE TABLE order_items (
    order_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    quantity SMALLINT UNSIGNED NOT NULL,
    unit_price_zar DECIMAL(10,2) NOT NULL,

    PRIMARY KEY (order_id, product_id),

    FOREIGN KEY (order_id)
        REFERENCES orders(id) ON DELETE CASCADE,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
) ENGINE=InnoDB;

-- =====================================================
-- 9. VERIFICATION
-- =====================================================

SELECT
    c.name AS category,
    COUNT(p.id) AS total_products
FROM categories c
LEFT JOIN products p
    ON p.category_id = c.id
GROUP BY c.id, c.name;

SELECT COUNT(*) AS total_active_products
FROM products
WHERE is_active = 1;

SELECT
    id,
    name,
    price_zar,
    sale_percent,
    stock,
    image_url
FROM products
ORDER BY category_id, id;

SELECT * FROM faqs ORDER BY sort_order;

-- =====================================================
-- END OF FRUTABLE DATABASE SCHEMA
-- =====================================================

