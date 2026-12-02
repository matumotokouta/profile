import {
    GestureRecognizer,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");
const handen = ["Closed_Fist","Victory","Open_Palm","Thumb_Up","Thumb_Down","Pointing_Up","ILoveYou","None"];
const handjp = ["グー","チョキ","パー","いいね","よくない","人差し指","アイラブユー","該当なし"];

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;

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
        status.textContent = error.message;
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

            const gesture = hand.categoryName;
            score.classList.remove("low", "medium", "high");

            // 認識結果を表示
            //result.textContent = gesture;
            for(let i = 0;i < handen.length;i++){
                if(gesture == handen[i]){
                    result.textContent = handjp[i];
                }
            }

            score.textContent = Math.round(hand.score * 100) + "%";

            // スコアに応じて色を変更
            if (hand.score < 0.65) {
                score.classList.add("low");
                score.classList.remove("medium");
                score.classList.remove("high");
            } else if (hand.score < 0.80) {
                score.classList.add("medium");
                score.classList.remove("low");
                score.classList.remove("high");
            } else {
                score.classList.add("high");
                score.classList.remove("low");
                score.classList.remove("medium");
            }

        } else {

        result.textContent = "未認識";
        score.textContent = "";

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

    result.textContent = "未認識";
    score.textContent = "";
    status.textContent = "カメラ停止中";

    startButton.disabled = false;
    stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

stopButton.disabled = true;
