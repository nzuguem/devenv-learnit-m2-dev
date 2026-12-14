import { users } from './database';

const findUser = (id: string) => users.find(user => user.id === id);

export const resolvers = {
    Query: {
        user: (_parent: unknown, args: { id: string }) => findUser(args.id),
        users: () => users,
    },

    User: {
        // 🔑 Résolution d'entité.
        // Quand un autre subgraph renvoie un User (ex. Product.seller), il ne connaît
        // que sa clé. Le gateway nous envoie alors cette « référence »
        // { __typename: 'User', id: 'u1' } et nous renvoyons le User complet.
        __resolveReference: (reference: { id: string }) => findUser(reference.id),
    },
};
