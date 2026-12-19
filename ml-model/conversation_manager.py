
import re


class ConversationManager:

    def __init__(self):
        self.conversations = {}

    def get_conversation(self, session_id):

        if session_id not in self.conversations:
            self.conversations[session_id] = {
                "current_topic": None,
                "last_intent": None,
                "history": []
            }

        return self.conversations[session_id]

    def is_follow_up(self, message):

        message = message.lower().strip()

        follow_up_patterns = [
            r"\bit\b",
            r"\bits\b",
            r"\bthey\b",
            r"\bthem\b",
            r"\bthis\b",
            r"\bthat\b",
            r"\bthose\b",
            r"\bthese\b",
            r"\bwhat causes it\b",
            r"\bwhat are its symptoms\b",
            r"\bhow can i prevent it\b",
            r"\bhow do i treat it\b",
            r"\btell me more\b",
            r"\bexplain more\b",
            r"\bwhat about it\b"
        ]

        return any(
            re.search(pattern, message)
            for pattern in follow_up_patterns
        )

    def get_contextual_message(self, session_id, message):

        conversation = self.get_conversation(session_id)

        current_topic = conversation["current_topic"]

        if current_topic and self.is_follow_up(message):

            return f"{current_topic}. {message}"

        return message

    def update_conversation(
        self,
        session_id,
        user_message,
        bot_response,
        intent,
        topic=None
    ):

        conversation = self.get_conversation(session_id)

        if topic:
            conversation["current_topic"] = topic

        conversation["last_intent"] = intent

        conversation["history"].append({
            "user": user_message,
            "bot": bot_response
        })

        # Keep only the latest 10 exchanges.
        conversation["history"] = conversation["history"][-10:]

    def clear_conversation(self, session_id):

        self.conversations.pop(session_id, None)
