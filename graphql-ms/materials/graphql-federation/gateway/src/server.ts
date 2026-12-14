import { writeFileSync } from 'node:fs';
import { ApolloGateway, IntrospectAndCompose } from '@apollo/gateway';
import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';

const PORT = Number(process.env.PORT ?? 4000);

// Les 3 subgraphs que le gateway fédère (surchargés par compose.yml en Docker)
const subgraphs = [
    { name: 'users', url: process.env.USERS_URL ?? 'http://localhost:4001/graphql' },
    { name: 'products', url: process.env.PRODUCTS_URL ?? 'http://localhost:4002/graphql' },
    { name: 'reviews', url: process.env.REVIEWS_URL ?? 'http://localhost:4003/graphql' },
];

const gateway = new ApolloGateway({
    // Au démarrage, le gateway demande son SDL à chaque subgraph (query `_service { sdl }`)
    // puis les COMPOSE en un seul schéma : le supergraph.
    // ⚠️ Pratique en cours/dev. En production, on compose à l'avance (rover / Apollo Router).
    supergraphSdl: new IntrospectAndCompose({ subgraphs }),

    // Affiche dans la console le QUERY PLAN de chaque requête :
    // quels subgraphs sont appelés, dans quel ordre, avec quelles références.
    debug: true,
});

// Pour la démo : on écrit le supergraph composé dans un fichier pour pouvoir le lire.
gateway.onSchemaLoadOrUpdate(({ coreSupergraphSdl }) => {
    if (process.env.NODE_ENV !== 'production') {
        writeFileSync('supergraph.graphql', coreSupergraphSdl);
    }
});

// Le gateway est un serveur GraphQL comme un autre : Apollo Server lui délègue
// le schéma et l'exécution des requêtes.
const server = new ApolloServer({ gateway });

startStandaloneServer(server, { listen: { port: PORT } }).then(({ url }) => {
    console.info(`🚪 Gateway         : ${url}`);
});
