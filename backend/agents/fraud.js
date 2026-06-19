// backend/agents/fraud.js
const Groq = require('groq-sdk');

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM = `You are the Fraud Detection Agent in a crypto fraud detection automata system.

Your job is to detect behavioral and pattern-based fraud signals in cryptocurrency transactions.

Analyze these fraud patterns:
1. Velocity signals — unusually high or zero amounts
2. Mixer/tumbler patterns — many small inputs consolidating into one output
3. Known scam patterns — dust attacks, address poisoning
4. Structural anomalies — contract creation with no value, self-sends
5. Gas/fee manipulation — abnormally high gas prices
6. Round-number traps — exactly 1.0, 10.0, 100.0 amounts
7. Chain-specific risks

Respond ONLY with a valid JSON object — no markdown, no preamble:
{
  "fraudScore": <number 0-100, where 100 = almost certainly fraudulent>,
  "flags": [<array of string flag names, empty if clean>],
  "patterns": {
    "velocityRisk": <boolean>,
    "mixerPattern": <boolean>,
    "dustAttack": <boolean>,
    "selfSend": <boolean>,
    "gasManipulation": <boolean>,
    "roundNumberTrap": <boolean>
  },
  "riskLevel": "<LOW|MEDIUM|HIGH|CRITICAL>",
  "summary": "<one sentence>"
}

Possible flag values: HIGH_VALUE_ANOMALY, ROUND_AMOUNT, SELF_SEND, CONTRACT_EXPLOIT, GAS_SPIKE, DUST_AMOUNT, MIXER_PATTERN, FLASH_LOAN_ARTIFACT, ZERO_VALUE_CALL, FAILED_TX_VALUE`;

async function analyze(transaction) {
  const prompt = `Analyze this ${transaction.chain} transaction for fraud patterns:

Transaction Hash: ${transaction.txHash}
From: ${transaction.from}
To:   ${transaction.to}
Amount: ${transaction.amount} ${transaction.chain}
Timestamp: ${transaction.timestamp}
Block: ${transaction.blockNumber ?? 'unconfirmed (mempool)'}
Raw metadata: ${JSON.stringify(transaction.rawData, null, 2)}

Context: This is a ${transaction.chain} transaction. ${
    transaction.chain === 'BTC' ? 'Watch for coinjoin mixing, peeling chains, and dust attacks.' :
    transaction.chain === 'ETH' ? 'Watch for flash loan artifacts, failed transactions with value transfer, and gas price manipulation.' :
    transaction.chain === 'SOL' ? 'Watch for program exploits, token account draining, and rapid sequence attacks.' :
    transaction.chain === 'BNB' ? 'Watch for BSC-specific rug pulls, fake token interactions, and honeypot contract patterns.' : ''
  }`;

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
    console.error('[Fraud Agent] error:', err.message);
    return {
      fraudScore: 50,
      flags: ['ANALYSIS_ERROR'],
      patterns: {
        velocityRisk: null,
        mixerPattern: null,
        dustAttack: null,
        selfSend: null,
        gasManipulation: null,
        roundNumberTrap: null,
      },
      riskLevel: 'MEDIUM',
      summary: 'Analysis failed — defaulting to medium risk.',
    };
  }
}

module.exports = { analyze };