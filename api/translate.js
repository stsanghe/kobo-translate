module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { text, apiKey, model, mode } = req.body || {};
    const finalApiKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!finalApiKey) {
      return res.status(400).json({ error: '未設定 Gemini API Key' });
    }
    if (!text) {
      return res.status(400).json({ error: '未收到需要翻譯嘅文字' });
    }

    const selectedModel = (model || 'gemini-2.5-flash').trim();

    const prompt =
      mode === 'pure'
        ? `你是一位精通英文與繁體中文的翻譯專家。請將以下英文翻譯成自然流暢的「繁體中文白話」，只輸出翻譯結果，不要加任何開場白或額外說明：\n\n${text}`
        : `你是一位精通英文與繁體中文的閱讀助手。請處理以下英文內容，使用自然流暢的「繁體中文白話」回覆，格式嚴格如下：

【白話翻譯】
（寫出自然流暢、符合語境的繁體中文翻譯）

【單字與俚語解析】
- 挑出句子中較難的單字、片語或俚語（若全是極簡單字詞則簡短補充語氣重點）
- 每個項目用「英文：簡潔繁體中文解釋與在此句的用法」格式條列

英文內容：
${text}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      selectedModel
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': finalApiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const msg = (data && data.error && data.error.message) || 'API 呼叫失敗';
      return res.status(response.status).json({ error: msg });
    }

    const result =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;

    return res.status(200).json({ result: result || '未收到翻譯結果' });
  } catch (err) {
    return res.status(500).json({ error: '伺服器錯誤：' + err.message });
  }
};
