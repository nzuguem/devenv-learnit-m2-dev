# 🧩 GraphQL Federation — démo

Une boutique découpée en **3 microservices GraphQL** (les *subgraphs*), réunis derrière **un seul point d'entrée** (le *gateway*).
Le client interroge un schéma unique et ne sait pas quel service répond à quel champ.

```text
                          ┌────────────────────────┐
   client ── /graphql ──► │  gateway  :4000        │  compose les 3 schémas en un "supergraph"
                          │  (Apollo Gateway)      │  et découpe chaque requête (query plan)
                          └───┬────────┬────────┬──┘
                              │        │        │
                     ┌────────▼──┐ ┌───▼──────┐ ┌▼─────────┐
                     │ users     │ │ products │ │ reviews  │   subgraphs (Yoga + @apollo/subgraph)
                     │ :4001     │ │ :4002    │ │ :4003    │   chacun a ses propres données
                     └───────────┘ └──────────┘ └──────────┘

                     Grafana :3000 : traces OpenTelemetry (bonus)
```

## 🗂️ Qui possède quoi ?

C'est **le** point clé de la fédération : chaque type a un subgraph propriétaire, et les autres subgraphs peuvent l'**enrichir** avec leurs propres champs.

| Type | Propriétaire (champs) | Enrichi par |
|---|---|---|
| `User` (entité, `@key(fields: "id")`) | **users** : `id`, `fullName`, `email` | **products** : `products` · **reviews** : `reviews`, `averageRatingGiven` |
| `Product` (entité, `@key(fields: "id")`) | **products** : `id`, `name`, `price`, `seller` | **reviews** : `reviews`, `averageRating`, `reviewCount` |
| `Review` (type simple) | **reviews** : `id`, `rating`, `title`, `body`, `author`, `product` | — |

## 📖 Vocabulaire

| Terme | Où le voir | En une phrase |
|---|---|---|
| **Subgraph** | `subgraphs/*` | Un serveur GraphQL normal, construit avec `buildSubgraphSchema`. |
| **Entité** / `@key` | `schema.graphql` | Un type partagé entre subgraphs, identifié par sa clé (`id`). |
| **Référence** | `Product.seller` dans `products/src/resolvers.ts` | On ne connaît que la clé : on renvoie `{ __typename: 'User', id }`. |
| `__resolveReference` | `users/src/resolvers.ts` | Le propriétaire transforme une référence en objet complet. |
| `_entities` | opération 05 | Query ajoutée automatiquement, utilisée par le gateway pour résoudre les références. |
| **Supergraph** | `gateway/supergraph.graphql` (généré) | Le schéma composé à partir des 3 subgraphs. |
| **Query plan** | logs du gateway | Le découpage d'une requête : quel subgraph est appelé, dans quel ordre. |

## 🧰 Le projet

Chaque subgraph a la même structure :

| Fichier | Rôle |
|---|---|
| `src/schema.graphql` | Le SDL : ce que le subgraph possède et ce qu'il étend (voir l'en-tête du fichier) |
| `src/database.ts` | Les données en mémoire et leurs types |
| `src/resolvers.ts` | Les resolvers. Les patterns de fédération sont annotés 🔑 ➡️ ➕ |
| `src/server.ts` | `buildSubgraphSchema` + serveur Yoga. `useEngine({ execute })` fait exécuter les requêtes par graphql-js, que l'instrumentation sait tracer |
| `src/telemetry.ts` | OpenTelemetry, chargé à part (`node -r`). Il crée un span par resolver. Pas utile pour comprendre la fédération. |

Le gateway tient dans `gateway/src/server.ts`. Les opérations de la démo sont dans `gateway/operations/`.

## 🚀 Lancer

**Option A, tout dans Docker** (le plus simple) :

```bash
mise run docker:up          # ou : docker buildx bake --load && docker compose up
```

Les 4 images partagent un seul `Dockerfile`. `docker-bake.hcl` génère une cible par service avec une matrice (contexte + port). `docker buildx bake users --load` reconstruit un seul service.

**Option B, en local** (4 terminaux, les subgraphs **avant** le gateway) :

```bash
mise run install
mise run dev:users          # terminal 1
mise run dev:products       # terminal 2
mise run dev:reviews        # terminal 3
mise run dev:gateway        # terminal 4
mise run grafana            # optionnel, pour les traces
```

| URL | Quoi |
|---|---|
| http://localhost:4000 | Gateway (Apollo Sandbox) |
| http://localhost:4001/graphql · 4002 · 4003 | Les subgraphs (GraphiQL) |
| http://localhost:3000 | Grafana → *Explore* → *Tempo* |

## 🎬 Scénario de démo

Copiez chaque opération de `gateway/operations/` dans l'IDE du gateway. Gardez les **logs du gateway** sous les yeux : il affiche le `QueryPlan` de chaque requête.

| # | Opération | Subgraphs | À observer |
|---|---|---|---|
| 1 | `01-users.graphql` | users | Un seul `Fetch(service: "users")`. Le gateway se contente de relayer. |
| 2 | `02-products-with-seller.graphql` | products → users | `Sequence` : products renvoie `seller { __typename id }`, puis `Flatten` + `Fetch(users)` complète `fullName`. |
| 3 | `03-user-profile.graphql` (variables `{ "userId": "u1" }`) | les 3 | Une requête client, plusieurs appels internes. Repérez les `Parallel` et l'aller-retour reviews → products pour `product.name`. |
| 4 | `04-create-review.graphql` | reviews → users + products | La mutation est exécutée par reviews, la réponse est complétée par les autres. Relancez la 3 : la nouvelle note est prise en compte. |
| 5 | `05-entities-direct.graphql` **sur http://localhost:4002/graphql** | products seul | Ce que le gateway envoie vraiment : `_entities(representations: [...])`. Rien de magique, c'est du GraphQL. |

Pour aller jusqu'au bout :

- **Le supergraph** : en local, ouvrez `gateway/supergraph.graphql`, généré au démarrage du gateway. Les directives `@join__type(graph: USERS, key: "id")` et `@join__field(graph: REVIEWS)` disent au gateway où trouver chaque champ.
- **Les traces** : dans Grafana → *Explore* → *Tempo* → *Search*, ouvrez la trace `gateway POST` de la requête 3. On y lit le query plan exécuté, jusqu'aux resolvers :

```text
[gateway]  gateway.request
             gateway.plan                                       ← calcul du query plan
             gateway.execute
               gateway.fetch ─► [users]    query UserProfile__users__0
                                             graphql.resolve user
               gateway.fetch ─► [reviews]  query UserProfile__reviews__1
                                             graphql.resolve _entities             ← __resolveReference / références
                                               graphql.resolve _entities.*.reviews
                                               graphql.resolve _entities.*.averageRatingGiven
               gateway.fetch ─► [products] query UserProfile__products__3
                                             graphql.resolve _entities.*.products
               …
```

  Seuls les resolvers écrits à la main ont un span : les champs triviaux comme `email` n'en ont pas. Un `*` dans le chemin regroupe tous les éléments d'une liste. Au démarrage, quelques traces `graphql.parseSchema` et `POST` correspondent à la lecture des SDL et à la composition du supergraph.

## 🧪 Questions à se poser

- Pourquoi `Review` n'a-t-il **pas** de `@key` ? Que faudrait-il ajouter pour qu'un autre subgraph puisse renvoyer un `Review` ?
- Dans `reviews`, pourquoi `User` et `Product` n'ont-ils pas de `__resolveReference` ?
- Arrêtez le subgraph reviews et relancez la requête 3. Que renvoie le gateway ? Et si on redémarre le gateway ?

## 🔭 Pour aller plus loin

- `@shareable` : un champ résolu par plusieurs subgraphs.
- `@external` + `@requires` : un champ calculé à partir d'un champ d'un autre subgraph (ex. frais de port selon `price`).
- `@provides` : éviter un appel quand un subgraph connaît déjà certains champs d'une entité.
- **En production**, on ne compose pas au démarrage (`IntrospectAndCompose`). On compose à l'avance avec `rover supergraph compose`, et on sert le supergraph avec **Apollo Router**.
