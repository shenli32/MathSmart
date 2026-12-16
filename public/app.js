const mathQuestion = document.querySelector("#math-question");
const mathSubmit = document.querySelector("#math-submit");
const voiceButton = document.querySelector("#voice-button");
const voiceLabel = document.querySelector("#voice-label");
const stopVoiceButton = document.querySelector("#stop-voice");
const mathStatus = document.querySelector("#math-status");
const mathAnswer = document.querySelector("#math-answer");
const mathAnswerTitle = document.querySelector("#math-answer-title");
const mathAnswerText = document.querySelector("#math-answer-text");
const showSteps = document.querySelector("#show-steps");
const practiceCard = document.querySelector("#practice-card");
const practiceQuestion = document.querySelector("#practice-question");
const practiceInput = document.querySelector("#practice-answer");
const practiceResult = document.querySelector("#practice-result");
const gameCard = document.querySelector("#game-card");
const gameChoiceBox = document.querySelector("#game-choice-box");
const gameChoiceLabel = document.querySelector("#game-choice-label");
const gamePathStatus = document.querySelector("#game-path-status");
const gameInputRow = document.querySelector("#game-input-row");
const gameQuestion = document.querySelector("#game-question");
const gameAnswerInput = document.querySelector("#game-answer");
const gameSubmit = document.querySelector("#game-submit");
const gameReplay = document.querySelector("#game-replay");
const gameResult = document.querySelector("#game-result");
const askUrl = window.location.protocol === "file:" ? "http://127.0.0.1:3000/api/ask" : "/api/ask";
const companionStatus = document.querySelector("#companion-status");
const selectedPetArt = document.querySelector("#selected-pet-art");
const selectedPetName = document.querySelector("#selected-pet-name");
const selectedPetMessage = document.querySelector("#selected-pet-message");
const petNameInput = document.querySelector("#pet-name-input");
const savePetName = document.querySelector("#save-pet-name");
const petEmojis = { dog: "🐶", cat: "🐱", bunny: "🐰", hamster: "🐹", turtle: "🐢", fox: "🦊", owl: "🦉", penguin: "🐧", frog: "🐸", parrot: "🦜" };
let chosenPet = "dog";
let chosenPetName = "";
try { chosenPetName = localStorage.getItem("mathsmart-pet-name") || ""; } catch (error) { chosenPetName = ""; }
let recognition = null;
let practiceAnswer = null;
let practiceHint = "";
let practiceRound = 0;
let currentMathQuestion = "";
let correctStreak = 0;
let gameStep = 0;
let gameScore = 0;
const gameLevels = [
  [
    { number: 3, question: "What is 1 + 2?", answer: 3 },
    { number: 5, question: "What is 2 + 3?", answer: 5 },
    { number: 7, question: "What is 4 + 3?", answer: 7 },
  ],
  [
    { number: 4, question: "What is 2 × 2?", answer: 4 },
    { number: 6, question: "What is 3 × 2?", answer: 6 },
    { number: 8, question: "What is 4 × 2?", answer: 8 },
  ],
  [
    { number: 2, question: "What is 6 − 4?", answer: 2 },
    { number: 5, question: "What is 9 − 4?", answer: 5 },
    { number: 9, question: "What is 12 − 3?", answer: 9 },
  ],
];
const gameEggChoices = document.querySelectorAll(".egg-choice");
let currentGameQuestion = null;
const numberWords = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};

function parseAnswer(value) {
  const cleaned = String(value).trim().toLowerCase()
    .replace(/[,\s]/g, "")
    .replace(/[−–—]/g, "-");
  if (!cleaned) return NaN;
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) return Number(cleaned);
  return numberWords[cleaned.replace(/-/g, " ")] ?? NaN;
}

function showPetEmoji(pet, target) {
  target.innerHTML = `<span class="animal-emoji" aria-hidden="true">${petEmojis[pet]}</span>`;
}

function updatePetNameDisplay() {
  const label = chosenPet[0].toUpperCase() + chosenPet.slice(1);
  selectedPetName.textContent = chosenPetName || label;
  selectedPetMessage.textContent = chosenPetName ? `${chosenPetName} the ${label} is ready to learn!` : `Your ${chosenPet} is ready to learn!`;
  companionStatus.textContent = selectedPetMessage.textContent;
}

document.querySelectorAll(".pet-choice").forEach(button => showPetEmoji(button.dataset.pet, button.querySelector(".animal")));
showPetEmoji("dog", selectedPetArt);
petNameInput.value = chosenPetName;
updatePetNameDisplay();

function setMicState(listening) {
  voiceButton.classList.toggle("listening", listening);
  voiceButton.setAttribute("aria-pressed", String(listening));
  voiceButton.setAttribute("aria-label", listening ? "Microphone on. Stop listening" : "Microphone off. Start listening");
  voiceLabel.textContent = listening ? "On" : "Off";
}

document.querySelectorAll(".pet-choice").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".pet-choice").forEach(choice => {
    const selected = choice === button;
    choice.classList.toggle("selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  const petName = button.dataset.pet[0].toUpperCase() + button.dataset.pet.slice(1);
  chosenPet = button.dataset.pet;
  selectedPetArt.className = `selected-pet-art ${button.dataset.pet}-animal`;
  showPetEmoji(button.dataset.pet, selectedPetArt);
  selectedPetName.textContent = chosenPetName || petName;
  updatePetNameDisplay();
}));

function savePetNameValue() {
  const name = petNameInput.value.trim().replace(/[^a-zA-Z0-9 '!?.-]/g, "").slice(0, 18);
  if (!name) { companionStatus.textContent = "Type a name first."; return; }
  chosenPetName = name;
  try { localStorage.setItem("mathsmart-pet-name", chosenPetName); } catch (error) { /* Browser storage may be unavailable in private mode. */ }
  updatePetNameDisplay();
}

savePetName.addEventListener("click", savePetNameValue);
petNameInput.addEventListener("keydown", event => { if (event.key === "Enter") savePetNameValue(); });

function setMathStatus(message, error = false) {
  mathStatus.textContent = message;
  mathStatus.className = `math-status${error ? " error" : ""}`;
}

function speakMath(text) {
  if (!("speechSynthesis" in window)) {
    setMathStatus("I showed the hint, but this browser cannot read it aloud.");
    return;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function stopMathSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  setMathStatus("Reading stopped. You can still read the hint.");
}

function makePracticeQuestion(originalQuestion) {
  const topic = originalQuestion.toLowerCase();
  let questions;
  if (topic.includes("divide") || topic.includes("division") || topic.includes("÷") || topic.includes("/")) {
    questions = [
      ["What is 24 ÷ 4?", 6, "Think about how many groups of 4 fit into 24."],
      ["What is 18 ÷ 3?", 6, "Think about how many groups of 3 fit into 18."],
      ["What is 20 ÷ 5?", 4, "Think about how many groups of 5 fit into 20."],
    ];
  } else if (topic.includes("multiply") || topic.includes("multiplication") || topic.includes("times") || topic.includes("×")) {
    questions = [
      ["What is 6 × 4?", 24, "Add 6 four times, or think of 6 groups of 4."],
      ["What is 3 × 7?", 21, "Think of 3 groups of 7."],
      ["What is 5 × 8?", 40, "Think of 5 groups of 8."],
    ];
  } else if (topic.includes("subtract") || topic.includes("minus") || topic.includes("difference")) {
    questions = [
      ["What is 15 − 8?", 7, "Start at 15 and count backward 8 spaces."],
      ["What is 14 − 6?", 8, "Start at 14 and count backward 6 spaces."],
      ["What is 18 − 9?", 9, "Start at 18 and count backward 9 spaces."],
    ];
  } else if (topic.includes("percent") || topic.includes("percentage")) {
    questions = [
      ["What is 20% of 100?", 20, "Twenty percent means 20 out of every 100."],
      ["What is 10% of 50?", 5, "Ten percent means 10 out of every 100."],
      ["What is 50% of 20?", 10, "Fifty percent means half of the whole."],
    ];
  } else {
    questions = [
      ["What is 8 + 5?", 13, "Put the two numbers together and count on from 8."],
      ["What is 7 + 8?", 15, "Start at 7 and count on 8 more."],
      ["What is 12 + 5?", 17, "Start at 12 and count on 5 more."],
    ];
  }
  const [question, answer, hint] = questions[practiceRound % questions.length];
  practiceRound += 1;
  practiceAnswer = answer;
  practiceHint = hint;
  practiceQuestion.textContent = question;
  practiceInput.value = "";
  practiceResult.textContent = "";
  practiceResult.className = "practice-result";
  practiceCard.hidden = false;
}

function checkPracticeAnswer() {
  if (!practiceInput.value.trim()) {
    practiceResult.textContent = "Type your answer first.";
    practiceResult.className = "practice-result error";
    return;
  }
  if (parseAnswer(practiceInput.value) === practiceAnswer) {
    correctStreak += 1;
    practiceResult.textContent = correctStreak >= 3 ? "Correct! You earned a 3-question streak!" : `Correct! Streak: ${correctStreak}/3`;
    practiceResult.className = "practice-result success";
    if (correctStreak >= 3) startGame();
    else {
      makePracticeQuestion(currentMathQuestion);
      practiceResult.textContent += " Here is your next question.";
    }
  } else {
    correctStreak = 0;
    practiceResult.textContent = "Not yet. Try again or ask for a hint.";
    practiceResult.className = "practice-result error";
  }
}

function showEggChoices() {
  currentGameQuestion = null;
  gameChoiceBox.hidden = false;
  gameChoiceBox.classList.remove("running");
  gameEggChoices.forEach((choice, index) => {
    choice.classList.remove("selected");
    choice.disabled = false;
    choice.querySelector(".dash-number").textContent = gameLevels[gameStep][index].number;
  });
  gameChoiceLabel.textContent = `Round ${gameStep + 1}: choose a way to go.`;
  gamePathStatus.textContent = "Your egg will land on a number.";
  gameQuestion.hidden = true;
  gameInputRow.hidden = true;
  gameAnswerInput.value = "";
  gameAnswerInput.disabled = false;
  gameSubmit.disabled = false;
}

function chooseGamePath(event) {
  const eggIndex = Number(event.currentTarget.dataset.egg);
  gameEggChoices.forEach(choice => choice.classList.toggle("selected", choice === event.currentTarget));
  currentGameQuestion = gameLevels[gameStep][eggIndex];
  gameEggChoices.forEach(choice => { choice.disabled = true; });
  gameChoiceBox.classList.add("running");
  gamePathStatus.textContent = "Your egg is racing down the path…";
  gameQuestion.hidden = true;
  gameInputRow.hidden = true;
  window.setTimeout(() => {
    gameChoiceBox.classList.remove("running");
    gamePathStatus.textContent = `Your egg landed on ${currentGameQuestion.number}!`;
    gameQuestion.textContent = currentGameQuestion.question;
    gameQuestion.hidden = false;
    gameInputRow.hidden = false;
    gameAnswerInput.value = "";
    gameAnswerInput.focus();
  }, 850);
}

function startGame() {
  gameStep = 0;
  gameScore = 0;
  gameResult.textContent = "Game started!";
  gameResult.className = "game-result";
  gameChoiceBox.hidden = false;
  gamePathStatus.textContent = "";
  gameQuestion.hidden = true;
  gameInputRow.hidden = true;
  gameAnswerInput.disabled = false;
  gameSubmit.disabled = false;
  gameReplay.hidden = true;
  gameReplay.textContent = "Replay game";
  gameCard.hidden = false;
  showEggChoices();
}

function checkGameAnswer() {
  if (!currentGameQuestion) {
    gameResult.textContent = "Pick an egg path first.";
    gameResult.className = "game-result error";
    return;
  }
  if (gameStep >= gameLevels.length) {
    gameResult.textContent = "You already won! Press Play again to restart.";
    gameResult.className = "game-result success";
    return;
  }
  if (!gameAnswerInput.value.trim()) {
    gameResult.textContent = "Type an answer first.";
    gameResult.className = "game-result error";
    return;
  }
  if (parseAnswer(gameAnswerInput.value) !== currentGameQuestion.answer) {
    gameResult.textContent = "Not quite. Try this game question again.";
    gameResult.className = "game-result error";
    return;
  }
  gameScore += 1;
  gameStep += 1;
  if (gameStep === gameLevels.length) {
    gameQuestion.textContent = "You won Number Dash!";
    gameResult.textContent = `Amazing! You got ${gameScore} game questions right.`;
    gameResult.className = "game-result success";
    gameAnswerInput.value = "";
    gameAnswerInput.disabled = true;
    gameSubmit.disabled = true;
    gameChoiceBox.hidden = true;
    gamePathStatus.textContent = "You found all three numbers!";
    gameReplay.hidden = false;
    gameReplay.textContent = "Play again";
    return;
  }
  gameResult.textContent = `Great! ${gameScore}/${gameLevels.length} correct. Pick another egg.`;
  gameResult.className = "game-result success";
  showEggChoices();
}

async function requestMathHelp(mode) {
  const response = await fetch(askUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: currentMathQuestion, mode }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) throw new Error(body.error?.message || "The math helper could not answer right now.");
  return body.answer;
}

async function askMathQuestion() {
  const question = mathQuestion.value.trim();
  if (!question) { setMathStatus("Say or type a math question first.", true); return; }
  currentMathQuestion = question;
  practiceRound = 0;
  correctStreak = 0;
  mathSubmit.disabled = true;
  voiceButton.disabled = true;
  showSteps.hidden = true;
  mathAnswer.hidden = true;
  setMathStatus("Thinking of a helpful hint…");
  try {
    const hint = await requestMathHelp("hint");
    mathAnswerTitle.textContent = "Here’s a hint";
    mathAnswerText.textContent = hint;
    mathAnswer.hidden = false;
    showSteps.hidden = false;
    speakMath(hint);
    setMathStatus("Your hint is ready. Try the next step yourself, or show the steps.");
  } catch (error) {
    const isConnectionError = error instanceof TypeError || /failed to fetch|load failed|network/i.test(error.message || "");
    setMathStatus(isConnectionError ? "MathSmart cannot reach the helper. Start the local server, then try again." : (error.message || "Please check the connection and try again."), true);
  } finally {
    mathSubmit.disabled = false;
    voiceButton.disabled = false;
  }
}

async function showMathSteps() {
  showSteps.disabled = true;
  setMathStatus("Preparing the small steps…");
  try {
    const steps = await requestMathHelp("steps");
    mathAnswerTitle.textContent = "Small steps";
    mathAnswerText.textContent = steps;
    showSteps.hidden = true;
    makePracticeQuestion(currentMathQuestion);
    speakMath(steps);
    setMathStatus("The steps are ready. Now try the practice question.");
  } catch (error) {
    setMathStatus(error.message || "Please try showing the steps again.", true);
  } finally {
    showSteps.disabled = false;
  }
}

function listenForMath() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { setMathStatus("Voice input is not available here. You can type the problem instead.", true); return; }
  recognition?.stop();
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  voiceButton.disabled = true;
  setMathStatus("Listening… say your whole math problem.");
  recognition.onresult = event => {
    mathQuestion.value = Array.from(event.results).map(result => result[0].transcript).join("");
  };
  recognition.onerror = () => { voiceButton.disabled = false; setMicState(false); setMathStatus("I could not hear that. Check microphone permission or type the problem.", true); };
  recognition.onend = () => { voiceButton.disabled = false; setMicState(false); if (mathQuestion.value.trim()) setMathStatus("I heard you. Press Explain with a hint!"); };
  setMicState(true);
  recognition.start();
}

voiceButton.addEventListener("click", listenForMath);
mathSubmit.addEventListener("click", askMathQuestion);
showSteps.addEventListener("click", showMathSteps);
stopVoiceButton.addEventListener("click", stopMathSpeech);
mathQuestion.addEventListener("keydown", event => { if (event.key === "Enter") askMathQuestion(); });
document.querySelector("#check-practice").addEventListener("click", checkPracticeAnswer);
document.querySelector("#show-hint").addEventListener("click", () => {
  practiceResult.textContent = practiceHint;
  practiceResult.className = "practice-result hint-text";
});
practiceInput.addEventListener("keydown", event => { if (event.key === "Enter") checkPracticeAnswer(); });
gameSubmit.addEventListener("click", checkGameAnswer);
gameReplay.addEventListener("click", startGame);
gameEggChoices.forEach(choice => choice.addEventListener("click", chooseGamePath));
gameAnswerInput.addEventListener("keydown", event => { if (event.key === "Enter") checkGameAnswer(); });
