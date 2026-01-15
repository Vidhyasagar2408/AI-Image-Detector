
import torch
import torch.nn as nn
from PIL import Image
import clip
import os

class ImageModel(nn.Module):
    def __init__(self, device='cpu'):
        super(ImageModel, self).__init__()
        self.device = device
        
        # Load CLIP Backbone
        print(f"Loading CLIP model (ViT-L/14) on {device}...")
        self.clip_model, self.preprocess = clip.load("ViT-L/14", device=device)
        self.clip_model.eval()
        
        # Define Zero-Shot Prompts (BALANCED)
        # We compare max(Real) vs max(Fake) to avoid bias
        
        self.real_prompts = [
            "a real photo",
            "a photo of a real person", 
            "a natural photograph",
            "an unedited smartphone photo",
            "a selfie",
            "a professional portrait"
        ]
        
        self.fake_prompts = [
            "a deepfake image", 
            "an AI generated face",
            "a digitally manipulated face",
            "a synthetic image",
            "a face swap",
            "stable diffusion generation"
        ]
        
        self.all_prompts = self.real_prompts + self.fake_prompts
        print(f"Encoding {len(self.all_prompts)} prompts...")
        
        # Tokenize
        self.text_inputs = clip.tokenize(self.all_prompts).to(self.device)
        
        # Pre-compute text features
        with torch.no_grad():
            self.text_features = self.clip_model.encode_text(self.text_inputs)
            self.text_features /= self.text_features.norm(dim=-1, keepdim=True)

    def load_weights(self, weight_path):
        return True

    def predict(self, image_path):
        try:
            image = Image.open(image_path).convert("RGB")
            image_input = self.preprocess(image).unsqueeze(0).to(self.device)
            
            with torch.no_grad():
                # Encode Image
                image_features = self.clip_model.encode_image(image_input)
                image_features /= image_features.norm(dim=-1, keepdim=True)
                
                # Compute Similarity (Dot Product)
                # shape: (1, n_prompts)
                raw_similarity = (100.0 * image_features @ self.text_features.T)
                
                # We want to compare the BEST Real match vs the BEST Fake match
                # This handles diversity (e.g. a "selfie" matches "selfie" strongly but "professional portrait" weakly)
                
                probs = raw_similarity.softmax(dim=-1).cpu().numpy()[0]
                
                num_real = len(self.real_prompts)
                
                real_scores = probs[:num_real]
                fake_scores = probs[num_real:]
                
                # Get max score for each category
                best_real_score = real_scores.max()
                best_fake_score = fake_scores.max()
                
                best_real_idx = real_scores.argmax()
                best_fake_idx = fake_scores.argmax()
                
                print(f"\n--- Zero-Shot Analysis ---")
                print(f"Top Real Match: '{self.real_prompts[best_real_idx]}' ({best_real_score*100:.1f}%)")
                print(f"Top Fake Match: '{self.fake_prompts[best_fake_idx]}' ({best_fake_score*100:.1f}%)")
                
                # Final Decision
                is_deepfake = best_fake_score > best_real_score
                
                # Normalize confidence to just these two top contenders
                # We want a confidence score between 0-100%
                total = best_real_score + best_fake_score
                
                # CAST TO PYTHON FLOAT (Fixes numpy serialization error)
                final_confidence = float((max(best_real_score, best_fake_score) / total) * 100)
                
                return 1 if is_deepfake else 0, final_confidence

        except Exception as e:
            print(f"Prediction failed: {e}")
            import traceback
            traceback.print_exc()
            return None, 0.0
