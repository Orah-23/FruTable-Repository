FruTable

FruTable is a web-based e-commerce platform designed for selling fresh fruits and vegetables online. The platform provides users with a convenient way to explore available products, create accounts, place orders, and track their orders.

The website focuses on providing a simple and user-friendly online shopping experience.

Features

- Product Browsing: Explore available fruits and vegetables.
- User Registration: Create an account using the signup functionality.
- User Authentication: Securely log in to an existing account.
- Online Ordering: Select products and place orders.
- Order Management: View and check previously placed orders.
- Responsive Interface: User-friendly website interface.
- Database Integration: Store and manage product and order information.

Technologies Used

Technology| Purpose
React| Frontend user interface
HTML5| Website structure
CSS3| Styling and layout
JavaScript| Application functionality
Node.js| Backend runtime
SQL| Database structure and management

Project Structure

frutable/
│
├── public/
│   ├── index.html
│   ├── js/
│   │   ├── app.js
│   │   └── modals/
│   │       ├── auth.js
│   │       └── orders.js
│   └── styles/
│       └── style.css
│
├── package.json
├── package-lock.json
├── server.js
├── schema.sql
├── .gitignore
└── README.md

Installation and Setup

1. Clone the repository

git clone https://github.com/Orah-23/FruTable-Repository.git

2. Navigate to the project directory

cd FruTable-Repository

3. Install dependencies

npm install

4. Configure environment variables

Create a ".env" file in the project root and configure the required environment variables.

Do not upload your ".env" file to GitHub because it may contain sensitive credentials.

5. Configure the database

Use the provided "schema.sql" file to create the required database tables.

6. Start the application

npm start

Check "package.json" for the available scripts if your start command is different.

Core Functionality

FruTable allows customers to:

1. Browse available fruits and vegetables.
2. Register a new account.
3. Log in to their accounts.
4. Place orders for available products.
5. Access their order history and check their orders.

Security

- Environment variables are used for application configuration.
- Sensitive configuration files are excluded from version control.
- User authentication is supported.

Developer

F.O. Kgatlhanye

- GitHub: "@Orah-23" (https://github.com/Orah-23)
- Project: "FruTable Repository" (https://github.com/Orah-23/FruTable-Repository)

---

FruTable – Bringing fresh fruits and vegetables closer to you.
