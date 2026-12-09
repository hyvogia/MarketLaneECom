# MarketLane

MarketLane is a full-stack digital storefront for PC games and software, featuring role-based authentication for buyers, sellers, and administrators, a searchable catalog, credit-based checkout, digital library order tracking, and seller/admin management portals.

## Requirements

<details>
<summary>Use Case</summary>

![Use Case](./01%20UseCase.png)

</details>

<details>
<summary>User Story Board</summary>

![User Story Board](./02%20UserStoryBoard.jpeg)

</details>

[Requirement Statements](./04%20ReqStatements.md)

## System Design

<details>
<summary>System Context</summary>

![System Context](./05%20SystemContext.png)

</details>

<details>
<summary>Component Diagram</summary>

![Component Diagram](./06%20ComponentDiagram.png)

</details>

<details>
<summary>Container Diagram</summary>

![Container Diagram](./07%20ContainerDiagram.png)

</details>

<details>
<summary>Class Diagram</summary>

![Class Diagram](./08%20ClassDiagram.png)

</details>

<details>
<summary>Sequence Diagram</summary>

![Sequence Diagram](./09%20SequenceDiagram.png)

</details>

## Members

**Hy Vo:** Project Owner

## Local Testing Instructions

Prerequisites: Java 21, Node.js 22.12 or later with npm, and a PostgreSQL database (local PostgreSQL or Supabase).

1. Create `backend/.env` with your database and JWT configuration:

   ```dotenv
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=marketlane_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_SSLMODE=prefer
   JWT_SECRET=your-256-bit-or-longer-secret-key
   JWT_EXPIRATION_MS=86400000
   ```

2. Start the backend (macOS/Linux):

   ```bash
   cd backend
   sh ./mvnw spring-boot:run
   ```

   The backend runs at `http://localhost:8080`.

3. In a new terminal, install dependencies and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open the URL printed by Vite, usually `http://localhost:5173`.

## Usage

https://youtu.be/p7IM0t6uTSQ

## Core Features

- Role-based registration and login (`ROLE_USER`, `ROLE_SELLER`, `ROLE_ADMIN`) with JWT authentication
- Searchable digital catalog with category filters and product detail pages
- Shopping cart, credit-balance checkout, and digital order library
- Seller dashboard for adding/updating listings, managing stock, and fulfilling orders
- Admin portal for managing users (create, activate/deactivate, assign roles, delete), moderating products, and viewing analytics

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router, Bootstrap 5, Axios
- **Backend:** Java 21, Spring Boot 4, Spring Security, JWT, Spring Data JPA / Hibernate
- **Database:** PostgreSQL

## Contribution

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

Please make sure to update tests as appropriate.
