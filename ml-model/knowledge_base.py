
import os
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)

CSV_PATH = os.path.join(
    PROJECT_DIR,
    "datasets",
    "processed",
    "medical_knowledge.csv"
)


class MedicalKnowledgeBase:

    def __init__(self):

        if not os.path.exists(CSV_PATH):
            raise FileNotFoundError(
                f"Medical dataset not found: {CSV_PATH}"
            )

        self.data = pd.read_csv(CSV_PATH).fillna("")

        # Prepare searchable medical text
        self.data["search_text"] = (
            self.data["title"].astype(str) + " " +
            self.data["aliases"].astype(str) + " " +
            self.data["description"].astype(str)
        )

        # Word-based TF-IDF
        self.word_vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True
        )

        self.word_vectors = self.word_vectorizer.fit_transform(
            self.data["search_text"]
        )

        # Character-based TF-IDF
        # Helps match words with small spelling mistakes
        self.char_vectorizer = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            sublinear_tf=True
        )

        self.char_vectors = self.char_vectorizer.fit_transform(
            self.data["search_text"]
        )

        print(
            f"Medical knowledge base loaded: {len(self.data)} topics"
        )

    def search(self, question):

        question = str(question).strip().lower()

        if not question:
            return None

        # Transform user question using both vectorizers
        word_query = self.word_vectorizer.transform([question])
        char_query = self.char_vectorizer.transform([question])

        # Calculate word similarity
        word_scores = cosine_similarity(
            word_query,
            self.word_vectors
        )[0]

        # Calculate character similarity
        char_scores = cosine_similarity(
            char_query,
            self.char_vectors
        )[0]

        # Combine both similarity scores
        similarities = (
            0.65 * word_scores +
            0.35 * char_scores
        )

        best_index = similarities.argmax()
        best_score = float(similarities[best_index])

        # Provisional threshold; validate with test questions
        if best_score < 0.12:
            return None

        topic = self.data.iloc[best_index]

        summary = str(topic["summary"]).strip()

        if not summary:
            summary = str(topic["description"]).strip()

        if not summary:
            return None

        if len(summary) > 1500:
            summary = summary[:1500].rsplit(" ", 1)[0] + "..."

        return {
            "title": str(topic["title"]),
            "answer": summary,
            "source": str(topic["source"]),
            "source_url": str(topic["source_url"]),
            "similarity": round(best_score, 3)
        }
