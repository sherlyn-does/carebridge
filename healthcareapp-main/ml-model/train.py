
import json
import os
import joblib

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

# Load training data
with open("intents.json", "r", encoding="utf-8") as file:
    data = json.load(file)

sentences = []
labels = []

responses = {}

for intent in data["intents"]:
    tag = intent["tag"]
    responses[tag] = intent["response"]

    for pattern in intent["patterns"]:
        sentences.append(pattern)
        labels.append(tag)

# Split training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    sentences,
    labels,
    test_size=0.2,
    random_state=42,
    stratify=labels
)

# Create ML pipeline
model = Pipeline([
    ("tfidf", TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, 2)
    )),
    ("classifier", LogisticRegression(
        max_iter=1000
    ))
])

# Train model
model.fit(X_train, y_train)

# Evaluate model
predictions = model.predict(X_test)

print("Model Accuracy:", accuracy_score(y_test, predictions))
print(classification_report(y_test, predictions, zero_division=0))

# Save trained model and responses
os.makedirs("model", exist_ok=True)

joblib.dump(model, "model/chatbot_model.pkl")
joblib.dump(responses, "model/responses.pkl")

print("Model trained and saved successfully!")
