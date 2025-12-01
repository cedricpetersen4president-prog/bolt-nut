/******************************************************************************
 * NEW CART LOGIC (using localStorage)
 *****************************************************************************/

/**
 * Retrieves the cart from localStorage.
 * @returns {Array} An array of cart items.
 */
function getCart() {
    return JSON.parse(localStorage.getItem('theThoughtfulShopCart')) || [];
}

/**
 * Saves the cart to localStorage.
 * @param {Array} cart - The cart array to save.
 */
function saveCart(cart) {
    localStorage.setItem('theThoughtfulShopCart', JSON.stringify(cart));
}

/**
 * Updates the visibility of the cart indicator dot.
 */
function updateCartIndicator() {
    const indicator = document.getElementById('cart-indicator-dot');
    const cart = getCart();
    
    if (indicator) {
        // Show if cart has items, hide if empty
        indicator.classList.toggle('visible', cart.length > 0);
    }
}

/**
 * Adds an item to the cart.
 * @param {string} id - The product ID (or name).
 * @param {string} name - The product name.
 * @param {number} price - The product price.
 * @param {number} quantity - The quantity.
 */
function addItemToCart(id, name, price, quantity) {
    let cart = getCart();
    
    // Check if item already exists
    const existingItemIndex = cart.findIndex(item => item.id === id);
    
    if (existingItemIndex > -1) {
        // Update quantity
        cart[existingItemIndex].quantity += quantity;
    } else {
        // Add new item
        cart.push({ id, name, price, quantity });
    }
    
    saveCart(cart);
    updateCartIndicator();
}

/**
 * Shows a custom toast notification
 * @param {string} message - The message to display.
 */
function showToast(message) {
    // Remove any existing toast
    const oldToast = document.querySelector('.toast-notification');
    if (oldToast) {
        oldToast.remove();
    }

    // Create the new toast element
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.textContent = message;
    document.body.appendChild(toast);

    // Animate in
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    // Animate out after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        
        // Remove from DOM after transition finishes
        toast.addEventListener('transitionend', () => {
            toast.remove();
        }, { once: true });

    }, 3000);
}

/**
 * Updates the totals on the cart page.
 */
function updateCartTotals() {
    const cartItems = document.querySelectorAll('.cart-item');
    let subtotal = 0;
    const shipping = 15.00; // Fixed shipping
    const taxRate = 0.08; // 8% tax

    let newCart = []; // To resync localStorage

    cartItems.forEach(item => {
        const priceInput = item.querySelector('.quantity-input');
        const price = parseFloat(priceInput.dataset.price);
        const quantity = parseInt(priceInput.value);
        const total = price * quantity;
        
        // Find product name and id from the item
        const productName = item.querySelector('.cart-item-name').textContent;
        const productId = item.querySelector('.cart-item-name').dataset.id; // We'll add this dataset to cart.html

        item.querySelector('.item-total').textContent = `$${total.toFixed(2)}`;
        subtotal += total;

        // Add to our new cart array for resyncing
        newCart.push({ id: productId, name: productName, price: price, quantity: quantity });
    });

    const tax = subtotal * taxRate;
    const total = subtotal + shipping + tax;

    // Check if elements exist before updating
    const subtotalEl = document.getElementById('cart-subtotal');
    const shippingEl = document.getElementById('cart-shipping');
    const taxEl = document.getElementById('cart-tax');
    const totalEl = document.getElementById('cart-total');

    if(subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if(shippingEl) shippingEl.textContent = `$${shipping.toFixed(2)}`;
    if(taxEl) taxEl.textContent = `$${tax.toFixed(2)}`;
    if(totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    // Resync localStorage with what's on the page
    saveCart(newCart);
    updateCartIndicator();

    // Show/hide empty cart message
    const emptyCartMessage = document.getElementById('empty-cart-message');
    const orderSummary = document.querySelector('.lg\\:w-1\\/3'); // Finds the order summary
    if (emptyCartMessage) {
        if (cartItems.length === 0) {
            emptyCartMessage.classList.remove('hidden');
            if(orderSummary) orderSummary.classList.add('hidden'); // Hide summary if cart is empty
        } else {
            emptyCartMessage.classList.add('hidden');
            if(orderSummary) orderSummary.classList.remove('hidden');
        }
    }
}


// --- Wait for the DOM to be ready ---
document.addEventListener("DOMContentLoaded", () => {
    
    // --- Load cart & update indicator on every page load ---
    updateCartIndicator();

    // --- Mobile Menu Toggle ---
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
            const isExpanded = !mobileMenu.classList.contains('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', isExpanded);
        });
    }

    // --- Add to Cart Notification (Global) ---
    const cartButtons = document.querySelectorAll('.add-to-cart-btn:not(#add-to-cart-pdp)');
    cartButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            event.preventDefault(); // Stop if it's a link
            
            const productCard = button.closest('.product-card');
            if (productCard) {
                const productTitleEl = productCard.querySelector('.product-title');
                const productPriceEl = productCard.querySelector('.product-price');
                
                if (productTitleEl && productPriceEl) {
                    const title = productTitleEl.textContent;
                    const price = parseFloat(productPriceEl.textContent.replace('$', ''));
                    
                    addItemToCart(title, title, price, 1); // Using title as ID for simplicity
                    showToast(`${title} added to cart!`);
                } else {
                    const title = productTitleEl ? productTitleEl.textContent : 'Item';
                    addItemToCart(title, title, 0, 1);
                    showToast(`${title} added to cart!`);
                }
            }
        });
    });


    // --- Product Detail Page (PDP) Logic ---
    const mainImage = document.getElementById('main-product-image');
    const thumbnails = document.querySelectorAll('.gallery-thumbnail');
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanels = document.querySelectorAll('.tab-panel');
    const pdpAddToCartBtn = document.getElementById('add-to-cart-pdp');
    const pdpProductName = document.getElementById('product-name');
    const pdpProductPriceEl = document.querySelector('.text-4xl.font-bold.text-secondary.my-6'); // Grabbing the price
    const pdpQuantityInput = document.getElementById('product-quantity');

    // PDP: Image Gallery
    if (mainImage && thumbnails.length > 0) {
        thumbnails.forEach(thumb => {
            thumb.addEventListener('click', () => {
                mainImage.src = thumb.src;
                thumbnails.forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
            });
        });
    }

    // PDP: Tabs
    if (tabButtons.length > 0 && tabPanels.length > 0) {
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.dataset.tab;

                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanels.forEach(panel => panel.classList.remove('active'));

                button.classList.add('active');
                document.getElementById(targetTab).classList.add('active');
            });
        });
    }
    
    // PDP: Add to Cart button
    if (pdpAddToCartBtn && pdpProductName && pdpProductPriceEl && pdpQuantityInput) {
        pdpAddToCartBtn.addEventListener('click', () => {
            const productName = pdpProductName.textContent;
            const quantity = parseInt(pdpQuantityInput.value);
            const price = parseFloat(pdpProductPriceEl.textContent.replace('$', ''));
            
            addItemToCart(productName, productName, price, quantity); // Use name as ID
            showToast(`${quantity} x ${productName} added to cart!`);
        });
    }

    // --- Quantity Input Logic (Global: Used on PDP & Cart) ---
    const quantityWrappers = document.querySelectorAll('.quantity-input-wrapper');
    quantityWrappers.forEach(wrapper => {
        const input = wrapper.querySelector('.quantity-input');
        const minusBtn = wrapper.querySelector('.quantity-minus');
        const plusBtn = wrapper.querySelector('.quantity-plus');

        if (!input || !minusBtn || !plusBtn) return;

        minusBtn.addEventListener('click', () => {
            let currentValue = parseInt(input.value);
            if (currentValue > 1) {
                input.value = currentValue - 1;
                input.dispatchEvent(new Event('change'));
            }
        });

        plusBtn.addEventListener('click', () => {
            let currentValue = parseInt(input.value);
            input.value = currentValue + 1;
            input.dispatchEvent(new Event('change'));
        });

        input.addEventListener('change', () => {
            if (parseInt(input.value) < 1) {
                input.value = 1;
            }
            if (input.dataset.price) {
                updateCartTotals();
            }
        });
    });

    // --- Cart Page: Remove & Update Logic ---
    const cartContainer = document.getElementById('cart-items-container');
    if (cartContainer) {
        // Initial calculation on load
        updateCartTotals();

        cartContainer.addEventListener('click', (event) => {
            if (event.target.classList.contains('remove-item')) {
                event.preventDefault();
                const cartItem = event.target.closest('.cart-item');
                cartItem.remove();
                updateCartTotals(); 
                showToast("Item removed from cart.");
            }
        });
    }

    // --- Stripe Checkout Button (Cart Page) ---
    const checkoutButton = document.getElementById('checkout-button');
    if (checkoutButton) {
        checkoutButton.addEventListener('click', () => {
            console.log("Proceeding to checkout...");
            showToast("Redirecting to secure payment portal...");
        });
    }


    // --- Product Filter Logic (Static Version) ---
    const filterButtons = document.querySelectorAll('.filter-btn');
    const productGrid = document.getElementById('product-grid');
    const activeFiltersBar = document.getElementById('active-filters-bar');
    const activeFiltersList = document.getElementById('active-filters-list');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const noResultsMessage = document.getElementById('no-results-message');

    if (productGrid && activeFiltersBar) {
        
        let activeFilters = {
            category: 'all',
            price: 'all'
        };

        const applyFilters = () => {
            let productsFound = 0;
            const allProducts = productGrid.querySelectorAll('.product-card');

            allProducts.forEach(product => {
                const category = product.dataset.category;
                const price = parseFloat(product.dataset.price);

                const categoryMatch = (activeFilters.category === 'all' || activeFilters.category === category);

                const [min, max] = activeFilters.price.split('-').map(Number);
                const priceMatch = (activeFilters.price === 'all' || (price >= min && price <= (max || 99999))); // Handle '100+'

                if (categoryMatch && priceMatch) {
                    product.classList.remove('hidden');
                    productsFound++;
                } else {
                    product.classList.add('hidden');
                }
            });

            if (noResultsMessage) {
                noResultsMessage.classList.toggle('hidden', productsFound > 0);
            }
        };

        const updateActiveFiltersUI = () => {
            activeFiltersList.innerHTML = ''; 
            let hasFilters = false;

            filterButtons.forEach(btn => {
                const group = btn.dataset.group; 
                const value = btn.dataset.value;
                btn.classList.toggle('active', activeFilters[group] === value);
            });

            if (activeFilters.category !== 'all') {
                const text = document.querySelector(`.filter-btn[data-value="${activeFilters.category}"]`).textContent;
                activeFiltersList.appendChild(createFilterPill(text, 'category'));
                hasFilters = true;
            }

            if (activeFilters.price !== 'all') {
                const text = document.querySelector(`.filter-btn[data-value="${activeFilters.price}"]`).textContent;
                activeFiltersList.appendChild(createFilterPill(text, 'price'));
                hasFilters = true;
            }

            activeFiltersBar.classList.toggle('filter-bar-hidden', !hasFilters);
        };

        const createFilterPill = (text, group) => {
            const pill = document.createElement('span');
            pill.className = 'filter-pill';
            pill.innerHTML = `
                ${text}
                <button class="filter-pill-remove" data-group="${group}">&times;</button>
            `;
            return pill;
        };

        filterButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const group = button.dataset.group; 
                const value = button.dataset.value; 
                
                activeFilters[group] = value;
                
                updateActiveFiltersUI();
                applyFilters();
            });
        });

        activeFiltersList.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-pill-remove')) {
                const group = e.target.dataset.group;
                
                activeFilters[group] = 'all';
                
                updateActiveFiltersUI();
                applyFilters();
            }
        });

        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', (e) => {
                e.preventDefault();
                activeFilters.category = 'all';
                activeFilters.price = 'all';
                updateActiveFiltersUI();
                applyFilters();
            });
        }
        
        // Also link the "clear filters" button on the no-results message
        const clearFiltersBtnEmpty = document.getElementById('clear-filters-btn-empty');
         if (clearFiltersBtnEmpty) {
            clearFiltersBtnEmpty.addEventListener('click', (e) => {
                e.preventDefault();
                activeFilters.category = 'all';
                activeFilters.price = 'all';
                updateActiveFiltersUI();
                applyFilters();
            });
        }
    } 

}); // --- END OF DOMContentLoaded ---