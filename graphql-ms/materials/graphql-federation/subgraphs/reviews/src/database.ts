// Données en mémoire du subgraph reviews.
// productId et authorId pointent vers des entités d'AUTRES subgraphs (products, users).

export interface Review {
    id: string;
    productId: string;
    authorId: string;
    rating: number;
    title: string;
    body: string;
}

export const reviews: Review[] = [
    { id: 'r1', productId: 'p1', authorId: 'u2', rating: 5, title: 'Great keyboard!', body: 'Very comfortable for long typing sessions.' },
    { id: 'r2', productId: 'p1', authorId: 'u3', rating: 4, title: 'Good value', body: 'Works well, minor connectivity issues occasionally.' },
    { id: 'r3', productId: 'p2', authorId: 'u2', rating: 5, title: 'Life changer', body: 'My back feels so much better now.' },
    { id: 'r4', productId: 'p3', authorId: 'u1', rating: 4, title: 'Solid build', body: 'Holds my monitors securely. Easy to adjust.' },
];
