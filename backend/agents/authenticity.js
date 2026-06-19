// backend/agents/authenticity.js
const Groq = require('groq-sdk');

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM = `You are the Authenticity Analysis Agent in a crypto fraud detection automata system.

Your job is to evaluate whether a cryptocurrency transaction appears to come from a legitimate, authentic source.

Analyze these authenticity signals:
1. Address format validity for the chain
2. Whether from/to addresses look like standard wallets or contract addresses
3. Transaction structure completeness (missing fields are suspicious)
4. Amount plausibility (negative, zero, or astronomically round numbers are flags)
5. Timestamp freshness and consistency
6. Raw data indicators (gas prices, fees, error flags)

Respond ONLY with a valid JSON object — no markdown, no preamble:
{
  "authenticityScore": <number 0-100, where 100 = fully authentic-looking>,
  "flags": [<array of string flag names if suspicious, empty if clean>],
  "signals": {
    "addressValid": <boolean>,
    "amountPlausible": <boolean>,
    "structureComplete": <boolean>,
    "timestampValid": <boolean>,
    "noErrorFlags": <boolean>
  },
  "summary": "<one sentence>"
}

Possible flag values: INVALID_ADDRESS, ZERO_AMOUNT, MISSING_FIELDS, FUTURE_TIMESTAMP, ERROR_TX, CONTRACT_CREATE, ROUND_NUMBER_AMOUNT, UNKNOWN_FROM`;

async function analyze(transaction) {
  const prompt = `Analyze this ${transaction.chain} transaction for authenticity:

Transaction Hash: ${transaction.txHash}
From: ${transaction.from}
To:   ${transaction.to}
Amount: ${transaction.amount} ${transaction.chain}
Timestamp: ${transaction.timestamp}
Block: ${transaction.blockNumber ?? 'unconfirmed'}
Raw metadata: ${JSON.stringify(transaction.rawData, null, 2)}`;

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
    console.error('[Authenticity Agent] error:', err.message);
    return {
      authenticityScore: 50,
      flags: ['ANALYSIS_ERROR'],
      signals: {
        addressValid: null,
        amountPlausible: null,
        structureComplete: null,
        timestampValid: null,
        noErrorFlags: null,
      },
      summary: 'Analysis failed — defaulting to neutral score.',
    };
  }
}

module.exports = { analyze };