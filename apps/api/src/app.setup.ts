import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import { Logger } from "nestjs-pino";

import { setupApiDocumentation } from "./shared/presentation/api-documentation";

/**
 * Everything main.ts applies to the Nest app, shared with the e2e tests so
 * they exercise the exact same HTTP pipeline as production.
 */
export function configureApp({
	app,
}: {
	readonly app: INestApplication;
}): void {
	const configService = app.get(ConfigService);

	app.useLogger(app.get(Logger));
	app.use(helmet());
	app.setGlobalPrefix("api");
	app.enableShutdownHooks();
	setupApiDocumentation({ app });

	const allowedOrigin = configService.get<string>("CORS_ORIGIN");

	if (allowedOrigin !== undefined && allowedOrigin.length > 0) {
		app.enableCors({
			origin: allowedOrigin,
		});
	}
}
