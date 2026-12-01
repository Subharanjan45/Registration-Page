# Registration Form – React (JSX) + Node.js/Express + MySQL

Fields: Name, Email, Phone No, Password, Confirm Password.
A second page (**Registered Users**) lists all users in a table with search, filter, sort, edit and delete.
Validation runs on both the front end (React) and back end (Express).
Data is saved in MySQL (passwords are bcrypt-hashed).

## Validation rules
| Field | Rule |
|---|---|
| Name | Must not contain numbers |
| Email | Valid email format (unique in DB) |
| Phone | Exactly 10 digits |
| Password | Min 8 chars, at least one letter, one digit, one special character |
| Confirm Password | Must match Password |

## Setup
1. **Database** – import the SQL file:
   import `Dump20261104/registration_db_users.sql` into MySQL (creates the `users` table)
2. **Backend**
   ```
   cd backend
   cp .env.example .env     # edit DB_PASSWORD
   npm install
   npm start                # http://localhost:5000
   ```
3. **Frontend** (new terminal)
   ```
   cd frontend
   npm install
   npm run dev              # http://localhost:3000
   ```
Open http://localhost:3000, fill the form and submit. Verify with:
`SELECT * FROM registration_db.users;`

## Pages
| URL | Page |
|---|---|
| `http://localhost:3000/#/` | Register form |
| `http://localhost:3000/#/users` | Registered users table |

Users table features: search (name / email / phone), filter by email domain, sort by
registration order / name / email / phone (ascending or descending), Edit (name, email,
phone - password is never editable) and Delete (with confirmation).

## API
| Method | URL | Purpose |
|---|---|---|
| POST | `/api/register` | body: `{ name, email, phone, password, confirmPassword }` -> 201 / 400 / 409 |
| GET | `/api/users` | list all users (password is never returned) |
| PUT | `/api/users/:id` | body: `{ name, email, phone }` -> 200 / 400 / 404 / 409 |
| DELETE | `/api/users/:id` | delete one user -> 200 / 404 |

Note: the backend must run on port 5000 (the Vite proxy in `frontend/vite.config.js` points to it).
