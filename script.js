const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const detectionsDiv = document.getElementById('detections');
const startBtn = document.getElementById('startBtn');

let model;
let isDetecting = false;

// Traffic signs to detect (from COCO dataset)
const trafficSigns = ['stop sign'];

// Map detected classes to display names
const signNames = {
    'stop sign': 'Stop'
};

async function loadModel() {
    try {
        model = await cocoSsd.load();
        console.log('Model loaded');
    } catch (error) {
        console.error('Error loading model:', error);
    }
}

async function setupCamera() {
    try {
        const constraints = {
            video: {
                facingMode: 'environment' // Use back camera on mobile
            }
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
        };
    } catch (error) {
        console.error('Error accessing camera:', error);
        alert('Camera access denied. Please allow camera access and refresh the page.');
    }
}

async function detectSigns() {
    if (!model || !isDetecting) return;

    const predictions = await model.detect(video);
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Filter for traffic signs with confidence > 0.3
    const signPredictions = predictions.filter(pred => trafficSigns.includes(pred.class) && pred.score > 0.3);
    
    // Draw bounding boxes and labels
    signPredictions.forEach(prediction => {
        const [x, y, width, height] = prediction.bbox;
        
        // Draw rectangle
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
        
        // Draw label
        ctx.fillStyle = '#FF0000';
        ctx.font = '16px Arial';
        const displayName = signNames[prediction.class] || prediction.class;
        ctx.fillText(`${displayName} (${Math.round(prediction.score * 100)}%)`, x, y - 5);
    });
    
    // Update detections display
    if (signPredictions.length > 0) {
        const detectedSigns = signPredictions.map(pred => signNames[pred.class] || pred.class).join(', ');
        detectionsDiv.textContent = `Detected: ${detectedSigns}`;
    } else {
        detectionsDiv.textContent = 'No traffic signs detected';
    }
    
    // Continue detection
    requestAnimationFrame(detectSigns);
}

startBtn.addEventListener('click', async () => {
    if (!isDetecting) {
        await setupCamera();
        await loadModel();
        isDetecting = true;
        startBtn.textContent = 'Stop Detection';
        detectSigns();
    } else {
        isDetecting = false;
        startBtn.textContent = 'Start Detection';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        detectionsDiv.textContent = '';
        if (video.srcObject) {
            video.srcObject.getTracks().forEach(track => track.stop());
        }
    }
});

// Make canvas overlay video
video.addEventListener('loadedmetadata', () => {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
});