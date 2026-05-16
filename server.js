// server.js - simplified CRUD version
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// MySQL connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'cafe_bar_db'
});

db.connect(err => {
    if (err) {
        console.error('Database connection failed:', err.message);
        process.exit(1);
    }
    console.log('Connected to MySQL database');
});

// GET all products
app.get('/api/products', (req, res) => {
    db.query('SELECT * FROM products', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// POST new order
app.post('/api/orders', (req, res) => {
    const { customer_name, customer_email, payment_method, items } = req.body;

    db.beginTransaction(err => {
        if (err) return res.status(500).json({ error: err.message });

        // Insert customer
        const customerSql = 'INSERT INTO customers (name, email) VALUES (?, ?)';
        db.query(customerSql, [customer_name || 'Walk-in', customer_email || ''], (err, custResult) => {
            if (err) return db.rollback(() => res.status(500).json({ error: err.message }));
            const customerId = custResult.insertId;

            // Calculate total
            let total = 0;
            for (let item of items) total += item.price * item.quantity;

            // Insert order
            const orderSql = 'INSERT INTO orders (customer_id, total_amount, payment_method) VALUES (?, ?, ?)';
            db.query(orderSql, [customerId, total, payment_method], (err, orderResult) => {
                if (err) return db.rollback(() => res.status(500).json({ error: err.message }));
                const orderId = orderResult.insertId;

                // Insert order items
                const itemSql = 'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ?';
                const itemValues = items.map(item => [orderId, item.product_id, item.quantity, item.price]);
                db.query(itemSql, [itemValues], (err) => {
                    if (err) return db.rollback(() => res.status(500).json({ error: err.message }));

                    db.commit(err => {
                        if (err) return db.rollback(() => res.status(500).json({ error: err.message }));
                        res.json({ success: true, order_id: orderId, total: total });
                    });
                });
            });
        });
    });
});

// Serve static frontend (your website files)
app.use(express.static('../'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Products API: http://localhost:${PORT}/api/products`);
});