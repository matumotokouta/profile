import {
    GestureRecognizer,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const cameraPlaceholder = document.querySelector("#camera-placeholder");
const manualChoiceView = document.querySelector("#manual-choice-view");
const manualChoiceEmoji = document.querySelector("#manual-choice-emoji");
const manualChoiceName = document.querySelector("#manual-choice-name");
const recognizedHand = document.querySelector("#recognized-hand");
const recognizedName = document.querySelector("#recognized-name");
const aiHand = document.querySelector("#ai-hand");
const aiName = document.querySelector("#ai-name");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");
const handButtons = document.querySelectorAll(".hand-button");

const gestures = {
    Closed_Fist: { id: "rock", name: "グー", emoji: "✊" },
    Victory: { id: "scissors", name: "チョキ", emoji: "✌️" },
    Open_Palm: { id: "paper", name: "パー", emoji: "✋" }
};
const choices = Object.values(gestures);

let recognizer;
let stream;
let running = false;
let starting = false;
let frameId;
let lastTime = -1;
let gestureLocked = false;
let cameraStartToken = 0;

async function setupAI() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

    recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
        },
        runningMode: "VIDEO",
        numHands: 1
    });
}

function setStatus(message, state) {
    status.classList.toggle("is-error", state === "error");
    status.classList.toggle("is-active", state === "active");
    const dot = document.createElement("span");
    dot.className = "status-dot";
    status.replaceChildren(dot, document.createTextNode(message));
}

function explainCameraError(error) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
        return "カメラを利用できません。ブラウザーの許可設定を確認してください。";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        return "カメラが見つかりません。手動選択から対戦できます。";
    }
    if (!navigator.mediaDevices?.getUserMedia) {
        return "この環境ではカメラを使えません。HTTPSまたはlocalhostで開くか、手動選択を利用してください。";
    }
    return `カメラを起動できませんでした: ${error.message || "不明なエラー"}。手動選択から対戦できます。`;
}

function playRound(playerChoice) {
    const opponentChoice = choices[Math.floor(Math.random() * choices.length)];
    const beats = {
        rock: "scissors",
        scissors: "paper",
        paper: "rock"
    };

    aiHand.textContent = opponentChoice.emoji;
    aiHand.setAttribute("aria-label", `AIの手: ${opponentChoice.name}`);
    aiName.textContent = opponentChoice.name;

    if (playerChoice.id === opponentChoice.id) {
        result.textContent = "あいこ！";
        result.dataset.outcome = "draw";
    } else if (beats[playerChoice.id] === opponentChoice.id) {
        result.textContent = "あなたの勝ち！";
        result.dataset.outcome = "win";
    } else {
        result.textContent = "AIの勝ち！";
        result.dataset.outcome = "lose";
    }
}

function showRecognizedChoice(choice) {
    recognizedHand.textContent = choice.emoji;
    recognizedHand.hidden = false;
    recognizedName.textContent = choice.name;
}

function showManualChoice(choice) {
    if (running || starting) {
        stopCamera();
    }

    camera.hidden = true;
    cameraPlaceholder.hidden = true;
    manualChoiceView.hidden = false;
    manualChoiceEmoji.textContent = choice.emoji;
    manualChoiceName.textContent = choice.name;
    recognizedHand.hidden = true;
    recognizedName.textContent = "手動で選択しました";
    score.textContent = "";
    score.classList.remove("low", "medium", "high");
    playRound(choice);
}

function updateConfidence(confidence) {
    score.classList.remove("low", "medium", "high");
    score.textContent = `認識の確度 ${Math.round(confidence * 100)}%`;

    if (confidence < 0.65) {
        score.classList.add("low");
    } else if (confidence < 0.8) {
        score.classList.add("medium");
    } else {
        score.classList.add("high");
    }
}

function detectGesture() {
    if (!running) return;

    if (camera.readyState >= 2 && camera.currentTime !== lastTime) {
        lastTime = camera.currentTime;

        try {
            const prediction = recognizer.recognizeForVideo(camera, performance.now());
            const hand = prediction.gestures[0]?.[0];
            const choice = hand && gestures[hand.categoryName];

            if (choice && hand.score >= 0.65) {
                updateConfidence(hand.score);
                showRecognizedChoice(choice);
                if (!gestureLocked) {
                    playRound(choice);
                    gestureLocked = true;
                }
            } else if (!choice) {
                gestureLocked = false;
                recognizedHand.hidden = true;
                recognizedName.textContent = "手の形をカメラに見せてね";
                score.textContent = "";
                score.classList.remove("low", "medium", "high");
            }
        } catch (error) {
            console.error("ジェスチャー認識に失敗しました。", error);
            stopCamera();
            setStatus("認識に失敗しました。手動選択から対戦できます。", "error");
        }
    }

    if (running) {
        frameId = requestAnimationFrame(detectGesture);
    }
}

async function startCamera() {
    if (running || starting) return;

    starting = true;
    startButton.disabled = true;
    stopButton.disabled = true;
    const startToken = ++cameraStartToken;

    manualChoiceView.hidden = true;
    cameraPlaceholder.hidden = false;
    recognizedHand.hidden = true;
    recognizedName.textContent = "手の形をカメラに見せてね";
    setStatus("AIモデルを準備しています…");

    try {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("カメラAPIが利用できません");
        }
        if (!recognizer) {
            await setupAI();
        }
        if (startToken !== cameraStartToken) return;

        const nextStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false
        });
        if (startToken !== cameraStartToken) {
            nextStream.getTracks().forEach(track => track.stop());
            return;
        }
        stream = nextStream;
        camera.srcObject = stream;
        await camera.play();
        if (startToken !== cameraStartToken) return;

        camera.hidden = false;
        cameraPlaceholder.hidden = true;
        lastTime = -1;
        gestureLocked = false;
        running = true;
        setStatus("カメラ起動中", "active");
        stopButton.disabled = false;
        detectGesture();
    } catch (error) {
        if (startToken !== cameraStartToken) return;
        console.error("カメラの起動に失敗しました。", error);
        stopCamera();
        setStatus(explainCameraError(error), "error");
    } finally {
        starting = false;
        startButton.disabled = false;
    }
}

function stopCamera() {
    cameraStartToken += 1;
    running = false;
    cancelAnimationFrame(frameId);
    frameId = undefined;

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    camera.srcObject = null;
    camera.hidden = true;
    cameraPlaceholder.hidden = false;
    manualChoiceView.hidden = true;
    recognizedHand.hidden = true;
    recognizedName.textContent = "手の形をカメラに見せてね";
    score.textContent = "";
    score.classList.remove("low", "medium", "high");
    startButton.disabled = starting;
    stopButton.disabled = true;
    setStatus("カメラ停止中");
}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);
handButtons.forEach(button => {
    button.addEventListener("click", () => {
        const choice = choices.find(item => item.id === button.dataset.gesture);
        if (choice) showManualChoice(choice);
    });
});
