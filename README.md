# Turborepo Template

Un template full-stack Turborepo avec une API Nest.js prête pour la
production (PostgreSQL, migrations, logs structurés, health checks, erreurs
RFC 9457, verrou optimiste, tests e2e), un frontend React/Vite avec des
modèles client et des machines XState rangés par feature, et une chaîne
TypeScript/Biome stricte.

Maintenu par [Bakate](https://github.com/bakate/turborepo-template).

Avant de contribuer, humain ou agent : [`AGENTS.md`](AGENTS.md),
[`CODING_STANDARDS.md`](CODING_STANDARDS.md), [`GLOSSARY.md`](GLOSSARY.md),
[les ADR](docs/adr/README.md) et [la note de sécurité](docs/security.md).

## Stack

- **Monorepo** : Turborepo + workspaces pnpm
- **Backend** : Nest.js, DDD, architecture hexagonale, validation Zod, docs Scalar
- **Base de données** : PostgreSQL 18, Drizzle ORM, migrations SQL (drizzle-kit)
- **Observabilité** : logs structurés pino, propagation du request id, health checks
- **Frontend** : React, Vite, Mantine
- **État applicatif** : machines XState rangées avec leur feature frontend
- **Modèles client** : modèles TypeScript par feature, validés par Zod
- **Qualité** : Biome, Vitest, TypeScript strict, Husky, Commitlint, lint-staged

## Prérequis

- Node.js 26 LTS (`^26.13.0`, voir `.nvmrc`) : l'installation échoue sur
  une autre version (ADR 0001)
- pnpm `>=11`
- Docker (facultatif : seulement pour PostgreSQL)

## Démarrage rapide

```sh
pnpm install
pnpm dev          # repositories en mémoire, sans Docker
```

Avec PostgreSQL :

```sh
cp apps/api/.env.example apps/api/.env   # secrets uniquement
pnpm db:up        # PostgreSQL 18 dans Docker (crée les bases app et app_test)
pnpm db:migrate   # applique les migrations SQL
PERSISTENCE=postgres pnpm dev
```

`PERSISTENCE` choisit explicitement l'adapter de persistance : `memory`
(par défaut en développement et en test) ou `postgres`. En production,
l'API refuse de démarrer sans `PERSISTENCE=postgres` et une `DATABASE_URL`
(ADR 0006).

Vous venez d'un volume PostgreSQL 17 ? Son dossier de données n'est pas
compatible avec PostgreSQL 18 : lancez `docker compose down -v` (les données
locales sont perdues), puis `pnpm db:up` et `pnpm db:migrate`.

URLs locales par défaut :

- API : `http://localhost:3000/api`
- Documentation de l'API : `http://localhost:3000/api/docs`
- OpenAPI JSON : `http://localhost:3000/api/docs/openapi.json`
- Web : `http://localhost:5173`

## Scripts

| Commande                      | Rôle                                                                                                |
| :---------------------------- | :-------------------------------------------------------------------------------------------------- |
| `pnpm dev`                    | Lance les tâches de développement via Turborepo                                                     |
| `pnpm build`                  | Build de toutes les apps et de tous les packages                                                    |
| `pnpm test`                   | Scénarios unitaires de tout le monorepo                                                             |
| `pnpm test:e2e`               | Démarre l'API et la teste en HTTP (en mémoire, ou sur PostgreSQL si `TEST_DATABASE_URL` est défini) |
| `pnpm test:coverage`          | Tests avec couverture, là où elle est configurée                                                    |
| `pnpm db:up` / `pnpm db:down` | Démarre / arrête PostgreSQL (docker-compose)                                                        |
| `pnpm db:generate`            | Génère une migration SQL à partir du schéma Drizzle                                                 |
| `pnpm db:migrate`             | Applique les migrations en attente sur `DATABASE_URL`                                               |
| `pnpm check`                  | Lint et format Biome                                                                                |
| `pnpm typecheck`              | Vérification des types de tout le monorepo                                                          |
| `pnpm generate:api`           | Génère l'OpenAPI JSON et les types de l'API pour le frontend                                        |
| `pnpm check:api-contract`     | Échoue si les artefacts d'API committés sont périmés                                                |
| `pnpm format`                 | Formatage Biome                                                                                     |
| `pnpm clean`                  | Supprime les artefacts de build et les caches                                                       |

Validation recommandée avant un commit :

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Organisation du workspace

```txt
apps/
  api/        API HTTP Nest.js
  web/        Frontend React + Vite

tooling/
  biome-config/    Configuration Biome partagée
  typescript/      Configurations TypeScript partagées
  openapi-codegen/ Génération des types depuis l'OpenAPI, isolée

docs/
  adr/             Décisions d'architecture
  security.md      OWASP Top 10 : couvert, limites connues

docker-compose.yml PostgreSQL pour le développement local et les tests e2e
```

## Architecture backend

L'API vit dans `apps/api` et suit, module par module, un découpage DDD léger
et hexagonal (ADR 0002).

```txt
apps/api/src/modules/todos/
  domain/          Entité, value objects et règles métier
  application/     Use cases et ports
  infrastructure/  Adapters techniques : repositories Drizzle et en mémoire
  presentation/    Controllers HTTP, schémas de requête, problèmes, OpenAPI
  test/            createSystemUnderTest des scénarios de use cases

apps/api/src/shared/
  application/ports/        Clock, IdGenerator
  infrastructure/database/  Pool pg, client Drizzle, index du schéma, migrateur
  infrastructure/logging/   Logger pino et request id
  presentation/             Problem details, filtre d'exceptions, pipe Zod, docs, routes
```

Parcours d'une requête :

```txt
HTTP -> pipe Zod -> Controller -> Use case -> Entité du domaine
                                     |
                              TodoRepository (port)
                                /              \
              DrizzleTodoRepository      InMemoryTodoRepository
                 (PostgreSQL)          (PERSISTENCE=memory, tests)
```

Règles :

- `domain` contient les règles métier, sans aucune dépendance à Nest.
- `application` contient des use cases et des ports en TypeScript simple,
  sans dépendance à Nest ni décorateurs.
- `infrastructure` implémente les ports.
- `presentation` traduit les requêtes et réponses HTTP vers les use cases.
- Les controllers restent fins : ils valident l'entrée, appellent un use
  case et traduisent son résultat.

L'API inclut aujourd'hui :

- Les en-têtes de sécurité Helmet
- Un rate limiting avec `@nestjs/throttler`
- La validation Zod des requêtes (corps, query et paramètres de chemin)
- Des erreurs RFC 9457 `application/problem+json` avec un `type` stable
  (`request/invalid`, `todo/already-completed`…). Une entrée invalide liste
  chaque champ dans `errors[]` (`in`, `pointer`, `code`, `params`) ; chaque
  erreur métier correspond à un problème dans une lookup table par module ;
  une erreur 5xx inattendue est loggée avec sa stack, jamais renvoyée au
  client (ADR 0008, ADR 0009)
- Un verrou optimiste : une colonne `version` fait que deux mises à jour
  concurrentes d'une même todo donnent un succès et un
  `409 todo/concurrent-modification` (ADR 0010)
- La validation de la configuration au démarrage (échec immédiat). Les
  secrets viennent uniquement de l'environnement, les réglages ont leurs
  valeurs par défaut dans le code (ADR 0007)
- PostgreSQL via Drizzle, des migrations SQL versionnées, et un pool de
  connexions fermé à l'arrêt (`SIGTERM`)
- Des logs JSON structurés (pino, lisibles en développement) avec un
  `X-Request-Id` repris de l'appelant s'il est sûr, sinon généré, renvoyé
  dans la réponse et attaché à chaque ligne de log
- `GET /api/health/live` (liveness) et `GET /api/health` (readiness : vérifie
  la base, `503` si elle est indisponible)
- Une pagination (`limit`, `offset`) appuyée sur un index sur `created_at`
- Une documentation d'API Scalar

Endpoints d'exemple :

| Méthode | Chemin                         | Résultat                                                                                    |
| :------ | :----------------------------- | :------------------------------------------------------------------------------------------ |
| `POST`  | `/api/todos`                   | `201`, ou `400 request/invalid`                                                             |
| `GET`   | `/api/todos?limit=20&offset=0` | `200`, les plus récentes d'abord                                                            |
| `PATCH` | `/api/todos/:id/complete`      | `200`, `404 todo/not-found`, `409 todo/already-completed` ou `todo/concurrent-modification` |
| `GET`   | `/api/health`                  | `200 {"status":"ok","database":"up"}` ou `503 server/unavailable`                           |

### Ajouter un module

La recette pas à pas est dans [`AGENTS.md`](AGENTS.md). En résumé :

1. `domain/` : une entité avec une factory (`create`), une réhydratation
   (`restore`) et des méthodes métier qui renvoient un `Result` au lieu de
   lever une exception. Un concept qu'une primitive rendrait flou reçoit un
   schéma Zod brandé (`todoTitleSchema`, ADR 0005).
2. `application/` : un port (type `XRepository` + token d'injection) et une
   classe par use case, en TypeScript simple, avec ses dépendances passées
   en un seul objet. L'heure et les ids viennent des ports partagés `Clock`
   et `IdGenerator`.
3. `infrastructure/` : une table Drizzle (`x.table.ts`, exportée depuis
   `shared/infrastructure/database/schema.ts`), un repository Drizzle et un
   repository en mémoire, avec la même sémantique.
4. `presentation/` : schémas Zod, controller, une table de problèmes par
   code d'erreur (`satisfies Record<ErrorCode, Problem>`), OpenAPI.
5. `pnpm db:generate --name add_x && pnpm db:migrate`, puis
   `pnpm generate:api`.
6. Des scénarios `Given …, when …, then …` via le
   `test/create-system-under-test.ts` du module, et des scénarios HTTP via
   `apps/api/test/create-system-under-test.ts` (ADR 0011).
7. Les imports qui sortent de leur dossier passent par `#src/*`, jamais par
   `../` (ADR 0004).

## Base de données

- Le schéma est en TypeScript (`*.table.ts`), les migrations sont en SQL dans
  `apps/api/drizzle`, relues et committées comme du code.
- `pnpm db:generate --name <changement>` compare le schéma et écrit une
  migration ; `pnpm db:migrate` l'applique. En production, lancez
  `pnpm --filter api db:migrate:prod` (compilé, sans dépendance de dev) comme
  étape de release, avant de démarrer la nouvelle version.
- Les repositories traduisent les lignes en entités du domaine
  (`Todo.restore`) : les types Drizzle ne sortent jamais de l'infrastructure.
- `add` insère ; `update` exécute `UPDATE ... WHERE id = $1 AND version = $2`
  et incrémente la version : une écriture périmée échoue au lieu d'écraser.

Format d'une erreur :

```json
{
  "type": "request/invalid",
  "title": "The request is invalid.",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "errors": [
    {
      "in": "body",
      "pointer": "/title",
      "code": "too_long",
      "params": { "maximum": 120 }
    }
  ]
}
```

Codes de champ : `required`, `invalid_type`, `too_short`, `too_long`,
`too_small`, `too_large`, `invalid_format`, `invalid_value`,
`unrecognized_key`, `invalid`. Le client traduit `code` et `params` en son
propre message ; `title` et `detail` sont en anglais, pour le débogage.

Secrets, lus uniquement depuis l'environnement (`apps/api/.env` en local, le
coffre à secrets de la plateforme en production), sans valeur par défaut :

| Variable            | Rôle                                                       |
| :------------------ | :--------------------------------------------------------- |
| `DATABASE_URL`      | URL PostgreSQL, obligatoire si `PERSISTENCE=postgres`      |
| `TEST_DATABASE_URL` | Base utilisée par `pnpm test:e2e` (ses tables sont vidées) |

Réglages, avec leurs valeurs par défaut dans
`apps/api/src/config/app.config.ts` ; n'en définissez un que si un
déploiement a besoin d'une autre valeur :

| Variable                | Défaut        | Rôle                                               |
| :---------------------- | :------------ | :------------------------------------------------- |
| `NODE_ENV`              | `development` | `development`, `test` ou `production`              |
| `PORT`                  | `3000`        | Port HTTP de l'API                                 |
| `LOG_LEVEL`             | `info`        | Niveau pino (`debug`, `info`, `warn`, `silent`…)   |
| `PERSISTENCE`           | `memory`      | `memory` ou `postgres` (obligatoire en production) |
| `DATABASE_POOL_MAX`     | `10`          | Nombre maximal de connexions du pool pg            |
| `CORS_ORIGIN`           | non défini    | Origine CORS autorisée                             |
| `API_RATE_LIMIT_TTL_MS` | `60000`       | Fenêtre du rate limit, en millisecondes            |
| `API_RATE_LIMIT_LIMIT`  | `100`         | Nombre maximal de requêtes par fenêtre             |

## Architecture frontend

Le frontend vit dans `apps/web`. React se charge surtout de composer l'UI.
Les workflows frontend sont rangés avec la feature qui les possède.

```txt
apps/web/src/
  features/
    todos/
      application/    Machines XState et ports, indépendants du framework
      infrastructure/ Adapters navigateur et gateways HTTP
      model/          Modèles client et validation des réponses
      *.ts            Hooks React qui relient l'UI aux machines
  main.tsx            Composition de l'application
```

Le serveur de dev Vite redirige `/api` vers `http://localhost:3000` : le
web appelle l'API avec des URLs relatives.

## Génération du contrat d'API

L'API possède le contrat HTTP. `pnpm generate:api` produit :

- `apps/api/openapi/openapi.json`, directement depuis l'application Nest
- `apps/web/src/generated/api/types.gen.ts`, depuis ce document OpenAPI local

Les types générés sont utilisés directement par la gateway HTTP de la
feature. Les réponses passent quand même par le parser Zod de la feature,
parce que des types TypeScript ne valident pas un JSON non fiable.

Le générateur est isolé dans `tooling/openapi-codegen`, avec sa propre
version de TypeScript : sa dépendance à l'API du compilateur ne contraint
pas la version des applications. Les fichiers générés ne se modifient pas à
la main.

## Modèles frontend

`apps/web/src/features/todos/model` contient la représentation client des
todos et le parsing Zod utilisé aux frontières HTTP. Il est volontairement
séparé de l'entité du domaine backend.

Responsabilités :

- Identifiants brandés
- Validation des entités et value objects
- Validation à l'exécution des données distantes
- Tests du modèle client

N'importez ni React, ni Nest, ni client HTTP, ni API navigateur, ni client
de base de données dans le modèle.

## Couche application frontend

`apps/web/src/features/todos/application` contient les workflows de la
feature todos, indépendants du framework. Ils s'appuient aujourd'hui sur des
machines XState.

Les hooks React importent leurs machines directement depuis la feature :

```ts
import { createTodoMachine } from "./application/machines/create-todo.machine";
import { todoListMachine } from "./application/machines/todo-list.machine";
```

Machines et ports restent indépendants de React et des API navigateur. Pas
de fichier barrel `index.ts` : des imports de module explicites.

### Gateways

Une gateway est un port applicatif : elle décrit ce dont l'application a
besoin du monde extérieur sans savoir comment c'est implémenté.

```txt
Machine XState
  -> port TodoGateway
    -> adapter TodoHttpGateway dans apps/web
```

- `TodoGateway` : le contrat applicatif
- `TodoHttpGateway` : l'implémentation HTTP navigateur, avec `fetch`

Les workflows restent réutilisables si l'UI passe de React à un autre
framework.

## Tests

Les tests sont des scénarios de comportement nommés
`Given …, when …, then …`, observés à travers une couture publique
(ADR 0011).

Pyramide de l'API :

- **Use cases** (`src/**/*.test.ts`) : via le `createSystemUnderTest` du
  module (vrai `InMemoryTodoRepository`, `Clock` contrôlable, `IdGenerator`
  séquentiel). Pas de mock.
- **HTTP** (`apps/api/test/*.e2e.test.ts`) : l'application Nest complète
  (le même pipeline que `main.ts`, via `configureApp`), appelée en HTTP avec
  supertest, horloge substituée. En mémoire par défaut, sur PostgreSQL quand
  `TEST_DATABASE_URL` est défini (la CI le fait avec un service Postgres).
  Ces tests ne lisent jamais `DATABASE_URL` : ils ne peuvent pas effacer vos
  données de développement.

Côté web, `@faker-js/faker` génère des données de test ; gardez des
assertions déterministes en stockant les valeurs générées dans des
constantes locales. Quand un type du modèle client est brandé, construisez
les fixtures avec son parser plutôt qu'avec un cast.

## Style de code

Les règles sont dans [`CODING_STANDARDS.md`](CODING_STANDARDS.md).

## Outillage

Biome est le formateur et le linter. VS Code doit utiliser l'extension Biome
comme formateur par défaut de ce workspace. Prettier et ESLint ne font pas
partie de la chaîne de formatage.

La configuration partagée vit dans `tooling/biome-config` et est reprise par
les fichiers `biome.json` de chaque workspace.

## Hooks Git et CI

| Moment       | Vérification                                          |
| :----------- | :---------------------------------------------------- |
| `pre-commit` | Biome sur les fichiers indexés (lint-staged)          |
| `commit-msg` | Message de commit (Commitlint)                        |
| `pre-push`   | Typecheck et tests unitaires, avec le cache Turborepo |
| Pull request | Titre de la PR (Commitlint) et toute la CI            |

Les messages de commit et les titres de PR suivent Conventional Commits, avec
un sujet en minuscules. Le scope est facultatif ; les valeurs admises sont
dans `commitlint.config.js` :

```txt
feat(api): add todo deletion
fix(web): handle an invalid todo gateway response
```

GitHub Actions tourne sur chaque pull request et sur `main`/`staging` :
Biome, typecheck, tests unitaires, migrations et tests e2e sur un service
PostgreSQL, build, et vérification du contrat d'API. Le jeton de la CI est
limité à `contents: read`.

## Cache distant

Le cache distant de Turborepo s'active au besoin :

```sh
npx turbo login
npx turbo link
```

## Liens utiles

- [Turborepo](https://turbo.build/repo/docs)
- [Nest.js](https://docs.nestjs.com/)
- [Drizzle](https://orm.drizzle.team/)
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)
- [XState](https://stately.ai/docs/xstate)
- [Mantine](https://mantine.dev/)
- [Biome](https://biomejs.dev/)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)
