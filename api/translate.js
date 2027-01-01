export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { text, mode, model } = req.body || {};
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: '伺服器未設定 Gemini API Key' });
  }
  if (!text) {
    return res.status(400).json({ error: '缺少要翻譯嘅文字' });
  }

  const useModel = (model || 'gemini-3.5-flash-lite').trim();

  const prompt =
    mode === 'pure'
      ? `請將以下內容翻譯成自然流暢嘅繁體中文白話，只輸出翻譯結果，唔好加多餘說明：\n\n${text}`
      : `你係一位為香港讀者服務嘅翻譯助手。請用繁體中文白話處理以下內容，並用簡潔易讀格式回覆（唔好用複雜 Markdown 表格）：\n1. 【翻譯】：自然流暢嘅繁體中文白話翻譯。\n2. 【單字／俚語解釋】：列出重點單字、片語或俚語（如有），解釋意思同用法；如果只係普通字句就簡短補充重點詞彙。\n\n原文：\n${text}`;

  const generationConfig = {
    temperature: 0.3,
    maxOutputTokens: 2048
  };

  if (useModel.startsWith('gemini-4')) {
    generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(useModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || `Gemini API 錯誤 (${response.status})`
      });
    }

    const result = data?.candidates?.[0]?.content?.parts?.[0]?.text || '無翻譯結果';
    return res.status(200).json({ result });
  } catch (err) {
    return res.status(500).json({ error: err.message || '伺服器連線失敗' });
  }
}
