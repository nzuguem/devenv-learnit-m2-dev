// Données en mémoire du subgraph products.
// sellerId pointe vers un User… qui vit dans un AUTRE subgraph (users).

export interface Product {
    id: string;
    name: string;
    price: number;
    sellerId: string;
}

export const products: Product[] = [
    { id: 'p1', name: 'Wireless Keyboard', price: 79.99, sellerId: 'u1' },
    { id: 'p2', name: 'Standing Desk', price: 449.99, sellerId: 'u1' },
    { id: 'p3', name: 'Monitor Arm', price: 129.99, sellerId: 'u2' },
    { id: 'p4', name: 'Desk Lamp', price: 45.99, sellerId: 'u3' },
];
