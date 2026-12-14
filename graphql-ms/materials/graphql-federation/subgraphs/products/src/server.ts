import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { buildSubgraphSchema } from '@apollo/subgraph';
import { useEngine } from '@envelop/core';
import { execute, parse } from 'graphql';
import { createYoga } from 'graphql-yoga';
import { resolvers } from './resolvers';

const PORT = Number(process.env.PORT ?? 4002);

// buildSubgraphSchema (et non makeExecutableSchema) ajoute au schéma ce dont le
// gateway a besoin : Query._service (SDL du subgraph) et Query._entities (références).
const typeDefs = parse(readFileSync(join(__dirname, 'schema.graphql'), 'utf-8'));
const schema = buildSubgraphSchema([{ typeDefs, resolvers }]);

const yoga = createYoga({
    schema,
    graphiql: { title: 'Subgraph products' },
    // Exécute les requêtes avec `execute` de graphql-js (et non l'exécuteur interne de
    // Yoga) : c'est lui qu'OpenTelemetry instrumente → un span par resolver (telemetry.ts).
    plugins: [useEngine({ execute })],
});

createServer(yoga).listen(PORT, () => {
    console.info(`📦 Subgraph products: http://localhost:${PORT}/graphql`);
});
