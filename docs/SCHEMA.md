# DD Accessories - Database Schema (PostgreSQL)

All tables use UUID primary keys (`gen_random_uuid()` via `pgcrypto`), `created_at` /
`updated_at` timestamps, and foreign keys with appropriate `ON DELETE` behavior.

## Entity relationships

```
users 1───* addresses
users 1───* orders
users 1───1 carts 1───* cart_items *───1 products
users *───* products   (via wishlists)
categories 1───* products   (self-referencing parent_id for subcategories)
products 1───* product_images
products 1───* reviews *───1 users
orders 1───* order_items *───1 products
orders 1───1 payments
```

## Tables

### users
| column         | type         | notes                                  |
|----------------|--------------|----------------------------------------|
| id             | uuid PK      | default gen_random_uuid()              |
| name           | varchar(120) | not null                               |
| email          | varchar(160) | not null, unique                       |
| password_hash  | varchar(255) | not null (bcrypt)                      |
| phone          | varchar(20)  | nullable                               |
| role           | varchar(20)  | 'customer' \| 'admin', default customer|
| is_active      | boolean      | default true                           |
| created_at/updated_at | timestamptz |                                 |

### addresses
| id uuid PK | user_id FK→users (cascade) | label | line1 | line2 | city | state | postal_code | country | is_default bool | created_at/updated_at |

### categories
| id uuid PK | name | slug (unique) | description | parent_id FK→categories (nullable, set null) | image_url | is_active bool | sort_order int | created_at/updated_at |

### products
| id uuid PK | category_id FK→categories (set null) | name | slug (unique) | description text | sku (unique) | price numeric(10,2) | compare_at_price numeric(10,2) nullable | currency varchar(3) default 'INR' | stock int default 0 | is_active bool | is_featured bool | rating_avg numeric(2,1) default 0 | rating_count int default 0 | attributes jsonb | created_at/updated_at |

Indexes: `slug`, `category_id`, full-text search index on `name || description`.

### product_images
| id uuid PK | product_id FK→products (cascade) | url | alt | is_primary bool | sort_order int |

### carts
| id uuid PK | user_id FK→users (cascade, unique) | created_at/updated_at |

### cart_items
| id uuid PK | cart_id FK→carts (cascade) | product_id FK→products (cascade) | quantity int (>=1) | unit_price numeric(10,2) | UNIQUE(cart_id, product_id) |

### wishlists
| id uuid PK | user_id FK→users (cascade) | product_id FK→products (cascade) | created_at | UNIQUE(user_id, product_id) |

### orders
| id uuid PK | user_id FK→users (set null) | order_number varchar unique | status varchar ('pending','paid','processing','shipped','delivered','cancelled','refunded') | subtotal | discount | shipping_fee | tax | total numeric(10,2) | currency | shipping_address jsonb | billing_address jsonb | notes | placed_at | created_at/updated_at |

### order_items
| id uuid PK | order_id FK→orders (cascade) | product_id FK→products (set null) | product_name (snapshot) | sku | unit_price | quantity | line_total |

### payments
| id uuid PK | order_id FK→orders (cascade, unique) | provider varchar default 'razorpay' | provider_order_id | provider_payment_id | provider_signature | amount | currency | status ('created','authorized','captured','failed','refunded') | raw jsonb | created_at/updated_at |

### reviews
| id uuid PK | product_id FK→products (cascade) | user_id FK→users (cascade) | rating int (1-5) | title | body | is_approved bool | created_at/updated_at | UNIQUE(product_id, user_id) |

### refresh_tokens
| id uuid PK | user_id FK→users (cascade) | token_hash | expires_at | revoked bool | created_at |

## Notes
- `pgcrypto` extension enabled for `gen_random_uuid()`.
- Prices stored as `numeric(10,2)`; monetary math done server-side.
- `attributes` jsonb on products holds flexible specs (color, material, size…).
- Stock decremented atomically within a transaction at order placement.
