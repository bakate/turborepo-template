import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { ConfigService } from "@nestjs/config";
import { LoggerModule as PinoLoggerModule } from "nestjs-pino";

const requestIdHeader = "x-request-id";
// The header comes from the caller and lands in every log line: bound its length and charset to block log injection.
const safeRequestIdPattern = /^[A-Za-z0-9._-]{1,128}$/;

export const LoggerModule = PinoLoggerModule.forRootAsync({
	inject: [ConfigService],
	useFactory: (configService: ConfigService) => {
		const isProduction = configService.get("NODE_ENV") === "production";

		return {
			pinoHttp: {
				level: configService.getOrThrow<string>("LOG_LEVEL"),
				genReqId: (request: IncomingMessage, response: ServerResponse) => {
					const incoming = request.headers[requestIdHeader];
					const requestId =
						typeof incoming === "string" && safeRequestIdPattern.test(incoming)
							? incoming
							: randomUUID();

					response.setHeader(requestIdHeader, requestId);
					return requestId;
				},
				customProps: (request: IncomingMessage) => ({
					requestId: request.id,
				}),
				// Keep one short line per request: no headers (they may hold
				// tokens or cookies, and they bloat the logs).
				serializers: {
					req: (request: { method: string; url: string }) => ({
						method: request.method,
						url: request.url,
					}),
					res: (response: { statusCode: number }) => ({
						statusCode: response.statusCode,
					}),
				},
				autoLogging: {
					ignore: (request: IncomingMessage) =>
						request.url?.startsWith("/api/health") ?? false,
				},
				// Raw JSON in production (for the log platform), readable in dev.
				...(isProduction
					? {}
					: {
							transport: {
								target: "pino-pretty",
								options: { singleLine: true },
							},
						}),
			},
		};
	},
});
