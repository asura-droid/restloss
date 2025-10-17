// src/lib/ai-service.ts
export interface AIResponse {
  success: boolean;
  data?: string;
  error?: string;
}

class AIService {
  private apiKey: string;
  private endpoint: string;
  private model: string;

  constructor() {
    // 🔥 Hardcode your Hugging Face API key here (create one at https://huggingface.co/settings/tokens)
    this.apiKey = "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";
    this.endpoint = "https://api-inference.huggingface.co/models/";
    this.model = "HuggingFaceH4/zephyr-7b-beta"; // free and solid
  }

  private createDataSummary(data: any[], filename: string): string {
    if (!data || data.length === 0) {
      return `No data found in file: ${filename}`;
    }
    const sample = data.slice(0, 5);
    const columns = Object.keys(sample[0] || {});
    return `Filename: ${filename}\nRows: ${data.length}\nColumns: ${columns.join(", ")}\n\nSample:\n${JSON.stringify(sample, null, 2)}`;
  }

  async streamChatResponse(
    userMessage: string,
    dataContext: any[],
    filename: string,
    onChunk: (text: string) => void
  ): Promise<AIResponse> {
    try {
      const dataSummary = this.createDataSummary(dataContext, filename);
      const prompt = `
You are DataMind AI, a professional data analyst. Analyze datasets, detect issues, and give insights.
Dataset summary:
${dataSummary}

User: ${userMessage}
`;

      const resp = await fetch(this.endpoint + this.model, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { max_new_tokens: 350, temperature: 0.7 },
        }),
      });

      const json = await resp.json();

      const text =
        json?.[0]?.generated_text ||
        json?.generated_text ||
        JSON.stringify(json, null, 2);

      // mimic streaming by sending chunks with small delays
      for (let i = 0; i < text.length; i += 20) {
        await new Promise((r) => setTimeout(r, 10));
        onChunk(text.slice(i, i + 20));
      }

      return { success: true, data: text };
    } catch (err: any) {
      console.error("AI error:", err);
      return { success: false, error: err.message };
    }
  }
}

export const aiService = new AIService();
