import "reflect-metadata";

import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { Logger } from "nestjs-pino";

import { configureApp } from "./app.setup";
import { AppModule } from "./modules/app.module";

async function bootstrap(): Promise<void> {
	// Buffer the startup logs until the pino logger is plugged in.
	const app = await NestFactory.create(AppModule, { bufferLogs: true });
	const port = app.get(ConfigService).getOrThrow<number>("PORT");

	configureApp({ app });
	await app.listen(port);

	app.get(Logger).log(`API listening on http://localhost:${port}/api`);
}

void bootstrap();
