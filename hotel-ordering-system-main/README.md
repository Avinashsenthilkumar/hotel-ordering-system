# 🏨 The Grand Thanjavur — Hotel Ordering System v2
### React + Node.js + MySQL · Full Stack

---

## What's New in v2

| Feature | v1 | v2 |
|---------|----|----|
| Guest entry | Role selection screen | QR URL per table (`/table/T01`) |
| Table selection | Guest picks table | Auto-set from QR URL |
| "Order More" | Might re-ask table | Same table locked — no re-selection |
| Admin panel | ❌ | ✅ Add/edit/delete/toggle menu items |
| Role screen | Guest + Kitchen + Service | Admin + Kitchen + Service (no Guest) |
| Routing | Single page state | React Router — proper URLs |

---

## URL Structure

| URL | Who uses it | How |
|-----|-------------|-----|
| `/table/T01` | Guest at Table 1 | Print QR code pointing here |
| `/table/T05` | Guest at Table 5 | Each table gets its own QR |
| `/staff` | All staff | Bookmark or pin on staff devices |
| `/staff/admin` | Admin | Menu & order management |
| `/staff/kitchen` | Kitchen | Live order updates |
| `/staff/service` | Waiters | Serve ready orders, place on behalf |

---

## Setup

### 1. MySQL — Create database
Run in MySQL Workbench:
```sql
CREATE DATABASE IF NOT EXISTS hotel_ordering;
```

### 2. Set password in backend/.env
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=hotel_ordering
PORT=5000

ADMIN_PIN=9999
KITCHEN_PIN=1234
SERVICE_PIN=1234
```

### 3. Install & run
```bash
# Install all
npm run install:all

# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm start
```

---

## Staff PINs

| Role    | PIN  |
|---------|------|
| Admin   | 9999 |
| Kitchen | 1234 |
| Service | 1234 |

Change PINs in `backend/.env`

---

## Generating QR Codes for Tables

Use any free QR generator (e.g. https://qr.io) and generate one for each table URL:

```
Table 1  → http://YOUR_IP:3000/table/T01
Table 2  → http://YOUR_IP:3000/table/T02
...
Table 20 → http://YOUR_IP:3000/table/T20
```

To find your IP on Windows: open CMD and run `ipconfig` → look for IPv4 Address.

---

## Admin Features
- View all menu items with availability toggle
- Edit name, price, description, image URL
- Add new items (any category)
- Delete items
- View all orders with status, guest info, total

## Guest Flow
1. Scan QR at table → Register (name + phone)
2. Browse menu → add items → cart bar
3. Choose Dine In (table auto-set) or Parcel
4. Place order → get Booking ID
5. Track live status (polls every 3s)
6. "Order More" → back to same table, table stays locked
