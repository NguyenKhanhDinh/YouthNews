import torch
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from transformers import AutoModelForSequenceClassification, AutoTokenizer
from underthesea import word_tokenize

REPO = "khanhdinhthpt/Repair-FixHome"
SUBFOLDER = "toxic"  # thư mục model Toxic/NoToxic (2 nhãn) trên repo
TEMPERATURE = 1.59

tokenizer = AutoTokenizer.from_pretrained(REPO, subfolder=SUBFOLDER)
model = AutoModelForSequenceClassification.from_pretrained(REPO, subfolder=SUBFOLDER).eval()

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])


class Comment(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


@app.post("/toxicity")
def toxicity(c: Comment):
    text = word_tokenize(c.text, format="text")
    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=256)
    with torch.no_grad():
        probs = torch.softmax(model(**inputs).logits[0] / TEMPERATURE, dim=-1)
    i = int(probs.argmax())
    return {"label": model.config.id2label[i], "score": round(float(probs[i]), 3)}