import {
  GestureRecognizer,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const warning = document.querySelector("#warning");
const gestureImage = document.querySelector("#gesture-image");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");

const gestures = {
  Closed_Fist: {
    name: "グー",
    icon: "✊",
    background: "#fff1f2",
    text: "#be123c"
  },
  Open_Palm: {
    name: "パー",
    icon: "🖐️",
    background: "#ecfdf5",
    text: "#047857"
  },
  Pointing_Up: {
    name: "指差し",
    icon: "☝️",
    background: "#eff6ff",
    text: "#1d4ed8"
  },
  Thumb_Down: {
    name: "サムズダウン",
    icon: "👎",
    background: "#fff7ed",
    text: "#c2410c"
  },
  Thumb_Up: {
    name: "サムズアップ",
    icon: "👍",
    background: "#f0fdf4",
    text: "#15803d"
  },
  Victory: {
    name: "ピース",
    icon: "✌️",
    background: "#f5f3ff",
    text: "#6d28d9"
  },
  ILoveYou: {
    name: "アイラブユー",
    icon: "🤟",
    background: "#fdf2f8",
    text: "#be185d"
  }
};

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;

function makeGestureImage(icon) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="4" y="4" width="112" height="112" rx="28" fill="white"/><text x="60" y="80" text-anchor="middle" font-size="68">${icon}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function resetResult() {
  document.body.style.backgroundColor = "#f0f4f8";
  document.body.style.setProperty("--result-color", "#1565c0");
  result.textContent = "未認識";
  score.textContent = "";
  warning.hidden = true;
  gestureImage.src = makeGestureImage("🤚");
  gestureImage.alt = "ジェスチャーはまだ認識されていません";
}

function showGesture(categoryName, confidence) {
  const gesture = gestures[categoryName];

  if (!gesture) {
    resetResult();
    return;
  }

  result.textContent = gesture.name;
  score.textContent = `信頼度 ${Math.round(confidence * 100)}%`;
  warning.hidden = confidence >= 0.65;
  document.body.style.backgroundColor = gesture.background;
  document.body.style.setProperty("--result-color", gesture.text);
  gestureImage.src = makeGestureImage(gesture.icon);
  gestureImage.alt = `${gesture.name}のイラスト`;
}

// AIモデルの準備
async function setupAI() {

  const vision =
    await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

  recognizer =
    await GestureRecognizer.createFromOptions(vision, {

      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
      },

      runningMode: "VIDEO",
      numHands: 1

    });

}

// カメラの起動
async function startCamera() {

  if (running) return;

  startButton.disabled = true;
  stopButton.disabled = true;

  try {

    status.textContent = "AIモデルを準備しています…";

    if (!recognizer) {
      await setupAI();
    }

    stream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user"
        },
        audio: false
      });

    camera.srcObject = stream;
    await camera.play();

    lastTime = -1;
    running = true;

    status.textContent = "カメラ起動中";
    stopButton.disabled = false;

    detectGesture();

  } catch (error) {

    stopCamera();
    status.textContent = "カメラを起動できませんでした。ブラウザーの設定をご確認ください。";
    console.error(error);

  }

}

// AIによるジェスチャー認識
function detectGesture() {

  if (!running) return;

  if (
    camera.readyState >= 2 &&
    camera.currentTime !== lastTime
  ) {

    lastTime = camera.currentTime;

    const prediction =
      recognizer.recognizeForVideo(
        camera,
        performance.now()
      );

    const hand = prediction.gestures[0]?.[0];

    if (hand) {
      showGesture(hand.categoryName, hand.score);

    } else {
      resetResult();
    }

  }

  frameId = requestAnimationFrame(detectGesture);

}

// カメラ停止
function stopCamera() {

  running = false;

  cancelAnimationFrame(frameId);

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  camera.srcObject = null;

  resetResult();
  status.textContent = "カメラ停止中";

  startButton.disabled = false;
  stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

stopButton.disabled = true;
