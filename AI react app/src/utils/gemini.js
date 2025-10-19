// Utility to call Gemini-like API and parse social post outputs into a canonical structure
export async function generateSocialPosts({ rawText, platform }, apiKey) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  // If no API key is provided, return a deterministic mock response for local dev.
  // This avoids calling the external API and allows the UI to display generated posts.
  if (!apiKey) {
    // small delay to simulate network
    await new Promise(r => setTimeout(r, 200));
    const platforms = (platform && platform.length) ? platform : ['LinkedIn', 'Instagram', 'Twitter'];
    const raw = (rawText || '').trim();
    // Remove instruction-like phrases (e.g., "generate a post") that users sometimes include
    let sanitized = raw.replace(/generate (a )?post/ig, '').trim();
    if (!sanitized) sanitized = 'I have completed a React course';
    // Capitalize first letter
    sanitized = sanitized.charAt(0).toUpperCase() + sanitized.slice(1);

    const posts = platforms.map(p => {
      const key = p.toLowerCase();
      let postText = '';
      if (key.includes('linkedin')) {
        postText = `${sanitized}. I'm excited to share that I've completed a React course and gained practical experience building modern web applications. Happy to connect with fellow developers and hiring managers — open to opportunities and collaborations. #React #WebDevelopment`;
      } else if (key.includes('instagram')) {
        postText = `🎉 ${sanitized}! Feeling inspired and ready to build. 👩‍💻✨ #reactjs #codingjourney #frontend`;
      } else if (key.includes('twitter') || key === 'x') {
        postText = `Just completed a React course! ${sanitized}. 🚀 #ReactJS #100DaysOfCode`;
        if (postText.length > 260) postText = postText.slice(0, 260) + '…';
      } else {
        postText = `${sanitized} — concise ${p} tone.`;
      }
      return { platform: p, post: postText };
    });
    return posts;
  }

  // Build a stricter prompt asking the model to return JSON only.
  const prompt = `You are a helpful assistant that MUST output valid JSON (no extra text) describing social posts.
Please produce an array called posts where each item is an object with keys: platform and post.
The platforms to generate for: ${platform.join(', ')}
Raw text to base posts on: ${rawText}

Example output (must follow this exact JSON shape):
{
  "posts": [
    { "platform": "LinkedIn", "post": "..." },
    { "platform": "Instagram", "post": "..." }
  ]
}
Only return the JSON object. Do not add any commentary, backticks, or markdown.
`;

  const body = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    // set temperature/controls here if supported
  };

  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { 'X-goog-api-key': apiKey } : {}),
    },
    body: JSON.stringify(body),
  };

  const res = await fetch(url, options);
  const text = await res.text();

  // Try to extract JSON from the response text. The API may wrap in fields; try parsing safely.
  // 1) Try direct JSON parse
  try {
    const parsed = JSON.parse(text);
    if (parsed && parsed.posts) return parsed.posts;
  } catch (e) {
    // fallthrough to other strategies
  }

  // 2) If the response is a JSON object with candidate text fields, try to dig
  try {
    const obj = JSON.parse(text.replace(/^[\s\S]*?\{/, '{'));
    if (obj && obj.posts) return obj.posts;
  } catch (e) {
    // continue
  }

  // 3) Try to find a JSON block inside the text via regex
  const jsonBlockMatch = text.match(/\{[\s\S]*\}/);
  if (jsonBlockMatch) {
    try {
      const parsed = JSON.parse(jsonBlockMatch[0]);
      if (parsed && parsed.posts) return parsed.posts;
    } catch (e) {
      // continue
    }
  }

  // 4) As a last resort, try to parse a simple platform/post pattern using regex
  // Example the model might return: "Platform: LinkedIn\npost: ..."
  const fallback = [];
  const platformSections = text.split(/\n\s*\n/).filter(Boolean);
  for (const sec of platformSections) {
    const pMatch = sec.match(/Platform:\s*(.+)/i);
    const postMatch = sec.match(/post:\s*([\s\S]+)/i);
    if (pMatch && postMatch) {
      fallback.push({ platform: pMatch[1].trim(), post: postMatch[1].trim() });
    }
  }
  if (fallback.length) return fallback;

  // If nothing worked, return debug info instead of throwing so the UI can show raw text
  return { posts: null, rawResponse: text };
}
