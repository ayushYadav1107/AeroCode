// Groq's chat completions endpoint is OpenAI-compatible, so this is a plain
// fetch rather than a dependency. Free tier: https://console.groq.com/keys
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b"
const TIMEOUT_MS = Number(process.env.GROQ_TIMEOUT_MS) || 30_000

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string }
type Options = { temperature?: number; maxTokens?: number }

/** These messages are written for the person using the app, so routes can show them as they are. */
export class AIError extends Error {}

async function request(messages: ChatMessage[], options: Options, stream: boolean): Promise<Response> {
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
        console.error("GROQ_API_KEY is not set. Get a free key at https://console.groq.com/keys")
        throw new AIError("The AI isn't set up on this server.")
    }

    let response: Response
    try {
        response = await fetch(GROQ_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: GROQ_MODEL,
                messages,
                temperature: options.temperature ?? 0.7,
                max_tokens: options.maxTokens ?? 1000,
                stream,
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
    } catch (error) {
        console.error("Groq request failed:", error)
        throw new AIError("The AI took too long to answer. Try again.")
    }

    if (!response.ok) {
        console.error("Groq API error:", response.status, await response.text())
        throw new AIError(
            response.status === 429
                ? "The AI is busy right now. Wait a moment and try again."
                : "The AI couldn't answer. Try again in a moment.",
        )
    }
    return response
}

export async function groqChat(messages: ChatMessage[], options: Options = {}): Promise<string> {
    const response = await request(messages, options, false)
    const data = await response.json()
    const content = data.choices?.[0]?.message?.content
    if (!content) throw new AIError("The AI sent back an empty answer. Try again.")
    return content.trim()
}

/** Yields the answer piece by piece as it is written. */
export async function* groqStream(messages: ChatMessage[], options: Options = {}): AsyncGenerator<string> {
    const response = await request(messages, options, true)
    yield* readEvents(response.body!)
}

/** Reads server-sent events. One can be split across chunks, so keep the unfinished line. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
    let rest = ""
    for await (const chunk of body.pipeThrough(new TextDecoderStream() as never) as unknown as AsyncIterable<string>) {
        const lines = (rest + chunk).split("\n")
        rest = lines.pop()!
        for (const line of lines) {
            const data = line.startsWith("data:") ? line.slice(5).trim() : ""
            if (!data || data === "[DONE]") continue
            const text = JSON.parse(data).choices?.[0]?.delta?.content
            if (text) yield text
        }
    }
}
