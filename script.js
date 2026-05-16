// script.js - simplified DBMS frontend
let cart = [];

async function loadProducts() {
    try {
        const res = await fetch('http://localhost:5000/api/products');
        const products = await res.json();
        const container = document.getElementById('menu-container');
        if (!container) return;
        container.innerHTML = '';
        
        products.forEach(product => {
            const article = document.createElement('article');
            article.className = 'menu-item';
            const imgFile = product.image_name || 'coffee cup.jpeg';
            article.innerHTML = `
                <img src="images/${imgFile}" alt="${product.product_name}">
                <div class="menu-item-body">
                    <h3>${product.product_name}</h3>
                    <p>${product.description || ''}</p>
                    <span class="price">৳${product.price}</span>
                    <button class="add-to-cart" data-id="${product.product_id}" data-name="${product.product_name}" data-price="${product.price}">Add to Cart</button>
                </div>
            `;
            container.appendChild(article);
        });
        
        document.querySelectorAll('.add-to-cart').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id);
                const name = btn.dataset.name;
                const price = parseFloat(btn.dataset.price);
                addToCart(id, name, price);
            });
        });
    } catch (err) {
        console.error(err);
        document.getElementById('menu-container').innerHTML = '<p>Menu not available. Is backend running?</p>';
    }
}

function addToCart(id, name, price) {
    const existing = cart.find(item => item.id === id);
    if (existing) existing.quantity++;
    else cart.push({ id, name, price, quantity: 1 });
    updateCartUI();
}

function removeFromCart(id) {
    const index = cart.findIndex(item => item.id === id);
    if (index !== -1) {
        if (cart[index].quantity > 1) cart[index].quantity--;
        else cart.splice(index, 1);
        updateCartUI();
    }
}

function updateCartUI() {
    const container = document.getElementById('cart-items-list');
    const totalSpan = document.getElementById('cart-total');
    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = '<p>Cart is empty</p>';
        if (totalSpan) totalSpan.innerText = '0';
        return;
    }
    let html = '';
    let total = 0;
    cart.forEach(item => {
        total += item.price * item.quantity;
        html += `
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; align-items: center;">
                <span>${item.name} x${item.quantity}</span>
                <span>৳${item.price * item.quantity}</span>
                <button data-id="${item.id}" class="cart-remove" style="background:#a35b2a; color:white; border:none; border-radius:50%; width:24px; height:24px; cursor:pointer;">−</button>
            </div>
        `;
    });
    container.innerHTML = html;
    if (totalSpan) totalSpan.innerText = total;
    
    document.querySelectorAll('.cart-remove').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.dataset.id);
            removeFromCart(id);
        });
    });
}

async function placeOrder() {
    if (cart.length === 0) {
        alert('Your cart is empty.');
        return;
    }
    const customer_name = prompt('Enter your name (optional)') || 'Walk-in';
    const customer_email = prompt('Enter your email (optional)') || '';
    const payment_method = confirm('Pay with Card? (OK=Card, Cancel=Cash)') ? 'Card' : 'Cash';
    
    const orderData = {
        customer_name: customer_name,
        customer_email: customer_email,
        payment_method: payment_method,
        items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity,
            price: item.price
        }))
    };
    
    try {
        const res = await fetch('http://localhost:5000/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        const data = await res.json();
        if (data.success) {
            alert(`Order placed! Order ID: ${data.order_id}, Total: ৳${data.total}`);
            cart = [];
            updateCartUI();
        } else {
            alert('Order failed: ' + data.error);
        }
    } catch (err) {
        alert('Cannot reach backend. Make sure server is running on port 5000.');
    }
}

// Existing UI code (mobile menu, smooth scroll, year)
document.addEventListener('DOMContentLoaded', () => {
    // Mobile menu toggle
    const toggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    if (toggle && navMenu) {
        toggle.addEventListener('click', () => navMenu.classList.toggle('show'));
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => navMenu.classList.remove('show'));
        });
    }
    // Smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', e => {
            const href = link.getAttribute('href');
            if (href && href.length > 1) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
    // Footer year
    const yearSpan = document.getElementById('year');
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();
    
    loadProducts();
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) checkoutBtn.addEventListener('click', placeOrder);
});