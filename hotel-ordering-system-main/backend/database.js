const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "hotel_ordering",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
  // Cloud MySQL (Aiven, TiDB, etc.) needs SSL: set DB_SSL=true
  ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
});

async function initDB() {
  const conn = await pool.getConnection();
  try {
    // menu
    await conn.query(`
      CREATE TABLE IF NOT EXISTS menu (
        id          INT PRIMARY KEY AUTO_INCREMENT,
        category    VARCHAR(50)  NOT NULL,
        name        VARCHAR(100) NOT NULL,
        price       INT          NOT NULL,
        description VARCHAR(255) NOT NULL DEFAULT '',
        img         VARCHAR(500) NOT NULL DEFAULT '',
        available   TINYINT(1)   NOT NULL DEFAULT 1,
        created_at  DATETIME     DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // orders
    await conn.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id          VARCHAR(20)  PRIMARY KEY,
        customer    VARCHAR(100) NOT NULL,
        phone       VARCHAR(15)  NOT NULL DEFAULT '',
        mode        ENUM('dining','parcel') NOT NULL,
        table_no    VARCHAR(10)  NOT NULL DEFAULT '',
        status      ENUM('Order Received','Preparing','Ready','Collected') NOT NULL DEFAULT 'Order Received',
        source      ENUM('guest','staff') NOT NULL DEFAULT 'guest',
        staff_name  VARCHAR(100) NOT NULL DEFAULT '',
        sub         INT          NOT NULL,
        gst         INT          NOT NULL,
        total       INT          NOT NULL,
        created_at  DATETIME     DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // order items
    await conn.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id       INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(20)  NOT NULL,
        item_id  INT          NOT NULL,
        name     VARCHAR(100) NOT NULL,
        price    INT          NOT NULL,
        qty      INT          NOT NULL,
        img      VARCHAR(500) NOT NULL DEFAULT '',
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      )
    `);

    // order counter
    await conn.query(`
      CREATE TABLE IF NOT EXISTS order_counter (
        id    INT PRIMARY KEY DEFAULT 1,
        value INT NOT NULL DEFAULT 1000
      )
    `);
    await conn.query(
      `INSERT IGNORE INTO order_counter(id,value) VALUES(1,1000)`,
    );

    // seed menu if empty
    const [rows] = await conn.query("SELECT COUNT(*) AS c FROM menu");
    if (rows[0].c === 0) {
      await conn.query(`
        INSERT INTO menu(id,category,name,price,description,img,available) VALUES
        (1, 'Starters','Paneer Tikka',    220,'Marinated cottage cheese, tandoor grilled',        'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=75',1),
        (2, 'Starters','Chicken 65',       260,'Crispy spiced chicken, curry leaves',              'https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?w=400&q=75',1),
        (3, 'Starters','Veg Spring Roll',  180,'Crispy golden rolls with seasoned vegetables',    'https://images.unsplash.com/photo-1548507007-ea5de2e1b63f?w=400&q=75',1),
        (4, 'Starters','Grilled Fish',     320,'Coastal masala grilled fish, lemon butter',       'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&q=75',1),
        (5, 'Mains',   'Butter Chicken',   380,'Creamy tomato sauce, tandoori chicken',           'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&q=75',1),
        (6, 'Mains',   'Dal Makhani',      280,'Slow-cooked black lentils in butter sauce',       'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=75',1),
        (7, 'Mains',   'Mutton Biryani',   450,'Dum-cooked basmati, tender mutton & saffron',     'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=75',1),
        (8, 'Mains',   'Veg Biryani',      320,'Fragrant basmati layered with vegetables',        'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=75',1),
        (9, 'Mains',   'Palak Paneer',     300,'Spinach gravy with fresh cottage cheese',         'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=75',1),
        (10,'Mains',   'Chettinad Chicken',420,'Bold aromatic Chettinad spice curry',             'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=75',1),
        (11,'Breads',  'Butter Naan',       60,'Leavened flatbread brushed with butter',          'https://images.unsplash.com/photo-1604908177453-7462950a6a3b?w=400&q=75',1),
        (12,'Breads',  'Garlic Naan',       80,'Naan with roasted garlic & coriander',            'https://images.unsplash.com/photo-1601050690117-94f5f7fa8c35?w=400&q=75',1),
        (13,'Breads',  'Kerala Parotta',    50,'Flaky layered flatbread from Kerala',             'https://images.unsplash.com/photo-1567337710282-00832b415979?w=400&q=75',1),
        (14,'Beverages','Mango Lassi',     120,'Alphonso mango, yogurt & cardamom',               'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=400&q=75',1),
        (15,'Beverages','Filter Coffee',    60,'South Indian decoction, frothy milk',             'https://images.unsplash.com/photo-1610889556528-9a770e32642f?w=400&q=75',1),
        (16,'Beverages','Fresh Lime Soda',  80,'Chilled lime, salt or sweet',                     'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=75',1),
        (17,'Desserts', 'Gulab Jamun',     120,'Milk dumplings in rose & cardamom syrup',         'https://images.unsplash.com/photo-1666465048609-23b6a0dc0c6b?w=400&q=75',1),
        (18,'Desserts', 'Rasmalai',        140,'Cottage cheese patties in saffron rabri',         'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&q=75',1),
        (19,'Desserts', 'Ice Cream',       140,'Premium seasonal flavours, two scoops',           'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=400&q=75',1)
      `);
      console.log("✅ Menu seeded with 19 items");
    }
    // staff pins (overrides .env — allows runtime changes)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS staff_pins (
        role    VARCHAR(20) PRIMARY KEY,
        pin     VARCHAR(10) NOT NULL
      )
    `);
    // Seed pins from env if not already in DB
    await conn.query(
      `
      INSERT IGNORE INTO staff_pins(role, pin) VALUES
        ('kitchen', ?), ('service', ?), ('display', ?)
    `,
      [
        process.env.KITCHEN_PIN || "1234",
        process.env.SERVICE_PIN || "1234",
        process.env.DISPLAY_PIN || "1234",
      ],
    );

    // table status tracking
    await conn.query(`
      CREATE TABLE IF NOT EXISTS table_status (
        table_no    VARCHAR(10)  PRIMARY KEY,
        status      ENUM('free','occupied') NOT NULL DEFAULT 'free',
        guest_name  VARCHAR(100) NOT NULL DEFAULT '',
        guest_phone VARCHAR(15)  NOT NULL DEFAULT '',
        occupied_at DATETIME     DEFAULT NULL,
        freed_at    DATETIME     DEFAULT NULL
      )
    `);
    const [trows] = await conn.query("SELECT COUNT(*) AS c FROM table_status");
    if (trows[0].c === 0) {
      const tables = Array.from({ length: 20 }, (_, i) => {
        const t = `T${String(i + 1).padStart(2, "0")}`;
        return `('${t}','free','','',NULL,NULL)`;
      }).join(",");
      await conn.query(
        `INSERT INTO table_status(table_no,status,guest_name,guest_phone,occupied_at,freed_at) VALUES ${tables}`,
      );
      console.log("✅ Tables seeded (T01-T20)");
    }

    console.log("✅ Database ready");
  } finally {
    conn.release();
  }
}

async function generateOrderId() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE order_counter SET value = value + 1 WHERE id = 1");
    const [rows] = await conn.query(
      "SELECT value FROM order_counter WHERE id = 1",
    );
    await conn.commit();
    return `ORD-${rows[0].value}`;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function attachItems(order) {
  if (!order) return null;
  const [items] = await pool.query(
    "SELECT * FROM order_items WHERE order_id = ? ORDER BY id",
    [order.id],
  );
  return { ...order, items };
}

module.exports = { pool, initDB, generateOrderId, attachItems };
