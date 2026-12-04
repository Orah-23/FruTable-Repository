# Frutable

Frutable is a web-based e-commerce platform that makes buying fresh fruit and vegetables online easier and more convenient. Customers can browse products, create an account, sign in, place orders and follow the progress of their deliveries. Admin can add new products, change order delivery status, remove users and check business revenue. All prices are in South African rand (ZAR).

The goal is a simple, accessible and user-friendly shopping experience on phones, tablets and laptops.

## Features

- **Product browsing:** search, filter by category (fruit or vegetables) and sort by price.
- **Exclusive sales:** discounted products with a countdown to midnight.
- **User accounts:** register with first name, last name, email and password, then sign in and out.
- **Saved cart:** each signed-in user's cart is stored in the database and is there again after signing back in.
- **Online ordering:** place an order with a delivery suburb. Free delivery over R350, otherwise R35.
- **Order history and tracking:** view past orders and follow their progress from placed to packing, out for delivery and delivered.
- **FAQ and About sections:** the questions and answers are loaded from the database.
- **Admin functionality:** an owner can manage orders, users and products.
- **Shop dashboard:** an owner overview with sales and recent orders (currently sample figures).
- **Responsive interface:** layouts for phones, tablets and laptops.
- **Real product photos:** downloaded once and served from the project itself.

## Technologies Used

| Technology | Purpose |
| --- | --- |
| React 18 (loaded from a CDN, with htm) | Frontend user interface |
| HTML5 and CSS3 | Page structure, styling and layout |
| JavaScript | Application logic |
| Node.js and Express | Backend server and REST API |
| MySQL or MariaDB | Database for products, FAQs, users, carts and orders |
| mysql2 | Database driver |
| bcryptjs | Password hashing |
| jsonwebtoken | Sign-in sessions |
| dotenv | Environment variables |

## Project Structure

```text
frutable/
├── public/
│   ├── index.html        # Whole frontend (React app, styles and scripts)
│   ├── modals/
│   │    ├── admin.js     # Admin
│   │    ├── auth.js
│   │    └── orders.js
│   └── img/              # Product photos (created by fetch-images.js)
├── server.js             # Express server and API
├── fetch-images.js       # Downloads product photos and links them in the database
├── schema.sql            # Database, tables and starter data
├── package.json
├── package-lock.json
├── .env                  # Your private settings (never commit this)
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Orah-23/FruTable-Repository.git
cd FruTable-Repository
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the database

Make sure MySQL or MariaDB is running, then load the schema. It creates the `frutable` database, its tables, the products and the FAQs.

```bash
mysql -u root -p < schema.sql
```

On MariaDB you can use `mariadb` instead of `mysql`. If you already have an older `frutable` database, drop it first with `DROP DATABASE frutable;`. This deletes its data.

### 4. Configure environment variables

Create a `.env` file in the project's root folder:

```text
DB_HOST=localhost
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=frutable
PORT=3000
JWT_SECRET=a-long-random-string-of-16-or-more-characters
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

**Important:** never upload your `.env` file to GitHub. It contains credentials. Make sure `.gitignore` lists `.env` and `node_modules/`.

### 5. Download the product photos

```bash
node fetch-images.js
```

This downloads photos from Wikimedia Commons into `public/img/`, updates the database to use them and saves the photographers and licences in `public/img/credits.json`. Check each licence and give credit where it requires it before publishing the site. You can also put your own photos in `public/img/` and point a product at one:

```sql
UPDATE products SET image_url = '/img/apples.jpg' WHERE name = 'Gala apples';
```

### 6. Start the application

```bash
npm start
```

Open http://localhost:3000 in your browser.

## Running on Android (Termux)

```bash
pkg install nodejs mariadb
mysqld_safe &
```

Then follow the steps above. The database stops when Termux is closed, so run `mysqld_safe &` again at the start of each session, before `npm start`.

## Managing Orders

Orders do not move forward on their own. Update an order's status in the database and the customer sees the new progress under **My orders**:

```sql
UPDATE orders SET status = 'packing' WHERE id = 1;
UPDATE orders SET status = 'out_for_delivery' WHERE id = 1;
UPDATE orders SET status = 'delivered', delivered_at = NOW() WHERE id = 1;
```

Valid statuses are `pending`, `packing`, `out_for_delivery`, `delivered` and `cancelled`.

## Security

- Passwords are hashed with bcrypt and never stored as plain text.
- Sign-in uses a signed token in an HttpOnly cookie.
- Database queries use parameters to prevent SQL injection.
- Prices, delivery fees and stock are calculated on the server, not trusted from the browser.
- Settings and credentials live in `.env`, which is kept out of version control.

## Future Improvements

- Add login attempt limiting and email verification.
- Add online payments and order confirmation emails.
- Add product ratings, reviews and a wishlist.

---

Frutable: bringing fresh fruit and vegetables closer to you.
