import { TelegramRequest } from './interfaces/telegram';
import { generateBurgerShopAnswer } from './groq-handler';

const TELEGRAM_SEND_MESSAGE_URL = (token: string) => `https://api.telegram.org/bot${token}/sendMessage`;

const FALLBACK_MESSAGE = 'Perdon, ahora no pude procesar tu consulta. Escribime de nuevo en un ratito y te ayudo con menu, horarios, pedidos o delivery.';

async function sendTelegramMessage(botToken: string, chatId: number, text: string) {
	const response = await fetch(TELEGRAM_SEND_MESSAGE_URL(botToken), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			chat_id: chatId,
			text,
		}),
	});

	if (!response.ok) throw new Error(`Telegram sendMessage failed with status ${response.status}`);

	const result = (await response.json()) as { ok?: boolean };
	if (!result.ok) throw new Error('Telegram sendMessage returned ok=false');
}

export default {
	async fetch(request, env) {
		if (request.method !== 'POST') return new Response('Ok');

		let payload: TelegramRequest;
		try {
			payload = (await request.json()) as TelegramRequest;
		} catch (error) {
			return new Response('Ok');
		}

		const msg = payload.message;
		const text = msg?.text;
		const chatId = msg?.chat.id;
		if (!text || !chatId) return new Response('Ok');

		let answer = FALLBACK_MESSAGE;
		try {
			answer = await generateBurgerShopAnswer(env.GROQ_API_KEY, text);
		} catch (error) {
			console.error('groq_answer_failed', error instanceof Error ? error.name : 'unknown error');
		}

		try {
			await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, chatId, answer);
		} catch (error) {
			console.error('telegram_send_failed', error instanceof Error ? error.name : 'unknown error');
		}

		return new Response('Ok');
	},
} satisfies ExportedHandler<Env>;
