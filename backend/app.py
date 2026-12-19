from dotenv import load_dotenv
load_dotenv()
import os
import sys
import joblib

from flask import Flask, request, jsonify
from flask_cors import CORS


# --------------------------------------------------
# PROJECT PATHS
# --------------------------------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

ML_DIR = os.path.abspath(
    os.path.join(BASE_DIR, "..", "ml-model")
)

MODEL_DIR = os.path.join(ML_DIR, "model")

sys.path.insert(0, ML_DIR)

from knowledge_base import MedicalKnowledgeBase
from conversation_manager import ConversationManager


# --------------------------------------------------
# INITIALIZE FLASK
# --------------------------------------------------

app = Flask(__name__)
CORS(app)


# --------------------------------------------------
# LOAD TRAINED ML MODEL
# --------------------------------------------------

model = joblib.load(
    os.path.join(MODEL_DIR, "chatbot_model.pkl")
)

responses = joblib.load(
    os.path.join(MODEL_DIR, "responses.pkl")
)


# --------------------------------------------------
# LOAD MEDICAL KNOWLEDGE BASE
# --------------------------------------------------

knowledge_base = MedicalKnowledgeBase()


# --------------------------------------------------
# INITIALIZE CONVERSATION MEMORY
# --------------------------------------------------

conversation_manager = ConversationManager()


# --------------------------------------------------
# HOME ROUTE
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "CareBridge Healthcare ML Chatbot API is running"
    })


# --------------------------------------------------
# CHAT ROUTE
# --------------------------------------------------

@app.route("/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True) or {}

    user_message = data.get("message", "")
    session_id = data.get("session_id", "")

    # Validate user message
    if not isinstance(user_message, str) or not user_message.strip():

        return jsonify({
            "error": "Please enter a valid message"
        }), 400

    # Validate session ID
    if not isinstance(session_id, str) or not session_id.strip():

        return jsonify({
            "error": "A valid session ID is required"
        }), 400

    user_message = user_message.strip()
    session_id = session_id.strip()

    # ----------------------------------------------
    # GET CONVERSATION CONTEXT
    # ----------------------------------------------

    contextual_message = (
        conversation_manager.get_contextual_message(
            session_id,
            user_message
        )
    )

    # ----------------------------------------------
    # SEARCH MEDICAL KNOWLEDGE FIRST
    # ----------------------------------------------

    result = knowledge_base.search(contextual_message)

    # ----------------------------------------------
    # PREDICT USER INTENT
    # ----------------------------------------------

    probabilities = model.predict_proba(
        [contextual_message]
    )[0]

    best_index = probabilities.argmax()

    confidence = float(probabilities[best_index])

    intent = model.classes_[best_index]

    # ----------------------------------------------
    # RETURN MEDICAL INFORMATION
    # ----------------------------------------------

    medical_intents = [
        "health_information",
        "fever_information",
        "symptom_question"
    ]

    if result and intent in medical_intents:

        response_text = result["answer"]

        conversation_manager.update_conversation(
            session_id,
            user_message,
            response_text,
            intent,
            result["title"]
        )

        return jsonify({
            "intent": intent,
            "confidence": round(confidence, 3),
            "response": response_text,
            "topic": result["title"],
            "source": result["source"],
            "source_url": result["source_url"],
            "similarity": result["similarity"]
        })

    # ----------------------------------------------
    # REJECT UNCERTAIN INTENT PREDICTIONS
    # ----------------------------------------------

    if confidence < 0.20:

        response_text = (
            "I'm not sure I understood your question. "
            "Could you explain which health topic you mean?"
        )

        conversation_manager.update_conversation(
            session_id,
            user_message,
            response_text,
            "unknown"
        )

        return jsonify({
            "intent": "unknown",
            "confidence": round(confidence, 3),
            "response": response_text
        })

    # ----------------------------------------------
    # USE PREDEFINED RESPONSE
    # ----------------------------------------------

    response_text = responses.get(
        intent,
        "I'm sorry, I couldn't find a suitable response. "
        "Could you rephrase your question?"
    )

    conversation_manager.update_conversation(
        session_id,
        user_message,
        response_text,
        intent
    )

    return jsonify({
        "intent": intent,
        "confidence": round(confidence, 3),
        "response": response_text
    })


# --------------------------------------------------
# CLEAR CONVERSATION ROUTE
# --------------------------------------------------

@app.route("/clear-chat", methods=["POST"])
def clear_chat():

    data = request.get_json(silent=True) or {}

    session_id = data.get("session_id", "")

    if not isinstance(session_id, str) or not session_id.strip():

        return jsonify({
            "error": "A valid session ID is required"
        }), 400

    conversation_manager.clear_conversation(session_id)

    return jsonify({
        "message": "Conversation cleared successfully"
    })


# --------------------------------------------------
# RUN FLASK SERVER
# --------------------------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
