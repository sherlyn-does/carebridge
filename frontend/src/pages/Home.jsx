
import { useState } from "react";
import { Send, Bot, User, HeartPulse, ExternalLink } from "lucide-react";
import "./Home.css";

function Home() {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! I'm CareBridge, your health companion. What would you like to know today?"
    }
  ]);

  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => {
    let id = sessionStorage.getItem("carebridge_session");

    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("carebridge_session", id);
    }

    return id;
  });

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessages((prev) => [
      ...prev,
      { sender: "user", text: userMessage }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: userMessage,
          session_id: sessionId
        })

      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: data.response,
          topic: data.topic || null,
          source: data.source || null,
          source_url: data.source_url || null
        }
      ]);

    } catch (error) {
      console.error("Chatbot error:", error);

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "I couldn't connect to the chatbot server. Please check whether Flask is running."
        }
      ]);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home-page">

      <header className="home-header">
        <div>
          <h1>Good to see you.<br /><span>How are you feeling?</span></h1>
          <p>A little support for your health, whenever you need it.</p>
        </div>

        <div className="health-icon">
          <HeartPulse size={25} />
        </div>
      </header>

      <section className="chat-section">

        <div className="chat-heading">
          <div className="bot-icon">
            <Bot size={23} />
          </div>

          <div>
            <h2>CareBridge Assistant</h2>
            <span>ML-powered healthcare chatbot</span>
          </div>
        </div>

        <div className="chat-messages">

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`message-row ${msg.sender}`}
            >
              <div className="message-avatar">
                {msg.sender === "bot" ? (
                  <Bot size={17} />
                ) : (
                  <User size={17} />
                )}
              </div>

              <div className="message-content">
                <div className="message-bubble">
                  {msg.text}
                </div>

                {msg.sender === "bot" && msg.source_url && (
                  <div className="source-link">
                    <span>
                      Medical information source: {msg.source}
                    </span>

                    <a
                      href={msg.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {msg.topic || "Read more"}
                      <ExternalLink size={13} />
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="typing-indicator">
              CareBridge is thinking...
            </div>
          )}

        </div>

        <div className="chat-suggestions">
          {["What are common fever symptoms?", "Tell me about diabetes", "How can I prevent dehydration?"].map((q) => (
            <button key={q} type="button" onClick={() => setMessage(q)}>{q}</button>
          ))}
        </div>

        <form className="chat-input-area" onSubmit={sendMessage}>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask me a health question..."
            disabled={loading}
          />

          <button
            type="submit"
            disabled={!message.trim() || loading}
          >
            <Send size={19} />
          </button>

        </form>

      </section>
    </div>
  );
}

export default Home;
