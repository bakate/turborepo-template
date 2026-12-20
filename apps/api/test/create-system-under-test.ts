import "reflect-metadata";

import { Test } from "@nestjs/testing";
import type { Pool } from "pg";
import request from "supertest";

import { configureApp } from "#src/app.setup";
import { AppModule } from "#src/modules/app.module";
import { TODOS_CONTROLLER_PATH } from "#src/modules/todos/presentation/http/todo-routes";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database.module";
import { REQUEST_ID_HEADER } from "#src/shared/infrastructure/logging/request-id";
import {
  API_GLOBAL_PREFIX,
  HEALTH_CONTROLLER_PATH,
} from "#src/shared/presentation/api-routes";

const millisecondsPerMinute = 60_000;
const todosRoute = `/${API_GLOBAL_PREFIX}/${TODOS_CONTROLLER_PATH}`;
const healthRoute = `/${API_GLOBAL_PREFIX}/${HEALTH_CONTROLLER_PATH}`;

export async function createSystemUnderTest() {
  let currentTime = new Date("2026-01-05T09:00:00.000Z");
  const clock: Clock = { now: () => new Date(currentTime) };

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(clock)
    .compile();
  const app = moduleRef.createNestApplication({ bufferLogs: true });
  configureApp({ app });
  await app.init();

  const pool = app.get<Pool | null>(DATABASE_POOL);
  await pool?.query("TRUNCATE TABLE todos");

  const http = () => request(app.getHttpServer());

  return {
    persistence: pool === null ? "memory" : "postgres",
    now: () => clock.now(),
    passTime: ({ minutes }: { readonly minutes: number }) => {
      currentTime = new Date(
        currentTime.getTime() + minutes * millisecondsPerMinute,
      );
    },
    createTodo: (body: object) => http().post(todosRoute).send(body),
    listTodos: (query: Readonly<Record<string, number>> = {}) =>
      http().get(todosRoute).query(query),
    completeTodo: (id: string) => http().patch(`${todosRoute}/${id}/complete`),
    sendRawTodo: (rawBody: string) =>
      http()
        .post(todosRoute)
        .set("content-type", "application/json")
        .send(rawBody),
    requestUnknownRoute: () => http().get(`/${API_GLOBAL_PREFIX}/unknown`),
    checkReadiness: () => http().get(healthRoute),
    checkLiveness: ({ requestId }: { readonly requestId?: string } = {}) =>
      requestId === undefined
        ? http().get(`${healthRoute}/live`)
        : http().get(`${healthRoute}/live`).set(REQUEST_ID_HEADER, requestId),
    close: () => app.close(),
  };
}

export type SystemUnderTest = Awaited<ReturnType<typeof createSystemUnderTest>>;
