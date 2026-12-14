// Observabilité (OpenTelemetry) : chargée AVANT le serveur via `node -r ./telemetry`.
// Elle n'est pas nécessaire pour comprendre la fédération, c'est un bonus :
// dans Grafana (http://localhost:3000 → Explore → Tempo), on voit une requête
// traverser le gateway puis chaque subgraph.
//
// Active uniquement si OTEL_EXPORTER_OTLP_ENDPOINT est défini.
// Le nom du service est lu dans OTEL_SERVICE_NAME.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { GraphQLInstrumentation } from '@opentelemetry/instrumentation-graphql';

if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    const sdk = new NodeSDK({
        traceExporter: new OTLPTraceExporter(),
        instrumentations: [
            // On ignore les healthchecks Docker (GET /health toutes les 2 s)
            new HttpInstrumentation({ ignoreIncomingRequestHook: request => request.url === '/health' }),
            // Un span par resolver écrit à la main (pas pour les champs triviaux comme
            // User.email), et un seul span par champ pour tous les éléments d'une liste.
            new GraphQLInstrumentation({ ignoreTrivialResolveSpans: true, mergeItems: true }),
        ],
    });
    sdk.start();
    process.on('SIGTERM', () => sdk.shutdown().finally(() => process.exit(0)));
}
