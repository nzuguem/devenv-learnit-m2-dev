import { Review, reviews } from './database';

// Ce que le gateway nous envoie pour une entité étrangère : juste sa clé.
type EntityRef = { id: string };

const reviewsOfProduct = (productId: string) => reviews.filter(review => review.productId === productId);
const reviewsByAuthor = (authorId: string) => reviews.filter(review => review.authorId === authorId);

const average = (ratings: number[]) =>
    ratings.length === 0 ? null : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;

export const resolvers = {
    Query: {
        reviews: () => reviews,
    },

    Mutation: {
        createReview: (_parent: unknown, args: { input: Omit<Review, 'id'> }) => {
            const review: Review = { id: `r${reviews.length + 1}`, ...args.input };
            reviews.push(review);
            return review;
        },
    },

    Review: {
        // ➡️ Références vers des entités d'autres subgraphs : on ne renvoie que la clé,
        // le gateway complète avec users (author) et products (product).
        author: (review: Review) => ({ __typename: 'User', id: review.authorId }),
        product: (review: Review) => ({ __typename: 'Product', id: review.productId }),
    },

    // ➕ Champs ajoutés aux entités étrangères.
    // Pas de __resolveReference ici : on ne possède pas ces données, donc la
    // référence { __typename, id } envoyée par le gateway sert directement de parent.
    User: {
        reviews: (user: EntityRef) => reviewsByAuthor(user.id),
        averageRatingGiven: (user: EntityRef) => average(reviewsByAuthor(user.id).map(review => review.rating)),
    },

    Product: {
        reviews: (product: EntityRef) => reviewsOfProduct(product.id),
        averageRating: (product: EntityRef) => average(reviewsOfProduct(product.id).map(review => review.rating)),
        reviewCount: (product: EntityRef) => reviewsOfProduct(product.id).length,
    },
};
