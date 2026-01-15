from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import torch
import glob
from .model import Model as VideoModel, extract_frames, predict_batch as predict_video
from .image_model import ImageModel

app = FastAPI(title="DeepSafe Combined API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Constants
UPLOAD_DIR = "uploaded_files"
MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models")
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'

# Create upload dir
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Globals
video_model = None
image_model = None
VIDEO_SEQ_LEN = 20

def load_models():
    global video_model, image_model, VIDEO_SEQ_LEN
    
    # --- Load Video Model ---
    model_files = glob.glob(os.path.join(MODELS_DIR, "*frames*.pt"))
    if model_files:
        model_path = model_files[0]
        print(f"Loading Video Model from {model_path}")
        try:
            parts = os.path.basename(model_path).split('_')
            seq_len_idx = parts.index('frames') - 1
            VIDEO_SEQ_LEN = int(parts[seq_len_idx])
        except:
            VIDEO_SEQ_LEN = 20
            
        video_model = VideoModel(2).to(DEVICE)
        try:
            video_model.load_state_dict(torch.load(model_path, map_location=DEVICE))
            video_model.eval()
        except Exception as e:
            print(f"Video model load failed: {e}")
            video_model = None
    
    # --- Load Image Model ---
    # Zero-Shot Mode: Uses CLIP prompts directly
    print("Initializing Image Model (Zero-Shot Mode)...")
    try:
        image_model = ImageModel(device=DEVICE)
        if DEVICE == 'cuda':
            image_model = image_model.cuda()
    except Exception as e:
        print(f"Image model init failed: {e}")

# Startup
load_models()

@app.get("/status")
def get_status():
    return {
        "device": DEVICE,
        "video_model_loaded": video_model is not None,
        "image_model_loaded": image_model is not None,
        "models_dir": os.path.abspath(MODELS_DIR)
    }

@app.post("/detect")
async def detect(file: UploadFile = File(...), type: str = Form("video")):
    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        if type == "video":
            if not video_model:
                raise HTTPException(500, "Video Model not loaded.")
            
            frames = extract_frames(file_location, sequence_length=VIDEO_SEQ_LEN)
            if frames is None:
                raise HTTPException(400, "Could not extract faces from video.")
                
            pred_idx, confidence = predict_video(video_model, frames, device=DEVICE)
            return {
                "type": "video",
                "result": "REAL" if pred_idx == 1 else "FAKE",
                "confidence": confidence,
                "is_deepfake": pred_idx == 0
            }
            
        elif type == "image":
            if not image_model:
                raise HTTPException(500, "Image Model not loaded.")
                
            pred_idx, confidence = image_model.predict(file_location)
            if pred_idx is None:
                 raise HTTPException(400, "Could not process image.")
            
            # Prediction 1 = Fake, 0 = Real? 
            # Needs verification with specific weights. Assuming 1=Fake for now.
            return {
                "type": "image",
                "result": "FAKE" if pred_idx == 1 else "REAL",
                "confidence": confidence,
                "is_deepfake": pred_idx == 1
            }
            
        else:
            raise HTTPException(400, "Invalid type. Use 'video' or 'image'.")
            
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"CRITICAL ERROR: {str(e)}")
        raise HTTPException(500, f"Server Error: {str(e)}")
    finally:
        if os.path.exists(file_location):
            os.remove(file_location)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
