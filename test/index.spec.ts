import {
	env,
	createExecutionContext,
	waitOnExecutionContext,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe("Telegram webhook worker", () => {
	it("responds Ok to non-POST requests", async () => {
		const request = new IncomingRequest("http://example.com");
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);
		expect(await response.text()).toMatchInlineSnapshot(`"Ok"`);
	});

	it("ignores Telegram updates without text", async () => {
		const request = new IncomingRequest("http://example.com", {
			method: "POST",
			body: JSON.stringify({
				update_id: 1,
				message: {
					message_id: 1,
					date: 1,
					chat: { id: 123, type: "private" },
				},
			}),
		});
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);
		expect(await response.text()).toMatchInlineSnapshot(`"Ok"`);
	});
});
