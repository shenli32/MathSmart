// The only file that asks OpenAI for an answer. Server-only code.
const fs = require("node:fs");
const path = require("node:path");
const { getKey, reportOpenAIKeyInvalid, toErrorResponse, logErrorFix } = require("./minddo-key");

const MODEL = "gpt-5.6-luna";
const BRIEF_PATH = path.join(__dirname, "..", "BRIEF.md");

function getAiInstructions() {
  const brief = fs.readFileSync(BRIEF_PATH, "utf8");
  const start = brief.indexOf("## My AI’s instructions");
  if (start < 0) throw new Error("The AI instructions are missing from BRIEF.md.");
  const rest = brief.slice(start);
  const nextSection = rest.indexOf("\n## ", "## My AI’s instructions".length);
  const briefInstructions = nextSection < 0 ? rest : rest.slice(0, nextSection);
  return `${briefInstructions}\n\nCoaching mode: Teach the student instead of giving the final answer. Always use this exact shape:\nStep 1: one short action.\nStep 2: the next short action.\nStep 3: another short action if needed.\nTry it: a short instruction for the student.\nUse 2 to 4 simple steps, one idea per line. Do not state the final number, expression, or solution, even in the last sentence. Encourage the student to work it out and check their answer in the app.`;
}

function safeError(error) {
  return toErrorResponse(error).error;
}

async function askOpenAI(question) {
  const { apiKey } = await getKey();
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      instructions: getAiInstructions(),
      input: `Student's math question: ${question}\n\nReply with 2 to 4 short numbered steps and a final Try it line. Do not give the final answer.`,
      max_output_tokens: 700,
    }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) reportOpenAIKeyInvalid();
    const error = new Error(body?.error?.message || "The AI could not answer right now.");
    error.fix = body?.error?.fix || "Check the internet connection and your AI key.";
    throw error;
  }

  const answer = body.output_text || (body.output || [])
    .flatMap(item => item.content || [])
    .map(item => item.text || "")
    .join("\n")
    .trim();
  if (!answer) {
    const error = new Error("The AI returned an empty answer.");
    error.fix = "Try asking the math question again.";
    throw error;
  }
  return answer;
}

async function askMath(question, mode = "steps") {
  if (typeof question !== "string" || !question.trim()) {
    const error = new Error("Please say a math question first.");
    error.fix = "Use the microphone button and ask one math question.";
    throw error;
  }
  if (question.length > 500) {
    const error = new Error("That question is too long.");
    error.fix = "Ask a shorter math question.";
    throw error;
  }
  const cleanQuestion = question.trim();
  if (mode === "hint") return makeSafeHint(cleanQuestion);
  return askOpenAI(cleanQuestion, "steps");
}

function makeSafeHint(question) {
  const topic = question.toLowerCase();
  const hasAny = (...words) => words.some(word => topic.includes(word));
  if (hasAny("divide", "divided", "division", "quotient", "equally", "÷", "/")) {
    return "Think about making equal groups. Ask yourself how many groups fit into the starting amount.";
  }
  if (hasAny("multiply", "multiplied", "multiplication", "times", "groups of", "each", "product", "×", "*")) {
    return "Think of equal groups. You can add the same amount again and again to model the groups.";
  }
  if (hasAny("subtract", "subtracted", "subtraction", "minus", "difference", "take away", "fewer", "less", "left", "−")) {
    return "Start with the bigger amount and count backward one step at a time.";
  }
  if (hasAny("fraction", "numerator", "denominator", "half", "quarter", "percent", "percentage", "%")) {
    return "Look for the whole and the part. Draw or split the whole into equal pieces first.";
  }
  if (hasAny("add", "added", "addition", "plus", "sum", "total", "altogether", "combined", "+")) {
    return "Put the amounts together. Start with the first number and count on the second number in small steps.";
  }
  return "Look for the numbers and the math action. Tell me whether you are putting together, taking away, making groups, or sharing equally.";
}

module.exports = { askMath, safeError, logErrorFix };
