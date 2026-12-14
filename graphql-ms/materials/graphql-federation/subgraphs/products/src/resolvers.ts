import { Product, products } from './database';

const findProduct = (id: string) => products.find(product => product.id === id);

export const resolvers = {
    Query: {
        product: (_parent: unknown, args: { id: string }) => findProduct(args.id),
        products: () => products,
    },

    Product: {
        // 🔑 Résolution d'entité : le gateway nous envoie { __typename: 'Product', id }
        // (par exemple depuis Review.product) et nous renvoyons le Product complet.
        __resolveReference: (reference: { id: string }) => findProduct(reference.id),

        // ➡️ Référence vers une entité d'un autre subgraph.
        // On ne connaît que l'id du vendeur : on renvoie une référence et c'est le
        // gateway qui demandera le reste (fullName, email…) au subgraph users.
        seller: (product: Product) => ({ __typename: 'User', id: product.sellerId }),
    },

    User: {
        // ➕ Champ ajouté à une entité étrangère.
        // Pas de __resolveReference pour User ici : `user` n'est PAS un User complet,
        // c'est la référence { __typename, id } envoyée par le gateway.
        // L'id suffit pour trouver ses produits.
        products: (user: { id: string }) => products.filter(product => product.sellerId === user.id),
    },
};
