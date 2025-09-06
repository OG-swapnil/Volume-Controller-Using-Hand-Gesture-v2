// const dropzone = document.getElementById('dropzone');
      
//         // Prevent default drag behaviors
//         ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(event => {
//           dropzone.addEventListener(event, e => e.preventDefault());
//         });
      
//         // Highlight on drag
//         dropzone.addEventListener('dragover', () => {
//           dropzone.style.borderColor = '#007bff';
//         });
      
//         dropzone.addEventListener('dragleave', () => {
//           dropzone.style.borderColor = '#999';
//         });
      
//         // Handle drop
//         dropzone.addEventListener('drop', e => {
//           const file = e.dataTransfer.files[0];
//           dropzone.textContent = `Dropped: ${file.name}`;
//           console.log('You dropped:', file);
//         });
//         const videoElement = document.getElementById('webcam');
//         const hands = new Hands({
//             locateFile: (file) => 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}'
//         });

//         hands.setOptions({
//             maxNumHands: 2,
//             modelComplexity: 1,
//             minDetectionConfidence: 0.8,
//             minTrackingConfidence: 0.7
//         });

//         hands.onResults((results) =>{
//             if(!results.multiHandLandmarks || results.multiHandLandmarks.length < 2) {
//                 return;
//             }

//             const hand1=results.multiHandsLandmarks[0];
//             const hand2=results.multiHandsLandmarks[1];

//             const leftThumb = hand1[4];
//             const leftIndex = hand1[8];

//             const rightThumb = hand2[4];
//             const rightIndex = hand2[8];

//             const speedDist = Math.hypot(leftThumb.x - leftIndex.x, leftThumb.y - leftIndex.y);
//             const pitchDist = Math.hypot(rightThumb.x - rightIndex.x, rightThumb.y - rightIndex.y);

//             const palmDist = Math.hypot(
//                 hand1[0].x - hand2[0].x,
//                 hand1[0].y - hand2[0].y
//             );

//             // 🔁 Normalize values
//             const speed = Math.min(2, Math.max(0.5, 2 - speedDist * 8));
//             const pitch = Math.min(2, Math.max(0.5, 2 - pitchDist * 8));
//             const volume = Math.min(1, Math.max(0, 1 - palmDist));

//             console.log(`Speed: ${speed.toFixed(2)}x, Pitch: ${pitch.toFixed(2)}x, Volume: ${Math.round(volume * 100)}%`);

//             // TODO: apply to audio
//         });

//         const camera = new Camera(videoElement, {
//           onFrame: async () => {
//             // nothing for now
//           },
//           width: 640,
//           height: 480
//         });
        
//         camera.start(); // ← must be called
        
const videoElement = document.getElementById("webcam");
const canvasElement = document.getElementById("output_canvas");
const canvasCtx = canvasElement.getContext("2d");

// Initialize MediaPipe Hands
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

let audio = document.getElementById("audio");
let droppedAudioURL = null;

document.getElementById("dropzone").addEventListener("dragover", function(e) {
  e.preventDefault();
  this.style.borderColor = "green";
});

document.getElementById("dropzone").addEventListener("drop", function(e) {
  e.preventDefault();
  this.style.borderColor = "#999";

  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("audio/")) {
    if (droppedAudioURL) URL.revokeObjectURL(droppedAudioURL); // Clean up old

    droppedAudioURL = URL.createObjectURL(file);
    audio.src = droppedAudioURL;
    audio.style.display = "block";
    audio.play();
  }
});


hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults((results) => {
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks) {
    for (const landmarks of results.multiHandLandmarks) {
      drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 3 });
      drawLandmarks(canvasCtx, landmarks, { color: '#FF0000', lineWidth: 2 });
    }
  }
  if (results.multiHandLandmarks.length === 2 && !audio.paused) {
    const left = results.multiHandLandmarks[0];
    const right = results.multiHandLandmarks[1];
  
    // Speed: Left Thumb (4) to Index Tip (8)
    const lThumb = left[4];
    const lIndex = left[8];
    const speedDist = Math.hypot(
      lThumb.x - lIndex.x,
      lThumb.y - lIndex.y
    );
    let speed = Math.min(2.0, Math.max(0.5, speedDist * 10));
    audio.playbackRate = speed;
  
    // Volume: Distance between both wrists (0)
    const lWrist = left[0];
    const rWrist = right[0];
    const volDist = Math.hypot(
      lWrist.x - rWrist.x,
      lWrist.y - rWrist.y
    );
    let volume = Math.min(1, Math.max(0, volDist * 3));
    audio.volume = volume;
  
    // (Optional) Pitch shift can be simulated but HTML audio doesn't support real-time pitch without libs
    console.log(`Speed: ${speed.toFixed(2)}x | Volume: ${Math.floor(volume * 100)}%`);
  }

  canvasCtx.restore();
});

// Initialize Camera
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({ image: videoElement });
  },
  width: 640,
  height: 480
});

camera.start();
