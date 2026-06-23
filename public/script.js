// DOM Elements
const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");

// Conversation history for API
let conversationHistory = [];

// Form submission handler
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to UI and history
  appendMessage("user", userMessage);
  conversationHistory.push({ role: "user", text: userMessage });

  // Clear input
  input.value = "";
  input.focus();

  // Show loading animation and get reference for later replacement
  const thinkingElement = appendMessage("bot", null, true);

  try {
    // Make API request
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    // Validate response
    if (!data.result) {
      throw new Error("No result in response");
    }

    // Add bot response to history
    conversationHistory.push({ role: "model", text: data.result });

    // Replace thinking message with actual response (convert markdown to HTML)
    thinkingElement.innerHTML = markdownToHtml(data.result);
    thinkingElement.classList.remove("loading");
  } catch (error) {
    console.error("Chat error:", error);

    // Replace thinking message with error message
    const errorMessage = error.message.includes("fetch")
      ? "Failed to connect to server."
      : "Sorry, no response received.";
    thinkingElement.textContent = errorMessage;
    thinkingElement.classList.remove("loading");
  }
});

/**
 * Convert markdown text to HTML
 * Supports: **bold**, *italic*, `code`, links, line breaks
 * @param {string} text - Markdown text
 * @returns {string} - HTML string
 */
function markdownToHtml(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") // **bold**
    .replace(/\*(.+?)\*/g, "<em>$1</em>") // *italic*
    .replace(/`(.+?)`/g, "<code>$1</code>") // `code`
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>') // [link](url)
    .replace(/\n/g, "<br />"); // Line breaks
}

/**
 * Append a message to the chat box
 * @param {string} sender - 'user' or 'bot'
 * @param {string} text - Message text
 * @param {boolean} isLoading - Whether to show loading animation
 * @returns {HTMLElement} - The message element
 */
function appendMessage(sender, text, isLoading = false) {
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", sender);

  if (isLoading) {
    messageDiv.classList.add("loading");
    messageDiv.innerHTML = '<span class="loader"></span>';
  } else {
    // For user messages, use textContent; for bot messages with HTML, use innerHTML
    if (sender === "user") {
      messageDiv.textContent = text;
    } else {
      messageDiv.innerHTML = markdownToHtml(text);
    }
  }

  chatBox.appendChild(messageDiv);

  // Auto-scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;

  return messageDiv;
}
