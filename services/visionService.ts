import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/+esm";

export class VisionService {
  private static instance: VisionService;
  private handLandmarker: HandLandmarker | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private lastVideoTime = -1;
  private isInitializing = false;

  private constructor() {}

  public static getInstance(): VisionService {
    if (!VisionService.instance) {
      VisionService.instance = new VisionService();
    }
    return VisionService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.handLandmarker || this.isInitializing) return;
    this.isInitializing = true;

    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      console.log("Vision Service Initialized");
    } catch (error) {
      console.error("Failed to initialize Vision Service", error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  public async startCamera(videoElement: HTMLVideoElement): Promise<void> {
    this.videoElement = videoElement;
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        } 
      });
      this.videoElement.srcObject = stream;
      await this.videoElement.play();
    } catch (error) {
      console.error("Camera permission denied or error", error);
      throw error;
    }
  }

  public detectHands() {
    if (!this.handLandmarker || !this.videoElement) return null;

    // Safety checks: Ensure video is loaded and has dimensions
    if (this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) {
      return null;
    }

    // Ensure video has current data (HAVE_CURRENT_DATA = 2)
    if (this.videoElement.readyState < 2) {
      return null;
    }

    if (this.videoElement.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = this.videoElement.currentTime;
      
      try {
        const results = this.handLandmarker.detectForVideo(this.videoElement, performance.now());
        
        if (results.landmarks && results.landmarks.length > 0) {
          // Return the first hand found
          // Landmark 8 is the tip of the index finger
          return results.landmarks[0][8];
        }
      } catch (error) {
        // Suppress errors to prevent game loop crash on transient frame issues
        console.warn("MediaPipe detection error:", error);
        return null;
      }
    }
    return null;
  }
}