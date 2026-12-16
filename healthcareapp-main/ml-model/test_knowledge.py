
from knowledge_base import MedicalKnowledgeBase

kb = MedicalKnowledgeBase()

questions = [
    "What are the symptoms of fever?",
    "What is diabetes?",
    "What causes dehydration?",
    "Tell me about asthma"
]

for question in questions:
    print("\nQUESTION:", question)

    result = kb.search(question)

    if result:
        print("TOPIC:", result["title"])
        print("SIMILARITY:", result["similarity"])
        print("ANSWER:", result["answer"][:300])
        print("SOURCE:", result["source_url"])
    else:
        print("NO MATCH FOUND")
