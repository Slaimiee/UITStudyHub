import { localModel } from "./knowledge";
export function localDraft() {
  return (
    localModel() ?? {
      availability: async () => "available",
      create: async () => ({
        async prompt(prompt: string) {
          try {
            const result = await fetch("http://127.0.0.1:16548/draft", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt }),
              credentials: "omit",
              redirect: "error",
              referrerPolicy: "no-referrer",
              signal: AbortSignal.timeout(305000),
            });
            if (!result.ok) throw Error();
            return (await result.json()).response as string;
          } catch {
            throw Error(
              "Chưa nhận được bản nháp. Mở trợ lý bằng npm run ai:local trên máy đã có Ollama và qwen3.5:4b, rồi thử với ít đoạn hơn.",
            );
          }
        },
        destroy() {},
      }),
    }
  );
}
