import torch
from torch import nn
from torchvision import models
import numpy as np
import cv2

from PIL import Image as pImage
from torchvision import transforms
import os

# --- Model Definition (Ported from DeepfakeDetection) ---
class Model(nn.Module):
    def __init__(self, num_classes, latent_dim=2048, lstm_layers=1, hidden_dim=2048, bidirectional=False):
        super(Model, self).__init__()
        # Using ResNext50 as per original repo
        model = models.resnext50_32x4d(pretrained=True)
        self.model = nn.Sequential(*list(model.children())[:-2])
        self.lstm = nn.LSTM(latent_dim, hidden_dim, lstm_layers, bidirectional)
        self.relu = nn.LeakyReLU()
        self.dp = nn.Dropout(0.4)
        self.linear1 = nn.Linear(2048, num_classes)
        self.avgpool = nn.AdaptiveAvgPool2d(1)

    def forward(self, x):
        batch_size, seq_length, c, h, w = x.shape
        x = x.view(batch_size * seq_length, c, h, w)
        fmap = self.model(x)
        x = self.avgpool(fmap)
        x = x.view(batch_size, seq_length, 2048)
        x_lstm, _ = self.lstm(x, None)
        return fmap, self.dp(self.linear1(x_lstm[:, -1, :]))


# --- Config & Transforms ---
im_size = 112
mean = [0.485, 0.456, 0.406]
std = [0.229, 0.224, 0.225]
sm = nn.Softmax(dim=1) # Fixed dim warning

train_transforms = transforms.Compose([
    transforms.ToPILImage(),
    transforms.Resize((im_size, im_size)),
    transforms.ToTensor(),
    transforms.Normalize(mean, std)
])

# Helpers
def im_convert(tensor):
    inv_normalize = transforms.Normalize(
        mean=-1 * np.divide(mean, std),
        std=np.divide([1, 1, 1], std)
    )
    image = tensor.to("cpu").clone().detach()
    image = image.squeeze()
    image = inv_normalize(image)
    image = image.numpy()
    image = image.transpose(1, 2, 0)
    image = image.clip(0, 1)
    return image

def predict_batch(model, frames, device='cpu'):
    # frames is a Tensor of shape (1, seq_len, 3, 112, 112)
    with torch.no_grad():
        _, logits = model(frames.to(device))
        logits = sm(logits)
        _, prediction = torch.max(logits, 1)
        confidence = logits[:, int(prediction.item())].item() * 100
        return int(prediction.item()), confidence

def extract_frames(video_path, sequence_length=20):
    # Extracts exactly 'sequence_length' frames with face detection
    # Uses OpenCV Haar Cascade now (No dlib dependency)
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    
    cap = cv2.VideoCapture(video_path)
    processed_frames = []
    
    try:
        if not cap.isOpened():
            return None
            
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if total_frames <= 0:
            # Fallback for streams/files where count is not available
            frames = []
            while True:
                ret, frame = cap.read()
                if not ret: break
                frames.append(frame)
            total_frames = len(frames)
            # Use the in-memory list logic if we had to read them all
            # But this path is dangerous for large files.
            # For now, let's assume we can get length or just fail gracefully.
            if total_frames == 0: return None
            
            # Re-wrap for the logic below if we loaded them all? 
            # Actually, let's stick to the seek logic for main path.
            
        target_count = sequence_length
        # Select frames evenly spaced
        indices = np.linspace(0, total_frames-1, target_count * 2, dtype=int) # Scan more candidates
        
        count = 0
        padding = 40
        
        current_frame_idx = -1
        
        for i in indices:
            if count >= target_count:
                break
            
            # Seek if supported and index is ahead
            if i > current_frame_idx:
                cap.set(cv2.CAP_PROP_POS_FRAMES, i)
                ret, frame = cap.read()
                if not ret: continue
                current_frame_idx = i
            else:
                # If we have frames loaded in memory (cached), use them? 
                # For simplicity in this fix, we just rely on seek.
                continue

            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, 1.3, 5)
            
            if len(faces) > 0:
                # Take the largest face
                x, y, w, h = max(faces, key=lambda b: b[2] * b[3])
                
                # Convert to top/right/bottom/left logic
                top, right, bottom, left = y, x+w, y+h, x
                
                # Crop with padding
                try:
                    # Ensure bounds
                    h_img, w_img, _ = frame.shape
                    
                    top = max(0, top - padding)
                    bottom = min(h_img, bottom + padding)
                    left = max(0, left - padding)
                    right = min(w_img, right + padding)
                    
                    frame_face = frame[top:bottom, left:right]
                    
                    if frame_face.size == 0: continue
                    
                    # Transform
                    frame_face_rgb = cv2.cvtColor(frame_face, cv2.COLOR_BGR2RGB)
                    
                    processed_frames.append(train_transforms(frame_face_rgb))
                    count += 1
                except Exception as e:
                    print(f"Frame processing error: {e}")
                    pass

        if count < target_count:
            # Padding if not enough faces found
            if count == 0:
                pass # Will return None
            else:
                while len(processed_frames) < target_count:
                    processed_frames.append(processed_frames[-1])
            
        if len(processed_frames) < target_count:
            return None
            
        # Stack
        frames_tensor = torch.stack(processed_frames[:target_count])
        return frames_tensor.unsqueeze(0) # (1, seq_len, c, h, w)
        
    finally:
        cap.release()
