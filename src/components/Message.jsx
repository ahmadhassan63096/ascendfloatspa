import { useState, useRef, useEffect } from "react";
import powerby from "./assets/images/footerlogo.png";
import Svg, { Emoji } from "./Svg";
import typing from "./assets/images/typing.gif";
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { animateBotReply, fetchBotReply } from "./Function";
import EmojiPicker from "../../node_modules/emoji-picker-react"
function Message() {
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [waitingSent, setWaitingSent] = useState(false);
  const [thankYouSent, setThankYouSent] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef({ waiting: null, thankYou: null });
  const getTimestamp = () => {
    const now = new Date();
    const hours = now.getHours() % 12 || 12;
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const ampm = now.getHours() >= 12 ? "pm" : "am";
    return `${hours}:${minutes} ${ampm}`;
  };
  const getUniqueMessageId = () => Date.now();
  const resetTimers = () => {
    clearTimeout(timers.current.waiting);
    clearTimeout(timers.current.thankYou);
    timers.current.waiting = null;
    timers.current.thankYou = null;
    setWaitingSent(false);
    setThankYouSent(false);
  };
  const startInactivityTimer = () => {
    resetTimers();
    timers.current.waiting = setTimeout(() => {
      if (!waitingSent) {
        showWaitingMessage();
        setWaitingSent(true);
      }
      timers.current.thankYou = setTimeout(() => {
        if (!thankYouSent) {
          showThankYouMessage();
          setThankYouSent(true);
        }
      }, 120000);
    }, 600000);
  };

  const showWaitingMessage = () => {
    const waitingMessage = {
      sender: "bot",
      text: "Are you still there? Feel free to ask any questions!",
      timestamp: getTimestamp(),
      id: getUniqueMessageId(),
    };
    setMessages((prevMessages) => [...prevMessages, waitingMessage]);
  };

  const showThankYouMessage = () => {
    const thankYouMessage = {
      sender: "bot",
      text: "Thank you for visiting! The session has ended.",
      timestamp: getTimestamp(),
      id: getUniqueMessageId(),
    };
    setMessages((prevMessages) => [...prevMessages, thankYouMessage]);
    localStorage.removeItem("session_id");
  };

  const sendMessage = async (message = currentMessage) => {
    if (!message.trim()) return;

    // reset inactivity timers
    resetTimers();
    startInactivityTimer();

    // push the user message
    const userMessage = {
      sender: "user",
      text: message,
      timestamp: getTimestamp(),
      id: getUniqueMessageId(),
    };
    setMessages(prev => [...prev, userMessage]);
    setCurrentMessage("");
    inputRef.current?.focus();
    setIsTyping(true);

    try {
      const botReply = await fetchBotReply(message);
      if (botReply) {
        const { main_response, follow_up_question, show_button } = botReply;

        // directly push main_response as one message
        if (main_response?.trim()) {
          const botMessage = {
            sender: "bot",
            text: main_response.trim(),
            timestamp: getTimestamp(),
            id: getUniqueMessageId(),
          };
          setMessages(prev => [...prev, botMessage]);
          setTimeout(() => animateBotReply(botMessage.id), 0);
        }

        // directly push follow_up_question as one message
        if (follow_up_question?.trim()) {
          const botMessage2 = {
            sender: "bot",
            text: follow_up_question.trim(),
            timestamp: getTimestamp(),
            id: getUniqueMessageId() + 1,
          };
          setMessages(prev => [...prev, botMessage2]);
          setTimeout(() => animateBotReply(botMessage2.id), 0);
        }

        // optional buttons
        if (show_button === 1) {
          setTimeout(() => {
            const buttonMessage = {
              sender: "bot",
              text: "",
              timestamp: getTimestamp(),
              id: getUniqueMessageId(),
              buttons: [
                "Book a Float",
                "First Time Float",
                "Memberships",
                "Gift Certificates",
                "Oxygen Treatments"
              ],
            };
            setMessages(prev => [...prev, buttonMessage]);
            setTimeout(() => animateBotReply(buttonMessage.id), 0);
          }, 3000);
        }
      }
    } catch (error) {
      console.error("Error fetching bot reply:", error);
    } finally {
      setIsTyping(false);
    }
  };
  const handleButtonClick = (buttonText) => {
    resetTimers();
    startInactivityTimer();
    const buttonResponses = {
      "Book a Float": "I want to know about Book a Float.",
      "First Time Float": "I want to know about First Time Float.",
      "Memberships": "I want to know about Memberships.",
      "Gift Certificates": "I want to Know Gift Certificates.",
      "Oxygen Treatments": "I want to Know Oxygen Treatments."
    };
    const responseMessage = buttonResponses[buttonText] || "Sorry, I didn't understand that.";
    sendMessage(responseMessage);
  };

  // Handle emoji selection
  const handleEmojiClick = (emojiObject) => {
    setCurrentMessage((prevMessage) => prevMessage + emojiObject.emoji);
    setShowEmojiPicker(false);
  };

  useEffect(() => {
    localStorage.removeItem("session_id");
    return () => resetTimers();
  }, []);

  useEffect(() => {
    const fetchGreetingMessage = async () => {
      try {
        const greetingMessage = {
          sender: "bot",
          text: "Hi! I'm your virtual assistant at Ascend Float Spa. How can I help you today?",
          timestamp: getTimestamp(),
          id: getUniqueMessageId(),
          buttons: [
            "Book a Float",
            "First Time Float",
            "Memberships",
            "Gift Certificates",
            "Oxygen Treatments"
          ],
        };
        setMessages([greetingMessage]);
        setTimeout(() => animateBotReply(greetingMessage.id), 0);
        startInactivityTimer();
      } catch (error) {
        console.error("Error fetching greeting message:", error);
      }
    };
    fetchGreetingMessage();
  }, []);
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  return (
    <>
      <ul ref={messagesContainerRef} className="messages">
        {messages.map((msg) =>
          msg.buttons ? (
            <div key={msg.id} id={`message-${msg.id}`} className="buttons-container">
              {msg.text && (
                <li className="other">
                  <p> {msg.text}</p>
                  <div className="timestamp">{msg.timestamp}</div>
                </li>
              )}
              <div className="btn-wrap">
                {msg.buttons.map((buttonText, index) => (
                  <button key={index} onClick={() => handleButtonClick(buttonText)}>
                    {buttonText}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <li key={msg.id} id={`message-${msg.id}`} className={msg.sender === "user" ? "self" : "other"}>
              {/* {msg.text} */}
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.text}
              </ReactMarkdown>
              <div className="timestamp">{msg.timestamp}</div>
            </li>
          )
        )}
      </ul>
      {isTyping && (
        <li className="typing">
          <img src={typing} alt="Typing indicator" />
        </li>
      )}
      <div className="footer">
        <textarea
          ref={inputRef}
          className="text-box"
          value={currentMessage}
          onChange={(e) => setCurrentMessage(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Enter here...."
          rows={1}
          autoFocus
        />
        <button id="fileadd">
          <Emoji />
        </button>
        <button id="emojibutton" onClick={() => setShowEmojiPicker((prev) => !prev)}>
          <i className="fa-regular fa-face-smile"></i>
        </button>
        {showEmojiPicker && (
          <div className="emoji-picker">
            <EmojiPicker onEmojiClick={handleEmojiClick} />
          </div>
        )}
        <button id="sendMessage" onClick={(e) => { e.preventDefault(); sendMessage(); }} disabled={!currentMessage.trim()}>
          <Svg />
        </button>
      </div>
      <p className="copyright-two">
        Powered by <img src={powerby} alt="Powered by logo" />
      </p>
    </>
  );
}

export default Message;