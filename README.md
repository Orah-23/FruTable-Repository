FruTable

FruTable is a web-based e-commerce platform designed to make buying fresh fruits and vegetables online easier and more convenient. The platform allows users to browse available products, create accounts, log in, place orders, and track their purchases.

The website aims to provide a simple, accessible, and user-friendly online shopping experience.

Features

- Product Browsing: Explore available fruits and vegetables.
- User Registration: Create an account using the sign-up functionality.
- User Authentication: Securely log in to an existing account.
- Online Ordering: Select products and place orders online.
- Order Management: View order history and check previously placed orders.
- Responsive Interface: Enjoy a user-friendly interface across different screen sizes.
- Database Integration: Store and manage product, customer, and order information.

Technologies Used

Technology| Purpose
React| Frontend user interface
HTML5| Website structure
CSS3| Styling and layout
JavaScript| Application functionality
Node.js| Backend runtime environment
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

1. Clone the Repository

git clone https://github.com/Orah-23/FruTable-Repository.git

2. Navigate to the Project Directory

cd FruTable-Repository

3. Install Dependencies

npm install

4. Configure Environment Variables

Create a ".env" file in the project's root directory and configure the required environment variables, such as database credentials and application settings.

Important: Never upload your ".env" file to GitHub, as it may contain sensitive information and credentials.

5. Configure the Database

Use the provided "schema.sql" file to create the required database and tables.

Make sure your database server is running and that the database connection settings are correctly configured in your ".env" file.

6. Start the Application

npm start

Refer to "package.json" for the available scripts if the start command is different.

Core Functionality

FruTable allows customers to:

1. Browse available fruits and vegetables.
2. Register new accounts.
3. Log in securely to their accounts.
4. Select products and place orders.
5. View their order history and track previously placed orders.

Security

- Environment variables are used to manage application configuration.
- Sensitive configuration files are excluded from version control.
- User authentication functionality is implemented.
- Database credentials are kept separate from the application source code.

Future Improvements

- Replace hardcoded data with dynamically retrieved database records.
- Implement administrative functionality for managing products, users, and orders.
- Expand order management capabilities.
- Improve the overall shopping experience with additional features.

---

FruTable – Bringing fresh fruits and vegetables closer to you.
