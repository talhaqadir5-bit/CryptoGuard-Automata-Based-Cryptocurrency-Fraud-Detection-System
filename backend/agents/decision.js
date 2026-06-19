// backend/agents/decision.js
const Groq = require('groq-sdk');

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM = `You are the Decision Agent in a crypto fraud detection automata system.

You receive outputs from two specialist agents:
- Authenticity Agent (evaluated transaction origin legitimacy)
- Fraud Detection Agent (evaluated behavioral fraud signals)

Synthesize both into a final verdict.

Weighting guidance:
- If authenticityScore < 40 AND fraudScore > 60 → FRAUDULENT
- If authenticityScore > 70 AND fraudScore < 30 → LEGITIMATE
- Mixed signals → SUSPICIOUS
- Give more weight to fraudScore when risk level is HIGH or CRITICAL

Respond ONLY with a valid JSON object — no markdown, no preamble:
{
  "verdict": "<LEGITIMATE|SUSPICIOUS|FRAUDULENT>",
  "confidence": <number 0-100>,
  "reasoning": "<2-3 sentences explaining the verdict>",
  "combinedRiskScore": <number 0-100>,
  "recommendedAction": "<APPROVE|FLAG_FOR_REVIEW|BLOCK>"
}`;

async function decide(transaction, authenticityResult, fraudResult) {
  const prompt = `Make a final fraud determination for this ${transaction.chain} transaction.

=== TRANSACTION ===
Hash: ${transaction.txHash}
From: ${transaction.from}
To:   ${transaction.to}
Amount: ${transaction.amount} ${transaction.chain}

=== AUTHENTICITY AGENT OUTPUT ===
Score: ${authenticityResult.authenticityScore}/100
Flags: ${JSON.stringify(authenticityResult.flags)}
Summary: ${authenticityResult.summary}

=== FRAUD DETECTION AGENT OUTPUT ===
Fraud Score: ${fraudResult.fraudScore}/100
Risk Level: ${fraudResult.riskLevel}
Flags: ${JSON.stringify(fraudResult.flags)}
Summary: ${fraudResult.summary}

Provide the final verdict.`;

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1000,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user',   content: prompt },
      ],
    });

    const text = response.choices[0]?.message?.content || '';
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    console.error('[Decision Agent] error:', err.message);
    return {
      verdict: 'SUSPICIOUS',
      confidence: 50,
      reasoning: 'Decision analysis failed — defaulting to SUSPICIOUS for manual review.',
      combinedRiskScore: 50,
      recommendedAction: 'FLAG_FOR_REVIEW',
    };
  }
}

module.exports = { decide };