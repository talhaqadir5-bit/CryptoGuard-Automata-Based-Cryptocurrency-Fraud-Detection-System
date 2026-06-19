// backend/automata.js
// The finite automata state machine that orchestrates the full pipeline
const authenticityAgent = require('./agents/authenticity');
const fraudAgent        = require('./agents/fraud');
const decisionAgent     = require('./agents/decision');
const db                = require('./db');

// Automata states
const STATES = {
  START:        'q0_start',
  FETCHING:     'q1_fetching',
  NORMALIZING:  'q2_normalizing',
  AUTH_ANALYSIS:'q3_auth_analysis',
  FRAUD_ANALYSIS:'q4_fraud_analysis',
  DECIDING:     'q5_deciding',
  ACCEPT:       'q6_accept',
  REJECT:       'q7_reject',
};

// Transition table: maps current state + input → next state
const TRANSITIONS = {
  [STATES.START]:          { transaction_received: STATES.FETCHING },
  [STATES.FETCHING]:       { data_normalized:      STATES.NORMALIZING },
  [STATES.NORMALIZING]:    { analysis_started:     STATES.AUTH_ANALYSIS }, // q3 & q4 run in parallel (NFA)
  [STATES.AUTH_ANALYSIS]:  { auth_complete:        STATES.FRAUD_ANALYSIS },
  [STATES.FRAUD_ANALYSIS]: { fraud_complete:       STATES.DECIDING },
  [STATES.DECIDING]:       {
    verdict_legitimate: STATES.ACCEPT,
    verdict_suspicious: STATES.ACCEPT,  // stored but flagged
    verdict_fraudulent: STATES.REJECT,
  },
};

function transition(currentState, input) {
  const nexts = TRANSITIONS[currentState] || {};
  return nexts[input] || null;
}

/**
 * Run a transaction through the full automata pipeline.
 * Returns the enriched transaction with verdict or null if already processed.
 */
async function process(transaction) {
  const statesVisited = [];
  let state = STATES.START;
  statesVisited.push(state);

  // Check for duplicate
  const alreadySeen = await db.exists(transaction.txHash);
  if (alreadySeen) return null;

  // q1 → q2: fetch & normalize (already done by API layer, just log)
  state = transition(state, 'transaction_received');
  statesVisited.push(state);

  state = transition(state, 'data_normalized');
  statesVisited.push(state);

  // q3 & q4: run Authenticity + Fraud in PARALLEL (NFA behaviour)
  state = transition(state, 'analysis_started');
  statesVisited.push(state);

  console.log(`[Automata] Analyzing ${transaction.chain} tx ${transaction.txHash.slice(0, 12)}...`);

  const [authenticityResult, fraudResult] = await Promise.all([
    authenticityAgent.analyze(transaction),
    fraudAgent.analyze(transaction),
  ]);

  state = transition(state, 'auth_complete');
  statesVisited.push(STATES.FRAUD_ANALYSIS); // parallel branch rejoins
  state = transition(state, 'fraud_complete');
  statesVisited.push(state);

  // q5: Decision LLM
  const decisionResult = await decisionAgent.decide(transaction, authenticityResult, fraudResult);

  // Determine transition input from verdict
  const verdictInput = {
    LEGITIMATE: 'verdict_legitimate',
    SUSPICIOUS: 'verdict_suspicious',
    FRAUDULENT: 'verdict_fraudulent',
  }[decisionResult.verdict] || 'verdict_suspicious';

  state = transition(state, verdictInput);
  statesVisited.push(state);

  // Build enriched transaction object
  const enriched = {
    ...transaction,
    authenticityScore: authenticityResult.authenticityScore,
    authenticityFlags: authenticityResult.flags,
    fraudScore:        fraudResult.fraudScore,
    fraudFlags:        fraudResult.flags,
    verdict:           decisionResult.verdict,
    confidence:        decisionResult.confidence,
    reasoning:         decisionResult.reasoning,
    statesVisited,
    // Attach full agent outputs for the API response
    _agents: {
      authenticity: authenticityResult,
      fraud:        fraudResult,
      decision:     decisionResult,
    },
  };

  // Persist to DB
  await db.insert(enriched);

  console.log(`[Automata] ${enriched.chain} ${enriched.txHash.slice(0,12)} → ${state} (${enriched.verdict}, ${enriched.confidence}%)`);

  return enriched;
}

module.exports = { process, STATES };
